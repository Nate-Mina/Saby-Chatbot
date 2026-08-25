import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, AlertTriangle, Heart, Eye, Sparkles, Volume2, UserCheck, Flame } from 'lucide-react';

// Import Sabrina generated portrait asset matching user photo directly
import sabrinaPortrait from '../assets/images/sabrina_exact_avatar_1786504647807.jpg';

interface SabrinaAvatarProps {
  isTalking: boolean;
  intensity: number; // 0 to 1
  mood: 'Wary' | 'Guarded' | 'Hyper-vigilant' | 'Calm';
  trustLevel: number; // 0 to 100
  activeCue?: string; // e.g., "*looks away nervously*"
  isFlashback?: boolean;
}

export const SabrinaAvatar: React.FC<SabrinaAvatarProps> = ({
  isTalking,
  intensity,
  mood,
  trustLevel,
  activeCue,
  isFlashback = false
}) => {
  const [avatarSrc, setAvatarSrc] = useState<string>(sabrinaPortrait);
  const [isBlinking, setIsBlinking] = useState(false);
  const [headPose, setHeadPose] = useState<{ rotate: number; x: number; y: number; scale: number }>({
    rotate: 0,
    x: 0,
    y: 0,
    scale: 1,
  });

  // Natural Blinking Loop (blinks every 2.5s - 5s)
  useEffect(() => {
    let blinkTimeout: NodeJS.Timeout;
    const triggerBlink = () => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 160); // eyelid down/up in 160ms
      const nextBlink = Math.random() * 3000 + 2000;
      blinkTimeout = setTimeout(triggerBlink, nextBlink);
    };

    blinkTimeout = setTimeout(triggerBlink, 2000);
    return () => clearTimeout(blinkTimeout);
  }, []);

  // Update head pose based on active non-verbal cue or mood
  useEffect(() => {
    const cueLower = (activeCue || '').toLowerCase();

    if (cueLower.includes('look') || cueLower.includes('gaze') || cueLower.includes('away') || cueLower.includes('turn')) {
      setHeadPose({ rotate: -4, x: -8, y: 2, scale: 1.02 });
    } else if (cueLower.includes('lip') || cueLower.includes('bite') || cueLower.includes('chew')) {
      setHeadPose({ rotate: 2, x: 2, y: 4, scale: 1.04 });
    } else if (cueLower.includes('cross') || cueLower.includes('hug') || cueLower.includes('shield')) {
      setHeadPose({ rotate: -2, x: -3, y: 6, scale: 0.98 });
    } else if (cueLower.includes('breath') || cueLower.includes('sigh') || cueLower.includes('exhale')) {
      setHeadPose({ rotate: 1, x: 0, y: 5, scale: 1 });
    } else if (cueLower.includes('stare') || cueLower.includes('eye') || cueLower.includes('widen')) {
      setHeadPose({ rotate: 0, x: 0, y: -3, scale: 1.06 });
    } else {
      // Mood default pose
      if (mood === 'Hyper-vigilant') {
        setHeadPose({ rotate: -3, x: -4, y: -2, scale: 1.05 });
      } else if (mood === 'Guarded') {
        setHeadPose({ rotate: 2, x: 3, y: 1, scale: 1.02 });
      } else if (mood === 'Calm') {
        setHeadPose({ rotate: 1, x: 0, y: 0, scale: 1 });
      } else {
        setHeadPose({ rotate: 0, x: 0, y: 0, scale: 1 });
      }
    }
  }, [activeCue, mood]);

  // Determine dynamic aura color based on mood and trust
  const getAuraGradient = () => {
    if (isFlashback) return 'from-red-600/40 via-purple-600/30 to-black';
    if (mood === 'Hyper-vigilant') return 'from-red-500/50 via-orange-600/30 to-red-950/40';
    if (mood === 'Guarded') return 'from-orange-500/40 via-amber-600/20 to-black/60';
    if (trustLevel > 60) return 'from-emerald-500/40 via-teal-500/20 to-emerald-950/30';
    return 'from-[#ff4e00]/30 via-orange-500/20 to-black/80';
  };

  return (
    <div className="relative flex flex-col items-center justify-center p-2">
      {/* Dynamic Outer Soundwave & Atmosphere Glow */}
      <div className="relative w-56 h-56 md:w-64 md:h-64 flex items-center justify-center">
        {/* Orbiting Audio Spectrum Equalizer Rings */}
        <AnimatePresence>
          {isTalking && (
            <>
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{
                  scale: [1, 1.25 + intensity * 0.2, 1],
                  opacity: [0.3, 0.7, 0.3],
                  rotate: [0, 180, 360],
                }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full border-2 border-dashed border-[#ff4e00]/60 blur-xs"
              />
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{
                  scale: [1.1, 1.35 + intensity * 0.1, 1.1],
                  opacity: [0.2, 0.5, 0.2],
                  rotate: [360, 180, 0],
                }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-[-12px] rounded-full border border-amber-500/40 blur-sm"
              />
            </>
          )}
        </AnimatePresence>

        {/* Ambient Mood Background Halo */}
        <motion.div
          animate={{
            scale: isTalking ? [1, 1.06, 1] : [1, 1.02, 1],
            opacity: [0.6, 0.9, 0.6],
          }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute inset-0 rounded-full bg-gradient-to-tr ${getAuraGradient()} blur-xl shadow-[0_0_40px_rgba(255,78,0,0.3)]`}
        />

        {/* Head Avatar Frame */}
        <div className="relative w-48 h-48 md:w-56 md:h-56 rounded-full border-2 border-white/20 p-1.5 bg-black/70 shadow-2xl backdrop-blur-md overflow-hidden flex items-center justify-center">
          
          {/* Main Talking Head Container with Motion */}
          <motion.div
            animate={{
              rotate: headPose.rotate,
              x: headPose.x,
              y: isTalking ? [headPose.y, headPose.y - 3, headPose.y + 1, headPose.y] : [headPose.y, headPose.y - 1, headPose.y],
              scale: isTalking ? [headPose.scale, headPose.scale * 1.02, headPose.scale] : headPose.scale,
            }}
            transition={{
              rotate: { duration: 0.8, ease: 'easeInOut' },
              x: { duration: 0.8, ease: 'easeInOut' },
              y: { duration: isTalking ? 0.25 : 3.5, repeat: Infinity, ease: 'easeInOut' },
              scale: { duration: 0.4, repeat: isTalking ? Infinity : 0 },
            }}
            className="relative w-full h-full rounded-full overflow-hidden bg-zinc-950"
          >
            {/* Photorealistic Portrait Base */}
            <img
              src={avatarSrc}
              alt="Sabrina Avatar"
              referrerPolicy="no-referrer"
              onError={() => {
                setAvatarSrc('https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=800&auto=format&fit=crop');
              }}
              className={`w-full h-full object-cover object-top transition-all duration-700 ${
                mood === 'Hyper-vigilant'
                  ? 'contrast-125 brightness-90 grayscale-[25%]'
                  : mood === 'Guarded'
                  ? 'contrast-110 brightness-95'
                  : 'contrast-100 brightness-100'
              }`}
            />

            {/* EYE BLINKING OVERLAY */}
            <AnimatePresence>
              {isBlinking && (
                <motion.div
                  initial={{ opacity: 0, scaleY: 0 }}
                  animate={{ opacity: 1, scaleY: 1 }}
                  exit={{ opacity: 0, scaleY: 0 }}
                  transition={{ duration: 0.08 }}
                  className="absolute top-[28%] left-0 right-0 h-[22%] bg-[#1c1210]/95 mix-blend-multiply flex items-center justify-center pointer-events-none z-20"
                >
                  <div className="w-full h-[2px] bg-amber-900/40 shadow-xs" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* LIP / MOUTH TALKING MORPH ANIMATION OVERLAY */}
            {isTalking && (
              <motion.div
                animate={{
                  scaleY: [0.6, 1.4, 0.8, 1.3, 0.7],
                  scaleX: [0.9, 1.1, 0.95, 1.05, 0.9],
                  opacity: [0.3, 0.7, 0.4, 0.8, 0.3],
                }}
                transition={{ duration: 0.22, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute bottom-[24%] left-[38%] right-[38%] h-[8%] rounded-full bg-gradient-to-r from-red-900/60 via-[#ff4e00]/50 to-red-900/60 blur-[1px] mix-blend-overlay pointer-events-none z-10"
              />
            )}

            {/* LIP BITE VISUAL ACTION OVERLAY */}
            {(activeCue || '').toLowerCase().includes('lip') && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.8 }}
                exit={{ opacity: 0 }}
                className="absolute bottom-[23%] left-[40%] right-[40%] h-[6%] rounded-sm bg-rose-950/80 border-t border-rose-300/40 blur-[0.5px] z-15 pointer-events-none"
              />
            )}

            {/* LOOKING AWAY EYE GAZE SHIFT OVERLAY */}
            {((activeCue || '').toLowerCase().includes('look') || (activeCue || '').toLowerCase().includes('away')) && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.35 }}
                className="absolute top-[28%] left-[20%] right-[20%] h-[18%] bg-gradient-to-r from-black/60 via-transparent to-transparent pointer-events-none z-15"
              />
            )}

            {/* Dynamic Flashback & Trauma Scanlines */}
            {isFlashback && (
              <div className="absolute inset-0 bg-red-950/30 mix-blend-color-dodge pointer-events-none z-20">
                <motion.div
                  animate={{ y: ['0%', '100%', '0%'] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                  className="w-full h-1 bg-red-500/60 shadow-[0_0_10px_rgba(255,0,0,0.8)]"
                />
              </div>
            )}

            {/* Soft Ambient Cinematic Lighting Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-amber-950/20 pointer-events-none" />
          </motion.div>

          {/* Talking Indicator Waveform Badge inside circle bottom */}
          <AnimatePresence>
            {isTalking && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute bottom-2 inset-x-8 bg-black/80 backdrop-blur-md border border-[#ff4e00]/50 rounded-full py-0.5 px-3 flex items-center justify-center gap-1 z-30 shadow-lg"
              >
                <Volume2 className="w-3 h-3 text-[#ff4e00] animate-pulse" />
                <span className="text-[9px] font-mono font-bold text-[#ff8040] uppercase tracking-wider">
                  Sabrina Speaking
                </span>
                <div className="flex gap-0.5 items-center ml-1">
                  {[...Array(4)].map((_, i) => (
                    <motion.div
                      key={i}
                      animate={{ height: [3, 12 + i * 2, 3] }}
                      transition={{ duration: 0.3, repeat: Infinity, delay: i * 0.08 }}
                      className="w-0.5 bg-[#ff4e00] rounded-full"
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ACTIVE NON-VERBAL CUE FLOATING BADGE */}
      <AnimatePresence mode="wait">
        {activeCue ? (
          <motion.div
            key={activeCue}
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.9 }}
            transition={{ duration: 0.3 }}
            className="mt-3 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-black/90 via-zinc-900/90 to-black/90 border border-[#ff4e00]/40 text-[#ffaa80] text-xs font-mono italic shadow-xl flex items-center gap-2 backdrop-blur-md"
          >
            <Eye className="w-3.5 h-3.5 text-[#ff4e00] animate-pulse" />
            <span>{activeCue}</span>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            className="mt-3 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-white/50 flex items-center gap-1.5"
          >
            <Sparkles className="w-3 h-3 text-amber-400" />
            <span>Sabrina is listening...</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
