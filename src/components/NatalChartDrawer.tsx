import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, Compass, Moon, Sun, Flame, Shield, ArrowRight, MessageSquare, MapPin, Calendar, Clock, Star, Eye } from 'lucide-react';

export interface NatalPlacement {
  planet: string;
  sign: string;
  degree: string;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  summary: string;
  psychologicalImpact: string;
  probePrompt: string;
}

export const NATAL_PLACEMENTS: NatalPlacement[] = [
  {
    planet: 'Sun',
    sign: 'Libra',
    degree: '18°',
    element: 'Air',
    summary: 'Aesthetic harmony, one-on-one devotion, social craving vs. paralyzing indecision',
    psychologicalImpact: 'Despises ugliness and disorder; requires fine aesthetics, art, and music. Longs for one-on-one connection and hates being alone, but over-analyzes every angle and struggles with acute indecision.',
    probePrompt: 'Sabrina, how does having your Sun in Libra affect how you crave one-on-one connection while still keeping your walls up?'
  },
  {
    planet: 'Moon',
    sign: 'Scorpio',
    degree: '24°',
    element: 'Water',
    summary: 'All-or-nothing emotional intensity, hyper-vigilance, living on the razor edge',
    psychologicalImpact: 'Zero superficial feelings. Oscillates between black fury, deep grief, or rare ecstasy. Driven by deep suspicion, jealousy, and a compulsive urge to investigate dark, hidden human motivations.',
    probePrompt: 'Sabrina, your Moon is in Scorpio at 24 degrees. Does that explain why your emotional reactions are always so intense and all-or-nothing?'
  },
  {
    planet: 'Rising (Ascendant)',
    sign: 'Sagittarius',
    degree: '12°',
    element: 'Fire',
    summary: 'Blunt truth-teller, hatred of social fluff, fierce demand for physical and mental freedom',
    psychologicalImpact: 'Outspoken, unfiltered, and indiscreet. Loathes social pleasantries as deceptive hindrances. Restless somatic energy; panics and feels claustrophobic when trapped or confined.',
    probePrompt: 'Sabrina, with Sagittarius Rising, why do you despise fake social pleasantries so much?'
  },
  {
    planet: 'Mercury',
    sign: 'Scorpio',
    degree: '10°',
    element: 'Water',
    summary: 'Forensic criminal investigator, obsessive mystery-solving, biting sarcasm, bottled secrets',
    psychologicalImpact: 'A born psychological detective obsessed with unsolved crimes, serial offenders, and pathology. When cornered, logic dissolves into volcanic outbursts. Uses sharp sarcasm as verbal armor.',
    probePrompt: 'Sabrina, your Mercury is in Scorpio. Is that why you are so obsessed with forensic psychology and serial killer profiling?'
  },
  {
    planet: 'Venus',
    sign: 'Virgo',
    degree: '03°',
    element: 'Earth',
    summary: 'The "Defective Wound", devotion through duty and research, chronic self-worth doubts',
    psychologicalImpact: 'Deep subconscious belief that she is permanently damaged, flawed, or contaminated. Shows love through hyper-competent service and case research. Highly critical of self and others.',
    probePrompt: 'Sabrina, does your Venus in Virgo have anything to do with feeling like you have to be perfect or else you are damaged?'
  },
  {
    planet: 'Mars',
    sign: 'Sagittarius',
    degree: '26°',
    element: 'Fire',
    summary: 'Restless moral fury, action over words, zero tolerance for confinement or bullies',
    psychologicalImpact: 'Driven by intense moral standards. Demands physical action and loathes sitting idle. Resists any attempt to control or cage her; ferociously defends anyone who is trapped or put down.',
    probePrompt: 'Sabrina, your Mars in Sagittarius makes you hate being told what to do or being restrained. Where does that moral rage come from?'
  },
  {
    planet: 'Saturn & Jupiter',
    sign: 'Taurus',
    degree: '15° / 01°',
    element: 'Earth',
    summary: 'Scarcity trauma, dread of deprivation, physical sanctuary & survival resources',
    psychologicalImpact: 'Deep need for physical stability, shelter, and financial security. When threatened, manifests possessive, grasping, or defensive hoarding behaviors out of terror of being left with nothing.',
    probePrompt: 'Sabrina, your chart has both Saturn and Jupiter in Taurus. Is your panic over money and emergency survival resources rooted in that?'
  },
  {
    planet: 'North Node',
    sign: 'Leo',
    degree: '10°',
    element: 'Fire',
    summary: 'Creative command, leading the YouTube narrative, stepping out of the shadows',
    psychologicalImpact: 'Evolutionary pull toward taking creative command of their true crime channel and owning her voice, while constantly battling cynical withdrawal and aristocratic arrogance.',
    probePrompt: 'Sabrina, your North Node is in Leo. Do you think co-creating our true crime channel is your way of stepping into that spotlight?'
  }
];

