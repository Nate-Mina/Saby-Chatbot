import { GoogleGenAI } from '@google/genai';
import soulContent from '../assets/soul.md?raw';

/**
 * Interface representing a chat message exchange with the Gemini model.
 */
export interface PersonaMessage {
  role: 'user' | 'model' | 'system';
  content: string;
}

export interface PersonaSessionConfig {
  userName?: string;
  temperature?: number;
  modelName?: string;
  customDirective?: string;
}

/**
 * Formats the raw soul.md text by replacing template tags like {{user}} and {{char}}.
 */
export function buildSabrinaSystemInstruction(userName = 'Nate', customDirective?: string): string {
  let instruction = soulContent
    .replace(/\{\{user\}\}/g, userName)
    .replace(/\{\{char\}\}/g, 'Sabrina');

  if (customDirective) {
    instruction += `\n\n[ADDITIONAL REAL-TIME DIRECTIVE]\n${customDirective}`;
  }

  return instruction;
}

export const VALID_LIVE_VOICES = ['Aoede', 'Kore', 'Zephyr', 'Puck', 'Fenrir', 'Charon'] as const;
export type LiveVoiceName = typeof VALID_LIVE_VOICES[number];

/**
 * Sabrina Gemini API Service Manager.
 * Handles client initialization, prompt crafting, streaming responses, and Live API configuration.
 */
class GeminiSabrinaService {
  private client: GoogleGenAI | null = null;

  /**
   * Lazily initializes and returns the GoogleGenAI client using the environment key.
   */
  public getClient(): GoogleGenAI {
    if (!this.client) {
      const apiKey = process.env.GEMINI_API_KEY || (import.meta as any).env?.VITE_GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('GEMINI_API_KEY is not configured in the environment.');
      }
      this.client = new GoogleGenAI({ apiKey });
    }
    return this.client;
  }

  /**
   * Gets the complete system instruction formatted from soul.md.
   */
  public getSystemInstruction(userName = 'Nate', customDirective?: string): string {
    return buildSabrinaSystemInstruction(userName, customDirective);
  }

  /**
   * Generates a single response from Sabrina adhering to her persona.
   */
  public async generateResponse(
    messages: PersonaMessage[],
    config: PersonaSessionConfig = {}
  ): Promise<string> {
    const ai = this.getClient();
    const systemInstruction = this.getSystemInstruction(config.userName, config.customDirective);
    const model = config.modelName || 'gemini-2.5-flash';

    // Format chat history for the Gemini API
    const contents = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }],
      }));

    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        temperature: config.temperature ?? 0.85,
      },
    });

    return response.text || '';
  }

  /**
   * Streams a response from Sabrina token-by-token.
   */
  public async *streamResponse(
    messages: PersonaMessage[],
    config: PersonaSessionConfig = {}
  ): AsyncGenerator<string, void, unknown> {
    const ai = this.getClient();
    const systemInstruction = this.getSystemInstruction(config.userName, config.customDirective);
    const model = config.modelName || 'gemini-2.5-flash';

    const contents = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }],
      }));

    const responseStream = await ai.models.generateContentStream({
      model,
      contents,
      config: {
        systemInstruction,
        temperature: config.temperature ?? 0.85,
      },
    });

    for await (const chunk of responseStream) {
      if (chunk.text) {
        yield chunk.text;
      }
    }
  }

  /**
   * Builds the Live API WebSocket session config object with soul.md injected.
   */
  public buildLiveSessionConfig(
  voiceName = 'Aoede',
  userName = 'Nate',
  customDirective?: string
) {
  const sanitizedVoice = VALID_LIVE_VOICES.find(v => v.toLowerCase() === voiceName.toLowerCase()) || 'Aoede';
  const systemInstruction = this.getSystemInstruction(userName, customDirective);

  return {
    responseModalities: ['audio'] as ['audio'],
    speechConfig: {
      voiceConfig: { prebuiltVoiceConfig: { voiceName: sanitizedVoice } },
    },
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    outputAudioTranscription: {},
    inputAudioTranscription: {},
  };
}
}

export const geminiSabrinaService = new GeminiSabrinaService();
export default geminiSabrinaService;
