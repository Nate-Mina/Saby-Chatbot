import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Sparkles,
  Heart,
  Shield,
  Clock,
  Download,
  Trash2,
  RefreshCw,
  Search,
  Filter,
  Eye,
  AlertTriangle,
  Brain,
  MessageSquare,
  Activity,
  ArrowUpRight,
  TrendingUp,
  Quote,
  Check
} from 'lucide-react';
import {
  EmotionalMilestone,
  EmotionalStage,
  exportMilestonesAsMarkdown
} from '../services/emotionalProgressService';

interface EmotionalProgressDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  milestones: EmotionalMilestone[];
  currentTrust: number;
  currentMood: 'Wary' | 'Guarded' | 'Hyper-vigilant' | 'Calm';
  onManualReflect: () => Promise<void>;
  onClearMilestones: () => void;
  isReflecting: boolean;
}

export const EmotionalProgressDrawer: React.FC<EmotionalProgressDrawerProps> = ({
  isOpen,
  onClose,
  milestones,
  currentTrust,
  currentMood,
  onManualReflect,
  onClearMilestones,
  isReflecting
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStage, setSelectedStage] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Filter milestones by search query and stage
  const filteredMilestones = React.useMemo(() => {
    return milestones.filter((m) => {
      const matchesStage = selectedStage === 'all' || m.stage === selectedStage;
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.sabrinasPerspective.toLowerCase().includes(q) ||
        m.catalyst.toLowerCase().includes(q) ||
        m.observedBehavior.toLowerCase().includes(q);
      return matchesStage && matchesSearch;
    });
  }, [milestones, searchQuery, selectedStage]);

  // Stage badge color helper
  const getStageColor = (stage: EmotionalStage) => {
    switch (stage) {
      case 'Stage 4: Deep Anchorage':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
      case 'Stage 3: Guarded Reciprocity':
        return 'bg-teal-500/20 text-teal-300 border-teal-500/40';
      case 'Stage 2: Cautious Thawing':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'Boundary Testing':
        return 'bg-orange-500/20 text-orange-300 border-orange-500/40';
      case 'Trauma Recovery & Repair':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
      case 'Stage 1: Guarded Perimeter':
      default:
        return 'bg-red-500/20 text-red-300 border-red-500/40';
    }
  };

  // Download markdown
  const handleDownload = () => {
    const md = exportMilestonesAsMarkdown(milestones);
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sabrina_emotional_progress_${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyQuote = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 cursor-pointer"
          />

          {/* Slide-over Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 26, stiffness: 240 }}
            className="fixed inset-y-0 right-0 w-full max-w-2xl bg-zinc-950 border-l border-white/10 z-50 flex flex-col shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="p-5 border-b border-white/10 bg-black/60 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-[#ff4e00]" />
                  <h2 className="text-lg font-serif italic tracking-wide text-white">
                    Sabrina's Evolving Perspective
                  </h2>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-white/10 text-amber-300 border border-white/10">
                    Local Journal
                  </span>
                </div>
                <p className="text-xs text-white/50 font-mono mt-1">
                  Periodic psychological milestones tracking Sabrina's slow-burning progression toward trust
                </p>
              </div>

              <button
                onClick={onClose}
                className="p-1.5 hover:bg-white/10 rounded-xl text-white/60 hover:text-white transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Current State Dashboard Banner */}
            <div className="p-4 bg-gradient-to-r from-black/80 via-white/[0.03] to-black/80 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <Heart className={`w-4 h-4 ${currentTrust > 60 ? 'text-emerald-400' : 'text-amber-400'}`} />
                  <span className="text-white/60">Trust:</span>
                  <span className="text-white font-bold">{currentTrust}%</span>
                </div>
                <div className="h-3 w-px bg-white/10" />
                <div className="flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-orange-400" />
                  <span className="text-white/60">Mood:</span>
                  <span className="text-white font-bold">{currentMood}</span>
                </div>
                <div className="h-3 w-px bg-white/10" />
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-teal-400" />
                  <span className="text-white/60">Milestones:</span>
                  <span className="text-teal-300 font-bold">{milestones.length}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={onManualReflect}
                  disabled={isReflecting}
                  className="flex items-center gap-1.5 px-3 py-1 bg-[#ff4e00]/20 hover:bg-[#ff4e00]/30 border border-[#ff4e00]/50 rounded-xl text-[11px] text-[#ff8040] transition-all cursor-pointer font-mono font-medium disabled:opacity-50"
                  title="Periodically analyze recent exchanges and record Sabrina's perspective"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isReflecting ? 'animate-spin' : ''}`} />
                  <span>{isReflecting ? 'Synthesizing...' : 'Reflect Now'}</span>
                </button>

                <button
                  onClick={handleDownload}
                  className="p-1.5 hover:bg-white/10 rounded-xl text-white/60 hover:text-white transition-colors cursor-pointer"
                  title="Download Evolution Journal (.md)"
                >
                  <Download className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setShowClearConfirm(true)}
                  className="p-1.5 hover:bg-red-500/20 text-white/40 hover:text-red-300 rounded-xl transition-colors cursor-pointer"
                  title="Reset Journal"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Clear Confirmation Modal / Banner */}
            {showClearConfirm && (
              <div className="p-3 bg-red-950/80 border-b border-red-500/30 flex items-center justify-between text-xs text-red-200">
                <span>Reset all recorded milestones back to initial baseline?</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      onClearMilestones();
                      setShowClearConfirm(false);
                    }}
                    className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded font-mono font-bold cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    onClick={() => setShowClearConfirm(false)}
                    className="px-2 py-1 bg-white/10 hover:bg-white/20 text-white/70 rounded font-mono cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Search and Stage Filter Bar */}
            <div className="p-3 bg-black/40 border-b border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type="text"
                  placeholder="Search reflections, catalysts, somatics..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-[#ff4e00]/50 font-mono"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
                <Filter className="w-3.5 h-3.5 text-white/40 shrink-0" />
                <select
                  value={selectedStage}
                  onChange={(e) => setSelectedStage(e.target.value)}
                  className="bg-black/60 border border-white/10 rounded-xl px-2 py-1 text-[11px] font-mono text-white/80 focus:outline-none focus:border-[#ff4e00]"
                >
                  <option value="all">All Stages ({milestones.length})</option>
                  <option value="Stage 1: Guarded Perimeter">Stage 1: Guarded Perimeter</option>
                  <option value="Stage 2: Cautious Thawing">Stage 2: Cautious Thawing</option>
                  <option value="Stage 3: Guarded Reciprocity">Stage 3: Guarded Reciprocity</option>
                  <option value="Stage 4: Deep Anchorage">Stage 4: Deep Anchorage</option>
                  <option value="Boundary Testing">Boundary Testing</option>
                  <option value="Trauma Recovery & Repair">Trauma Recovery & Repair</option>
                </select>
              </div>
            </div>

            {/* Milestones Timeline List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {filteredMilestones.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-12 text-center text-white/40 space-y-3 font-mono">
                  <Brain className="w-10 h-10 opacity-30 text-amber-400" />
                  <p className="text-sm">No emotional milestones found.</p>
                  <p className="text-xs text-white/30 max-w-sm">
                    As you and Nate converse with Sabrina, key moments of her evolving perspective will automatically be recorded here.
                  </p>
                  <button
                    onClick={onManualReflect}
                    disabled={isReflecting}
                    className="mt-2 px-4 py-1.5 bg-white/10 hover:bg-white/20 text-white/80 rounded-xl text-xs font-mono transition-colors cursor-pointer"
                  >
                    Reflect on Conversation Now
                  </button>
                </div>
              ) : (
                filteredMilestones.map((milestone, idx) => (
                  <motion.div
                    key={milestone.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="bg-gradient-to-br from-white/[0.04] to-black/60 border border-white/10 rounded-2xl p-4 md:p-5 shadow-xl hover:border-white/20 transition-all relative overflow-hidden"
                  >
                    {/* Top Row: Milestone Index, Stage, Trust & Delta */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold text-white/40">
                          #{milestones.length - idx}
                        </span>
                        <span
                          className={`text-[10px] px-2.5 py-0.5 rounded-full font-mono font-medium border ${getStageColor(
                            milestone.stage
                          )}`}
                        >
                          {milestone.stage}
                        </span>
                        <span className="text-[10px] text-white/40 font-mono flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {milestone.timestamp}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-white/70">
                          Turn {milestone.turnNumber}
                        </span>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                            milestone.trustDelta > 0
                              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                              : milestone.trustDelta < 0
                              ? 'bg-red-500/10 text-red-300 border-red-500/30'
                              : 'bg-white/5 text-white/60 border-white/10'
                          }`}
                        >
                          Trust {milestone.trustLevel}% (
                          {milestone.trustDelta > 0 ? `+${milestone.trustDelta}` : milestone.trustDelta}%)
                        </span>
                      </div>
                    </div>

                    {/* Milestone Title */}
                    <h3 className="text-sm font-semibold text-white/95 mb-2 flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-[#ff4e00]" />
                      {milestone.title}
                    </h3>

                    {/* Catalyst */}
                    <div className="mb-3 text-xs text-white/60 font-mono bg-black/40 p-2 rounded-xl border border-white/5">
                      <span className="text-amber-400/90 font-bold uppercase tracking-wider text-[10px] block mb-0.5">
                        Catalyst
                      </span>
                      {milestone.catalyst}
                    </div>

                    {/* SABRINA'S INNER VOICE / PERSPECTIVE (Main Feature) */}
                    <div className="relative mb-3 bg-gradient-to-r from-amber-500/[0.07] via-[#ff4e00]/[0.05] to-transparent p-3.5 rounded-xl border-l-2 border-[#ff4e00] text-amber-100/95">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-[#ffaa80] flex items-center gap-1.5 font-bold">
                          <Quote className="w-3 h-3 text-[#ff4e00]" />
                          Sabrina's Internal Perspective
                        </span>
                        <button
                          onClick={() => handleCopyQuote(milestone.sabrinasPerspective, milestone.id)}
                          className="text-[10px] text-white/40 hover:text-white transition-colors flex items-center gap-1 font-mono cursor-pointer"
                          title="Copy Sabrina's reflection"
                        >
                          {copiedId === milestone.id ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <ArrowUpRight className="w-3 h-3" />
                          )}
                          <span>{copiedId === milestone.id ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                      <p className="text-xs font-serif italic leading-relaxed text-white/90">
                        "{milestone.sabrinasPerspective}"
                      </p>
                    </div>

                    {/* Observed Somatic Behavior */}
                    {milestone.observedBehavior && (
                      <div className="mb-2 text-[11px] font-mono text-white/70 flex items-start gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-white/40 mr-1">Somatics:</span>
                          <span className="italic">{milestone.observedBehavior}</span>
                        </div>
                      </div>
                    )}

                    {/* Dialogue Quote */}
                    {milestone.keyQuote && (
                      <div className="mb-2 text-[11px] font-mono text-white/70 flex items-start gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-[#ff8040] shrink-0 mt-0.5" />
                        <div>
                          <span className="text-white/40 mr-1">Exchange Excerpt:</span>
                          <span className="text-white/80">{milestone.keyQuote}</span>
                        </div>
                      </div>
                    )}

                    {/* Psychological Evolution Note */}
                    {milestone.evolutionNote && (
                      <div className="mt-2.5 pt-2 border-t border-white/5 text-[10px] font-mono text-white/50 flex items-start gap-1.5">
                        <Brain className="w-3 h-3 text-purple-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-purple-300/70 uppercase mr-1">Psychological Note:</span>
                          {milestone.evolutionNote}
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))
              )}
            </div>

            {/* Footer Status */}
            <div className="p-3 bg-black/80 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-white/40">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Persistent in LocalStorage ({milestones.length} logged)
              </span>
              <span>Sabrina Olin • Rochester, NY</span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
