import { useState, useCallback, useRef, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { floatTo16BitPCM, arrayBufferToBase64, base64ToArrayBuffer, pcm16ToFloat32 } from '../lib/audio-processing';

const MODELS_TO_TRY = [
  "gemini-3.1-flash-live-preview"
];

export const VALID_LIVE_VOICES = ['Aoede', 'Kore', 'Zephyr', 'Puck', 'Fenrir', 'Charon'] as const;
export type LiveVoiceName = typeof VALID_LIVE_VOICES[number];

export function sanitizeVoiceName(voiceName?: string): string {
  if (!voiceName) return 'Aoede';
  const match = VALID_LIVE_VOICES.find(v => v.toLowerCase() === voiceName.toLowerCase());
  return match || 'Aoede';
}

export interface TranscriptEntry {
  text: string;
  role: 'user' | 'model' | 'system';
  timestamp?: string;
}

export interface LiveAPIState {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  transcript: TranscriptEntry[];
  isTalking: boolean;
  audioLevel: number; // 0.0 to 1.0 real-time model speech energy
  isRecordingAudio: boolean;
  isPaused: boolean;
}

export const useLiveAPI = (systemInstruction: string, defaultVoiceName: string = "Aoede") => {
  const [state, setState] = useState<LiveAPIState>({
    isConnected: false,
    isConnecting: false,
    error: null,
    transcript: [],
    isTalking: false,
    audioLevel: 0,
    isRecordingAudio: false,
    isPaused: false,
  });

  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const audioLevelIntervalRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const audioDestinationRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const activeAudioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextPlayTimeRef = useRef(0);
  const isPausedRef = useRef<boolean>(false);
  const isConnectedRef = useRef<boolean>(false);
  const isConnectingRef = useRef<boolean>(false);
  const transcriptRef = useRef<TranscriptEntry[]>([]);

  useEffect(() => {
    isConnectedRef.current = state.isConnected;
    isConnectingRef.current = state.isConnecting;
    transcriptRef.current = state.transcript;
  }, [state.isConnected, state.isConnecting, state.transcript]);

  const addSystemMessage = useCallback((text: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setState(prev => ({
      ...prev,
      transcript: [...prev.transcript, { text, role: 'system', timestamp }]
    }));
  }, []);

  const stopAllAudio = useCallback(() => {
    activeAudioSourcesRef.current.forEach(source => {
      try {
        source.stop(0);
        source.disconnect();
      } catch (e) {
        // Ignore if already stopped
      }
    });
    activeAudioSourcesRef.current.clear();
    if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
      nextPlayTimeRef.current = outputAudioContextRef.current.currentTime;
    } else {
      nextPlayTimeRef.current = 0;
    }
    setState(prev => ({ ...prev, isTalking: false, audioLevel: 0 }));
    if (audioLevelIntervalRef.current) {
      clearInterval(audioLevelIntervalRef.current);
      audioLevelIntervalRef.current = null;
    }
  }, []);

  const cleanup = useCallback(() => {
    isPausedRef.current = false;
    stopAllAudio();

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {
        console.warn("MediaRecorder stop error:", e);
      }
    }
    mediaRecorderRef.current = null;

    if (sessionRef.current) {
      try {
        sessionRef.current.close();
      } catch (e) {
        console.warn("Session close error:", e);
      }
      sessionRef.current = null;
    }
    if (workletNodeRef.current) {
      try {
        workletNodeRef.current.disconnect();
      } catch (e) {}
      workletNodeRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch (e) {
        console.warn("AudioContext close error:", e);
      }
      audioContextRef.current = null;
    }
    if (outputAudioContextRef.current) {
      try {
        outputAudioContextRef.current.close();
      } catch (e) {
        console.warn("Output AudioContext close error:", e);
      }
      outputAudioContextRef.current = null;
    }
    audioDestinationRef.current = null;

    isConnectedRef.current = false;
    isConnectingRef.current = false;

    setState(prev => ({ 
      ...prev, 
      isConnected: false, 
      isConnecting: false, 
      isTalking: false, 
      audioLevel: 0,
      isRecordingAudio: false,
      isPaused: false,
    }));
  }, [stopAllAudio]);

  const playAudioChunk = useCallback((floatData: Float32Array) => {
    if (isPausedRef.current) return;

    // Model output audio is 24kHz raw PCM. Play in dedicated 24kHz AudioContext.
    if (!outputAudioContextRef.current || outputAudioContextRef.current.state === 'closed') {
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 24000,
      });
    }

    if (outputAudioContextRef.current.state === 'suspended') {
      outputAudioContextRef.current.resume().catch(() => {});
    }

    const ctx = outputAudioContextRef.current;
    if (!outputAnalyserRef.current || outputAnalyserRef.current.context !== ctx) {
      try {
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.2;
        outputAnalyserRef.current = analyser;
      } catch (e) {
        console.warn("Analyser init error", e);
      }
    }

    const buffer = ctx.createBuffer(1, floatData.length, 24000); 
    buffer.copyToChannel(floatData, 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    
    // Connect output to speaker
    source.connect(ctx.destination);
    if (outputAnalyserRef.current) {
      try {
        source.connect(outputAnalyserRef.current);
      } catch (e) {}
    }

    // Route to media recorder if recording
    if (audioDestinationRef.current) {
      try {
        source.connect(audioDestinationRef.current);
      } catch (e) {
        // Ignore routing mismatch
      }
    }

    activeAudioSourcesRef.current.add(source);

    const startTime = Math.max(ctx.currentTime, nextPlayTimeRef.current);
    source.start(startTime);
    nextPlayTimeRef.current = startTime + buffer.duration;
    
    // Quick RMS energy of the chunk for instant lip responsiveness
    let sumSq = 0;
    const step = Math.max(1, Math.floor(floatData.length / 32));
    for (let i = 0; i < floatData.length; i += step) {
      sumSq += floatData[i] * floatData[i];
    }
    const chunkRms = Math.min(Math.sqrt(sumSq / (floatData.length / step)) * 3.5, 1.0);

    setState(prev => ({ 
      ...prev, 
      isTalking: true,
      audioLevel: Math.max(prev.audioLevel, chunkRms)
    }));

    if (!audioLevelIntervalRef.current) {
      audioLevelIntervalRef.current = window.setInterval(() => {
        if (outputAnalyserRef.current && activeAudioSourcesRef.current.size > 0) {
          const dataArray = new Uint8Array(outputAnalyserRef.current.frequencyBinCount);
          outputAnalyserRef.current.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const level = Math.min((sum / dataArray.length) / 100, 1.0);
          setState(prev => ({ ...prev, audioLevel: level }));
        } else {
          setState(prev => ({ ...prev, audioLevel: 0 }));
        }
      }, 50);
    }

    source.onended = () => {
      activeAudioSourcesRef.current.delete(source);
      if (activeAudioSourcesRef.current.size === 0) {
        if (audioLevelIntervalRef.current) {
          clearInterval(audioLevelIntervalRef.current);
          audioLevelIntervalRef.current = null;
        }
        setState(prev => ({ ...prev, isTalking: false, audioLevel: 0 }));
      }
    };
  }, []);

  const connect = useCallback(async (overrideVoiceName?: string) => {
    if (isConnectedRef.current || isConnectingRef.current) return;

    const voiceToUse = sanitizeVoiceName(overrideVoiceName || defaultVoiceName);

    isConnectingRef.current = true;
    setState(prev => ({ ...prev, isConnecting: true, error: null }));
    addSystemMessage("Connecting to Gemini Live API...");

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY is required to connect to Gemini Live API.");
      }

      const ai = new GoogleGenAI({ apiKey });
      
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 16000, 
      });

      // Load AudioWorklet
      try {
        await audioContextRef.current.audioWorklet.addModule('/audio-processor.js');
      } catch (e) {
        console.error("Failed to load AudioWorklet", e);
      }

      streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      if (!audioContextRef.current) return;
      
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      const micSource = audioContextRef.current.createMediaStreamSource(streamRef.current);
      
      // Setup recording destination for combined audio
      try {
        audioDestinationRef.current = audioContextRef.current.createMediaStreamDestination();
        micSource.connect(audioDestinationRef.current);

        recordedChunksRef.current = [];
        const supportedType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : 'audio/ogg';

        mediaRecorderRef.current = new MediaRecorder(audioDestinationRef.current.stream, { mimeType: supportedType });
        mediaRecorderRef.current.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            recordedChunksRef.current.push(event.data);
          }
        };
        mediaRecorderRef.current.start(500); // 500ms chunks
        setState(prev => ({ ...prev, isRecordingAudio: true }));
      } catch (recErr) {
        console.warn("Audio recorder initialization note:", recErr);
      }

      workletNodeRef.current = new AudioWorkletNode(audioContextRef.current, 'audio-processor');
      
      let session: any = null;
      let lastConnectErr: any = null;

      for (const modelCandidate of MODELS_TO_TRY) {
        try {
          const sessionPromise = ai.live.connect({
            model: modelCandidate,
            callbacks: {
              onopen: () => {
                console.log("Live connection opened with model:", modelCandidate);
                isConnectedRef.current = true;
                isConnectingRef.current = false;
                setState(prev => ({ ...prev, isConnected: true, isConnecting: false }));
                addSystemMessage("Session active. Sabrina is listening.");
                
                micSource.connect(workletNodeRef.current!);
                
                workletNodeRef.current!.port.onmessage = (e) => {
                  if (isPausedRef.current) return; // Skip sending audio when conversation is paused
                  const inputData = e.data; // Float32Array from worklet
                  const pcmData = floatTo16BitPCM(inputData);
                  const base64Audio = arrayBufferToBase64(pcmData);
                  
                  sessionPromise.then(s => {
                    s.sendRealtimeInput({
                      audio: { data: base64Audio, mimeType: 'audio/pcm;rate=16000' }
                    });
                  }).catch(() => {});
                };
              },
              onmessage: async (message: LiveServerMessage) => {
                console.log("[LiveServerMessage]", message);

                if ((message as any).serverContent?.modelTurn?.parts?.[0]?.text === "GoAway") {
                  addSystemMessage("Session limit reached (GoAway received).");
                  cleanup();
                  return;
                }

                // Handle model audio output across all parts
                if (message.serverContent?.modelTurn?.parts) {
                  for (const part of message.serverContent.modelTurn.parts) {
                    if (part.inlineData?.data) {
                      const base64Audio = part.inlineData.data;
                      const arrayBuffer = base64ToArrayBuffer(base64Audio);
                      const pcm16 = new Int16Array(arrayBuffer);
                      const float32 = pcm16ToFloat32(pcm16);
                      playAudioChunk(float32);
                    }
                  }
                }

                if (message.serverContent?.interrupted) {
                  stopAllAudio();
                }

                // Handle user audio input transcription across all possible fields
                let userAudioText = "";
                if ((message as any).serverContent?.inputTranscription?.text) {
                  userAudioText += (message as any).serverContent.inputTranscription.text;
                }
                if (!userAudioText && (message as any).inputTranscription?.text) {
                  userAudioText += (message as any).inputTranscription.text;
                }
                if (!userAudioText && (message as any).serverContent?.inputAudioTranscription?.text) {
                  userAudioText += (message as any).serverContent.inputAudioTranscription.text;
                }
                if (!userAudioText && (message as any).inputAudioTranscription?.text) {
                  userAudioText += (message as any).inputAudioTranscription.text;
                }
                if (!userAudioText) {
                  const userParts = (message as any).serverContent?.userTurn?.parts 
                    || (message as any).userTurn?.parts;
                  if (userParts && Array.isArray(userParts)) {
                    for (const part of userParts) {
                      if (part.text) userAudioText += part.text;
                    }
                  }
                }
                
                if (userAudioText) {
                  const timestamp = new Date().toLocaleTimeString();
                  setState(prev => {
                    const last = prev.transcript[prev.transcript.length - 1];
                    if (last && last.role === 'user' && !last.text.startsWith('(') && !last.text.startsWith('[Image')) {
                      const updated = [...prev.transcript];
                      const currentText = last.text;
                      const combined = currentText.endsWith(userAudioText) ? currentText : (currentText + userAudioText);
                      updated[updated.length - 1] = {
                        ...last,
                        text: combined
                      };
                      return { ...prev, transcript: updated };
                    } else {
                      return {
                        ...prev,
                        transcript: [...prev.transcript, { text: userAudioText, role: 'user', timestamp }]
                      };
                    }
                  });
                }

                // Handle model transcripts across all parts and transcription fields
                let modelText = "";
                if ((message as any).serverContent?.outputTranscription?.text) {
                  modelText += (message as any).serverContent.outputTranscription.text;
                }
                if (message.serverContent?.modelTurn?.parts) {
                  for (const part of message.serverContent.modelTurn.parts) {
                    if (part.text) modelText += part.text;
                  }
                }
                if (!modelText && (message as any).outputTranscription?.text) {
                  modelText += (message as any).outputTranscription.text;
                }
                if (!modelText && (message as any).serverContent?.outputAudioTranscription?.text) {
                  modelText += (message as any).serverContent.outputAudioTranscription.text;
                }
                if (!modelText && (message as any).outputAudioTranscription?.text) {
                  modelText += (message as any).outputAudioTranscription.text;
                }

                if (modelText) {
                  const timestamp = new Date().toLocaleTimeString();
                  setState(prev => {
                    const last = prev.transcript[prev.transcript.length - 1];
                    if (last && last.role === 'model') {
                      const updated = [...prev.transcript];
                      const currentText = last.text;
                      const combined = currentText.endsWith(modelText) ? currentText : (currentText + modelText);
                      updated[updated.length - 1] = {
                        ...last,
                        text: combined
                      };
                      return { ...prev, transcript: updated };
                    } else {
                      return {
                        ...prev,
                        transcript: [...prev.transcript, { text: modelText, role: 'model', timestamp }]
                      };
                    }
                  });
                }
              },
              onclose: (e) => {
                console.log("Live connection closed", e);
                addSystemMessage("Live session disconnected.");
                cleanup();
              },
              onerror: (e) => {
                console.error("Live error", e);
                addSystemMessage("Connection issue encountered.");
                setState(prev => ({ ...prev, error: "Connection error. Please check your API key and permissions." }));
                cleanup();
              }
            },
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceToUse } },
              },
              systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined,
              outputAudioTranscription: {},
              inputAudioTranscription: {},
            }
          });

          session = await sessionPromise;
          if (session) break;
        } catch (err) {
          console.warn(`Model ${modelCandidate} connect attempt failed:`, err);
          lastConnectErr = err;
        }
      }

      if (!session) {
        throw lastConnectErr || new Error("Failed to connect to Live API");
      }

      sessionRef.current = session;
      
    } catch (err) {
      console.error(err);
      addSystemMessage(`Connection failed: ${(err as Error).message}`);
      isConnectingRef.current = false;
      setState(prev => ({ ...prev, isConnecting: false, error: (err as Error).message }));
      cleanup();
    }
  }, [defaultVoiceName, cleanup, playAudioChunk, systemInstruction, addSystemMessage]);

  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  const sendText = useCallback(async (text: string) => {
    if (!sessionRef.current || !text.trim()) return;

    stopAllAudio();
    try {
      const timestamp = new Date().toLocaleTimeString();
      await sessionRef.current.sendRealtimeInput({ text });
      setState(prev => ({
        ...prev,
        transcript: [...prev.transcript, { text, role: 'user', timestamp }]
      }));
    } catch (err) {
      console.error("Failed to send text:", err);
      addSystemMessage("Failed to deliver message.");
    }
  }, [addSystemMessage, stopAllAudio]);

  const sendImage = useCallback(async (base64: string, mimeType: string) => {
    if (!sessionRef.current) return;
    stopAllAudio();
    try {
      const timestamp = new Date().toLocaleTimeString();
      await sessionRef.current.sendRealtimeInput({
        video: { data: base64, mimeType }
      });
      setState(prev => ({
        ...prev,
        transcript: [...prev.transcript, { text: `[Image sent: ${mimeType}]`, role: 'user', timestamp }]
      }));
    } catch (err) {
      console.error("Failed to send image:", err);
      addSystemMessage("Failed to send image.");
    }
  }, [addSystemMessage, stopAllAudio]);

  const sendVideoFrame = useCallback(async (base64: string, mimeType: string) => {
    if (!sessionRef.current || isPausedRef.current) return;
    try {
      await sessionRef.current.sendRealtimeInput({
        video: { data: base64, mimeType: mimeType || 'image/jpeg' }
      });
    } catch (err) {
      console.error("Failed to send video frame:", err);
    }
  }, []);

  const pauseConversation = useCallback(() => {
    isPausedRef.current = true;
    stopAllAudio();
    setState(prev => ({ ...prev, isPaused: true }));
    addSystemMessage("Conversation paused. Voice input suspended.");
  }, [addSystemMessage, stopAllAudio]);

  const resumeConversation = useCallback(() => {
    isPausedRef.current = false;
    setState(prev => ({ ...prev, isPaused: false }));
    addSystemMessage("Conversation resumed. Sabrina is listening.");
  }, [addSystemMessage]);

  const togglePauseConversation = useCallback(() => {
    if (isPausedRef.current) {
      resumeConversation();
    } else {
      pauseConversation();
    }
  }, [pauseConversation, resumeConversation]);

  const downloadAudioRecording = useCallback(() => {
    if (recordedChunksRef.current.length === 0) {
      alert("No audio recorded yet for this session.");
      return null;
    }
    const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Sabrina_Audio_Dialog_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '_')}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return url;
  }, []);

  const downloadTranscript = useCallback(() => {
    if (state.transcript.length === 0) {
      alert("No transcript content to download.");
      return;
    }
    const lines = state.transcript.map(t => {
      const timeStr = t.timestamp ? `[${t.timestamp}] ` : '';
      const roleName = t.role === 'user' ? 'Nate' : t.role === 'model' ? 'Sabrina' : 'SYSTEM';
      return `${timeStr}${roleName}: ${t.text}`;
    }).join('\n\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Sabrina_Transcript_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, [state.transcript]);

  const clearTranscript = useCallback(() => {
    setState(prev => ({ ...prev, transcript: [] }));
  }, []);

  return { 
    ...state, 
    connect, 
    disconnect: cleanup, 
    sendText, 
    sendImage, 
    sendVideoFrame, 
    pauseConversation,
    resumeConversation,
    togglePauseConversation,
    addSystemMessage,
    downloadAudioRecording,
    downloadTranscript,
    clearTranscript
  };
};

