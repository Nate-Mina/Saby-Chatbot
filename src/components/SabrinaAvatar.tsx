import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, AlertTriangle, Heart, Eye, Sparkles, Volume2, Play, Pause, Sliders, Maximize2, Minimize2 } from 'lucide-react';

// Primary Sabrina photorealistic portrait asset matching user photo
import sabrinaPortrait from '../assets/images/sabrina_exact_avatar_1786504647807.jpg';

interface SabrinaAvatarProps {
  isTalking: boolean;
  intensity: number; // 0 to 1
  mood: 'Wary' | 'Guarded' | 'Hyper-vigilant' | 'Calm';
  trustLevel: number; // 0 to 100
  activeCue?: string; // e.g., "*looks away nervously*", "*bites lip*"
  isFlashback?: boolean;
  audioLevel?: number; // 0.0 to 1.0 real-time speech energy from output audio
}

export const SabrinaAvatar: React.FC<SabrinaAvatarProps> = ({
  isTalking,
  intensity,
  mood,
  trustLevel,
  activeCue,
  isFlashback = false,
  audioLevel = 0
}) => {
  const [avatarSrc, setAvatarSrc] = useState<string>(sabrinaPortrait);
  const [viewMode, setViewMode] = useState<'orb' | 'cinematic'>('cinematic');
  const [sensitivity, setSensitivity] = useState<'subtle' | 'natural' | 'expressive'>('natural');
  const [isTestSpeaking, setIsTestSpeaking] = useState(false);
  const [testSpeechText, setTestSpeechText] = useState<string | null>(null);

  // Smooth, interpolated mouth & jaw articulation values
  const [jawOpen, setJawOpen] = useState(0); // 0.0 (closed) to 1.0 (open)
  const [mouthStretch, setMouthStretch] = useState(1.0); // 0.95 to 1.05

  const testTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const speechStepRef = useRef<number>(0);

  const isActuallySpeaking = isTalking || isTestSpeaking;

  // Sensitivity multiplier
  const sensitivityMultiplier = useMemo(() => {
    if (sensitivity === 'subtle') return 0.7;
    if (sensitivity === 'expressive') return 1.35;
    return 1.0; // natural
  }, [sensitivity]);

  // Smooth audio energy tracking with exponential decay
  const smoothedAudioRef = useRef(0);
  useEffect(() => {
    let active = true;

    const updateAudio = () => {
      if (!active) return;

      const target = isTestSpeaking
        ? (0.45 + 0.35 * Math.sin(Date.now() / 140))
        : (audioLevel * 1.8 * sensitivityMultiplier);

      // Smooth lerp: fast attack, gentle release
      if (target > smoothedAudioRef.current) {
        smoothedAudioRef.current += (target - smoothedAudioRef.current) * 0.4;
      } else {
        smoothedAudioRef.current += (target - smoothedAudioRef.current) * 0.2;
      }

      if (isActuallySpeaking) {
        // Natural speech phoneme rhythm
        speechStepRef.current += 0.15;
        const syllableRhythm = (Math.sin(speechStepRef.current * 2.8) + 1) * 0.5;
        const currentEnergy = Math.max(smoothedAudioRef.current, isTestSpeaking ? 0.35 : 0.15);

        const targetJaw = Math.min(Math.max(currentEnergy * syllableRhythm * 1.1, 0), 1.0);
        const targetStretch = 1.0 + (Math.sin(speechStepRef.current * 1.6) * 0.04 * currentEnergy);

        setJawOpen(prev => prev + (targetJaw - prev) * 0.35);
        setMouthStretch(prev => prev + (targetStretch - prev) * 0.3);
      } else {
        // Return smoothly to natural resting lips
        setJawOpen(prev => (prev > 0.01 ? prev * 0.75 : 0));
        setMouthStretch(prev => 1.0 + (prev - 1.0) * 0.75);
      }

      animFrameRef.current = requestAnimationFrame(updateAudio);
    };

    animFrameRef.current = requestAnimationFrame(updateAudio);

    return () => {
      active = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isActuallySpeaking, audioLevel, sensitivityMultiplier, isTestSpeaking]);

  // Handle active non-verbal cues and psychological poses
  const cueLower = (activeCue || '').toLowerCase();
  const isLookingAway = cueLower.includes('look') || cueLower.includes('gaze') || cueLower.includes('away') || cueLower.includes('turn');
  const isTense = cueLower.includes('cross') || cueLower.includes('shield') || mood === 'Hyper-vigilant';

  // Smooth baseline posture reflecting her psychological state
  const basePose = useMemo(() => {
    if (isLookingAway) return { rotate: -4.0, x: -6, y: 1, scale: 1.01 };
    if (mood === 'Hyper-vigilant') return { rotate: -1.5, x: -2, y: -1, scale: 1.02 };
    if (mood === 'Guarded') return { rotate: 1.5, x: 2, y: 0, scale: 1.01 };
    return { rotate: 0, x: 0, y: 0, scale: 1.0 };
  }, [isLookingAway, mood]);

  // Ambient aura atmosphere color
  const getAuraGradient = () => {
    if (isFlashback) return 'from-red-600/40 via-purple-600/25 to-black/60';
    if (mood === 'Hyper-vigilant' || trustLevel < 30) return 'from-red-500/40 via-orange-600/20 to-red-950/30';
    if (mood === 'Guarded' || trustLevel < 55) return 'from-amber-500/30 via-orange-600/15 to-black/50';
    if (trustLevel > 65) return 'from-emerald-500/30 via-teal-500/15 to-emerald-950/25';
    return 'from-[#ff4e00]/20 via-orange-500/10 to-black/70';
  };

  // Test Speech Trigger Function
  const handleTestSpeech = () => {
    if (isTestSpeaking) {
      if (testTimeoutRef.current) clearTimeout(testTimeoutRef.current);
      setIsTestSpeaking(false);
      setTestSpeechText(null);
      return;
    }

    const testLines = [
      "I don't lower my guard easily, Nate. But I'm listening.",
      "October 12th in Rochester... Astrolabe didn't lie about my pathology.",
      "Look at me carefully. I'm right here with you.",
      "No games, Nate... talk to me for real."
    ];
    const picked = testLines[Math.floor(Math.random() * testLines.length)];
    setTestSpeechText(picked);
    setIsTestSpeaking(true);

    testTimeoutRef.current = setTimeout(() => {
      setIsTestSpeaking(false);
      setTestSpeechText(null);
    }, 4500);
  };

  return (
    <div className="relative flex flex-col items-center justify-center p-1 w-full max-w-xl mx-auto">
      {/* TOP CONTROLS: Mode Switcher & Articulation Presets */}
      <div className="flex items-center justify-between w-full px-3 py-1.5 mb-2 bg-black/40 border border-white/10 rounded-xl backdrop-blur-md text-[11px] font-mono">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-white/70">
            <span className={`w-2 h-2 rounded-full ${isActuallySpeaking ? 'bg-green-400 animate-pulse' : 'bg-amber-400/80'}`} />
            <span className="uppercase tracking-wider font-semibold text-[10px]">
              {isActuallySpeaking ? 'Sabrina Speaking (Live Lips)' : 'Attentive (Listening)'}
            </span>
          </div>
          {audioLevel > 0.05 && (
            <span className="text-[9px] text-[#ff4e00] bg-[#ff4e00]/10 px-1.5 py-0.5 rounded border border-[#ff4e00]/20">
              {Math.round(audioLevel * 100)}% vol
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Sensitivity cycle */}
          <button
            onClick={() => {
              if (sensitivity === 'subtle') setSensitivity('natural');
              else if (sensitivity === 'natural') setSensitivity('expressive');
              else setSensitivity('subtle');
            }}
            className="flex items-center gap-1 text-[10px] text-white/50 hover:text-white bg-white/5 hover:bg-white/10 px-2 py-0.5 rounded transition-colors cursor-pointer"
            title="Adjust lip articulation sensitivity"
          >
            <Sliders className="w-3 h-3 text-amber-400" />
            <span className="capitalize">{sensitivity}</span>
          </button>

          {/* Test Speech Button */}
          <button
            onClick={handleTestSpeech}
            className={`flex items-center gap-1 text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded transition-all cursor-pointer ${
              isTestSpeaking 
                ? 'bg-[#ff4e00] text-black font-bold shadow-[0_0_12px_rgba(255,78,0,0.5)]' 
                : 'bg-white/10 hover:bg-white/20 text-white/80'
            }`}
            title="Preview natural talking head articulation"
          >
            {isTestSpeaking ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isTestSpeaking ? 'Stop Test' : 'Test Lips'}</span>
          </button>

          {/* Frame Toggle */}
          <button
            onClick={() => setViewMode(v => v === 'orb' ? 'cinematic' : 'orb')}
            className="p-1 text-white/50 hover:text-white hover:bg-white/10 rounded transition-colors cursor-pointer"
            title={viewMode === 'cinematic' ? 'Switch to Orb avatar' : 'Switch to Cinematic Portrait Stage'}
          >
            {viewMode === 'cinematic' ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* STAGE CONTAINER (Cinematic Studio Frame OR Circular Orb) */}
      <div className="relative flex items-center justify-center">
        
        {/* Ambient Mood Glow (Clean, smooth atmospheric pulse) */}
        <motion.div
          animate={{
            scale: isActuallySpeaking ? [1, 1.03, 1] : [1, 1.01, 1],
            opacity: [0.45, 0.7, 0.45],
          }}
          transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute inset-0 rounded-2xl md:rounded-3xl bg-gradient-to-tr ${getAuraGradient()} blur-2xl pointer-events-none z-0`}
        />

        {/* Outer subtle voice halo when speaking */}
        {isActuallySpeaking && (
          <motion.div
            animate={{
              scale: [1, 1.05 + (jawOpen * 0.05), 1],
              opacity: [0.25, 0.5, 0.25],
            }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-[-8px] rounded-2xl md:rounded-3xl border border-[#ff4e00]/30 blur-xs pointer-events-none z-0"
          />
        )}

        {/* MAIN TALKING HEAD CONTAINER */}
        <div
          className={`relative z-10 overflow-hidden border border-white/20 bg-black/90 shadow-2xl backdrop-blur-md transition-all duration-500 ${
            viewMode === 'cinematic'
              ? 'w-72 h-84 sm:w-80 sm:h-96 rounded-2xl md:rounded-3xl p-1.5'
              : 'w-52 h-52 sm:w-60 sm:h-60 rounded-full p-1.5'
          }`}
        >
          {/* Natural Organic Head Motion Container */}
          <motion.div
            animate={{
              rotate: basePose.rotate + (isActuallySpeaking ? Math.sin(Date.now() / 600) * 0.6 : 0),
              x: basePose.x,
              // Smooth, continuous lifelike respiration wave + gentle conversational cadence
              y: isActuallySpeaking
                ? [basePose.y, basePose.y + 1.8, basePose.y]
                : [basePose.y, basePose.y - 2.2, basePose.y],
              scale: isActuallySpeaking
                ? basePose.scale * (1.0 + Math.min(jawOpen * 0.015, 0.018))
                : basePose.scale,
            }}
            transition={{
              rotate: { duration: 0.8, ease: 'easeOut' },
              x: { duration: 0.6, ease: 'easeOut' },
              y: { duration: isActuallySpeaking ? 1.4 : 3.8, repeat: Infinity, ease: 'easeInOut' },
              scale: { duration: 0.2, ease: 'easeOut' },
            }}
            className="relative w-full h-full rounded-[inherit] overflow-hidden bg-zinc-950 select-none"
          >
            {/* Base Photorealistic Portrait (Preserves Sabrina's natural face) */}
            <img
              src={avatarSrc}
              alt="Sabrina Talking Head"
              referrerPolicy="no-referrer"
              onError={() => {
                setAvatarSrc('https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=800&auto=format&fit=crop');
              }}
              className={`w-full h-full object-cover object-top transition-all duration-700 pointer-events-none ${
                mood === 'Hyper-vigilant'
                  ? 'contrast-120 brightness-95'
                  : mood === 'Guarded'
                  ? 'contrast-110 brightness-98'
                  : 'contrast-100 brightness-100'
              }`}
            />

            {/* SEAMLESS PHOTO-BASED LOWER JAW & LIP ARTICULATION */}
            {/* The mandibular segment (lower lip & chin) moves down organically with speech volume */}
            <div
              className="absolute inset-0 pointer-events-none overflow-hidden"
              style={{
                clipPath: 'ellipse(26% 22% at 50% 68%)',
                transform: `translateY(${jawOpen * 2.8}px) scaleX(${mouthStretch})`,
                transition: 'transform 0.06s ease-out',
                transformOrigin: '50% 58%'
              }}
            >
              <img
                src={avatarSrc}
                alt=""
                className="w-full h-full object-cover object-top pointer-events-none"
                referrerPolicy="no-referrer"
              />
            </div>

            {/* NATURAL ORAL APERTURE (Inner lip shadow & depth during speech) */}
            {/* Appears smoothly only as lips part, blending with mix-blend-mode: multiply */}
            <div
              className="absolute left-[38%] right-[38%] top-[60.5%] h-[3.2%] pointer-events-none z-15 flex items-center justify-center transition-opacity duration-75"
              style={{
                opacity: jawOpen > 0.06 ? Math.min(jawOpen * 1.6, 0.85) : 0,
                transform: `scaleX(${mouthStretch}) scaleY(${Math.max(0.4, jawOpen * 1.4)})`,
                transformOrigin: '50% 50%'
              }}
            >
              {/* Soft feathered oral cavity shadow */}
              <div
                className="w-full h-full rounded-full"
                style={{
                  background: 'radial-gradient(ellipse at 50% 50%, rgba(22, 6, 9, 0.95) 0%, rgba(55, 15, 20, 0.6) 65%, transparent 100%)',
                  mixBlendMode: 'multiply',
                  filter: 'blur(0.8px)'
                }}
              />

              {/* Subtle dental enamel glint on wide vowels */}
              <div
                className="absolute top-[1px] w-[50%] h-[35%] rounded-full bg-white/30 transition-opacity duration-75"
                style={{
                  opacity: jawOpen > 0.35 ? 0.45 : 0,
                  filter: 'blur(0.6px)'
                }}
              />
            </div>

            {/* Dynamic Trauma Scanlines during Flashback */}
            {isFlashback && (
              <div className="absolute inset-0 bg-red-950/40 mix-blend-color-dodge pointer-events-none z-35">
                <motion.div
                  animate={{ y: ['0%', '100%', '0%'] }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
                  className="w-full h-1.5 bg-red-500/70 shadow-[0_0_12px_rgba(255,0,0,0.9)]"
                />
              </div>
            )}

            {/* Subtle Studio Vignette & Cinematic Ambient Rim Lighting */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10 pointer-events-none z-20" />
            <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-[inherit] pointer-events-none z-20" />
          </motion.div>

          {/* SPEAKING AUDIO LEVEL VISUALIZER STRIP (Bottom of Avatar Frame) */}
          <AnimatePresence>
            {isActuallySpeaking && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="absolute bottom-3 inset-x-6 bg-black/90 backdrop-blur-md border border-[#ff4e00]/50 rounded-full py-1 px-3 flex items-center justify-between z-40 shadow-xl"
              >
                <div className="flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-[#ff4e00] animate-pulse" />
                  <span className="text-[9px] font-mono font-bold text-[#ff9966] uppercase tracking-wider">
                    {isTestSpeaking ? 'Lip-Sync Preview' : 'Sabrina Speaking'}
                  </span>
                </div>
                
                {/* 6-Band Real-Time Visualizer Bars */}
                <div className="flex gap-0.5 items-center">
                  {[...Array(6)].map((_, i) => (
                    <motion.div
                      key={i}
                      animate={{
                        height: [
                          3,
                          Math.max(4, (jawOpen * 14) + (i % 2 === 0 ? 4 : 8)),
                          3
                        ]
                      }}
                      transition={{
                        duration: 0.2,
                        repeat: Infinity,
                        delay: i * 0.04,
                        ease: 'easeInOut'
                      }}
                      className="w-0.5 bg-[#ff4e00] rounded-full"
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* SPOKEN TEST DIALOGUE BUBBLE (Visible during test speech) */}
      <AnimatePresence>
        {testSpeechText && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.95 }}
            className="mt-2.5 px-4 py-2 bg-black/90 border border-[#ff4e00]/50 rounded-xl text-xs font-serif italic text-white/90 text-center max-w-sm shadow-xl backdrop-blur-md"
          >
            "{testSpeechText}"
          </motion.div>
        )}
      </AnimatePresence>

      {/* ACTIVE NON-VERBAL CUE FLOATING PILL */}
      <AnimatePresence mode="wait">
        {activeCue ? (
          <motion.div
            key={activeCue}
            initial={{ opacity: 0, y: 6, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.92 }}
            transition={{ duration: 0.25 }}
            className="mt-2.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-black/95 via-zinc-900/95 to-black/95 border border-[#ff4e00]/50 text-[#ffb399] text-[11px] font-mono italic shadow-lg flex items-center gap-2 backdrop-blur-md"
          >
            <Eye className="w-3.5 h-3.5 text-[#ff4e00] animate-pulse" />
            <span>{activeCue}</span>
          </motion.div>
        ) : (
          !testSpeechText && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              className="mt-2 px-3 py-0.5 rounded-full bg-white/5 border border-white/10 text-[9px] font-mono text-white/50 flex items-center gap-1.5"
            >
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>Sabrina is tracking your voice...</span>
            </motion.div>
          )
        )}
      </AnimatePresence>
    </div>
  );
};