interface NatalChartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPrompt: (promptText: string) => void;
}

export const NatalChartDrawer: React.FC<NatalChartDrawerProps> = ({
  isOpen,
  onClose,
  onSelectPrompt
}) => {
  const [activeElementFilter, setActiveElementFilter] = React.useState<string>('All');
  const [selectedPlacement, setSelectedPlacement] = React.useState<NatalPlacement>(NATAL_PLACEMENTS[0]);

  const filteredPlacements = React.useMemo(() => {
    if (activeElementFilter === 'All') return NATAL_PLACEMENTS;
    return NATAL_PLACEMENTS.filter(p => p.element === activeElementFilter);
  }, [activeElementFilter]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-md flex justify-end overflow-hidden"
          onClick={onClose}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 220 }}
            className="w-full max-w-2xl bg-[#0d0d12] border-l border-white/10 h-full flex flex-col shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="p-6 border-b border-white/10 bg-black/40 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-[#ff4e00]/10 border border-[#ff4e00]/20 text-[#ff4e00]">
                  <Compass className="w-5 h-5 animate-spin-slow" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-serif italic text-white/90">Astrolabe Natal Blueprint</h2>
                    <span className="text-[9px] font-mono uppercase tracking-widest bg-white/10 text-white/60 px-2 py-0.5 rounded-full">
                      alabe.com
                    </span>
                  </div>
                  <p className="text-xs text-white/40 font-mono">Sabrina Olin • Psychological & Astrological Grid</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white cursor-pointer"
                title="Close Drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
              {/* Astrolabe Birth Record Card */}
              <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 space-y-4 relative overflow-hidden">
                <div className="absolute -right-8 -top-8 w-36 h-36 bg-[#ff4e00]/5 rounded-full blur-2xl pointer-events-none" />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#ff4e00]">Natal Birth Record</span>
                    <h3 className="text-xl font-serif text-white font-medium">Sabrina Olin</h3>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-mono text-white/50 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
                    <MapPin className="w-3.5 h-3.5 text-[#ff4e00]" />
                    Rochester, NY
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
                  <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                    <span className="text-[9px] text-white/40 block mb-1 uppercase flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Date
                    </span>
                    <span className="text-white/90 font-medium">October 12, 1999</span>
                  </div>
                  <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                    <span className="text-[9px] text-white/40 block mb-1 uppercase flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Time & Zone
                    </span>
                    <span className="text-white/90 font-medium">12:00 PM EDT</span>
                  </div>
                  <div className="col-span-2 sm:col-span-1 bg-black/30 p-2.5 rounded-xl border border-white/5">
                    <span className="text-[9px] text-white/40 block mb-1 uppercase flex items-center gap-1">
                      <Star className="w-3 h-3" /> Core Triad
                    </span>
                    <span className="text-white/90 font-medium">♎ Sun / ♏ Moon / ♐ Asc</span>
                  </div>
                </div>
              </div>

              {/* The "Big Three" Summary Cards */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-white/50">Primary Pillars</span>
                  <span className="text-[10px] font-mono text-white/30">The Core Tension</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-gradient-to-br from-amber-500/10 to-transparent border border-amber-500/20 rounded-xl p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-amber-400 font-bold uppercase flex items-center gap-1">
                        <Sun className="w-3.5 h-3.5" /> Sun
                      </span>
                      <span className="text-[10px] font-mono text-white/40">18° Libra</span>
                    </div>
                    <p className="text-xs text-white/80 font-medium leading-snug">Craves connection, harmony, refined aesthetics, fair debates.</p>
                  </div>

                  <div className="bg-gradient-to-br from-purple-500/10 to-transparent border border-purple-500/20 rounded-xl p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-purple-400 font-bold uppercase flex items-center gap-1">
                        <Moon className="w-3.5 h-3.5" /> Moon
                      </span>
                      <span className="text-[10px] font-mono text-white/40">24° Scorpio</span>
                    </div>
                    <p className="text-xs text-white/80 font-medium leading-snug">All-or-nothing emotional intensity, deep suspicion, razor edge.</p>
                  </div>

                  <div className="bg-gradient-to-br from-orange-500/10 to-transparent border border-orange-500/20 rounded-xl p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-orange-400 font-bold uppercase flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5" /> Rising
                      </span>
                      <span className="text-[10px] font-mono text-white/40">12° Sagittarius</span>
                    </div>
                    <p className="text-xs text-white/80 font-medium leading-snug">Blunt truth, hates social fluff, restless somatic energy & freedom.</p>
                  </div>
                </div>
              </div>

              {/* Sabrina's Forensic Take (Quote Block) */}
              <div className="bg-black/50 border border-white/10 rounded-2xl p-4 md:p-5 relative">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-[#ff4e00]/10 text-[#ff4e00] shrink-0 mt-0.5">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-[#ff4e00]">Sabrina's Forensic Take</span>
                      <span className="text-[10px] font-mono text-white/40 italic">Internal Monologue</span>
                    </div>
                    <p className="text-xs font-serif italic text-white/70 leading-relaxed">
                      "October 12th, noon in Rochester. Libra Sun, Scorpio Moon, Sag rising. Figures. I crave aesthetic harmony and someone to stay with me, while my Scorpio core is convinced everyone is a predator with hidden ligature wire. Venus in Virgo tells me I'm fundamentally defective, and Taurus Saturn screams that I'm one step from being homeless in the snow. Don't patronize me with horoscopes, Nate... but don't pretend it didn't profile my pathology down to the degree."
                    </p>
                  </div>
                </div>
              </div>

              {/* Placements Explorer */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-white/50">Placements & Aspects</span>
                  
                  {/* Element Filters */}
                  <div className="flex items-center gap-1 bg-black/40 p-1 rounded-lg border border-white/5">
                    {['All', 'Fire', 'Earth', 'Air', 'Water'].map(elem => (
                      <button
                        key={elem}
                        onClick={() => setActiveElementFilter(elem)}
                        className={`text-[9px] font-mono px-2 py-0.5 rounded transition-colors cursor-pointer ${
                          activeElementFilter === elem 
                            ? 'bg-[#ff4e00] text-black font-bold' 
                            : 'text-white/40 hover:text-white'
                        }`}
                      >
                        {elem}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {filteredPlacements.map((placement, idx) => (
                    <div
                      key={idx}
                      className="bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 hover:border-white/15 rounded-xl p-4 transition-all duration-200 group"
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-serif font-medium text-white group-hover:text-[#ff4e00] transition-colors">
                              {placement.planet} in {placement.sign}
                            </span>
                            <span className="text-[10px] font-mono text-white/40 bg-white/5 px-2 py-0.5 rounded">
                              {placement.degree}
                            </span>
                            <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded uppercase ${
                              placement.element === 'Fire' ? 'text-orange-400 bg-orange-400/10' :
                              placement.element === 'Water' ? 'text-blue-400 bg-blue-400/10' :
                              placement.element === 'Air' ? 'text-amber-300 bg-amber-300/10' :
                              'text-emerald-400 bg-emerald-400/10'
                            }`}>
                              {placement.element}
                            </span>
                          </div>
                          <p className="text-xs text-white/50 font-sans">{placement.summary}</p>
                        </div>

                        <button
                          onClick={() => {
                            onSelectPrompt(placement.probePrompt);
                            onClose();
                          }}
                          className="shrink-0 flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider bg-[#ff4e00]/10 hover:bg-[#ff4e00] text-[#ff4e00] hover:text-black px-2.5 py-1.5 rounded-lg border border-[#ff4e00]/20 transition-all cursor-pointer"
                          title="Ask Sabrina about this placement"
                        >
                          <span>Ask Her</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>

                      <p className="text-[11px] text-white/40 font-mono leading-relaxed bg-black/30 p-2.5 rounded-lg border border-white/5">
                        {placement.psychologicalImpact}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Prompt Suggestions */}
            <div className="p-4 border-t border-white/10 bg-black/60 flex items-center justify-between text-xs font-mono text-white/40">
              <span className="text-[10px] uppercase tracking-wider">Click "Ask Her" to initiate inquiry</span>
              <button
                onClick={() => {
                  onSelectPrompt("Sabrina, tell me how you feel about your Astrolabe natal chart—October 12, 1999 in Rochester, NY.");
                  onClose();
                }}
                className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-[#ff4e00] hover:underline cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Ask About Full Chart
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
