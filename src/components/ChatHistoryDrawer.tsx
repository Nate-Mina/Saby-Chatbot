import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { History, X, Search, Trash2, Download, Copy, Check, Filter, MessageSquare, Clock, User, ShieldAlert, Sparkles, ArrowRight, CornerDownLeft } from 'lucide-react';
import { TranscriptEntry } from '../hooks/useLiveAPI';
import { EchoItem } from './SabrinaInterface';

interface ChatHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentTranscript: TranscriptEntry[];
  savedEchoes: EchoItem[];
  onDeleteEcho: (id: string) => void;
  onSelectTurnToPrompt?: (text: string) => void;
  onClearCurrentTranscript?: () => void;
}

export const ChatHistoryDrawer: React.FC<ChatHistoryDrawerProps> = ({
  isOpen,
  onClose,
  currentTranscript,
  savedEchoes,
  onDeleteEcho,
  onSelectTurnToPrompt,
  onClearCurrentTranscript,
}) => {
  const [activeTab, setActiveTab] = React.useState<'current' | 'saved'>('current');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [roleFilter, setRoleFilter] = React.useState<'all' | 'user' | 'model' | 'triggers'>('all');
  const [selectedEchoId, setSelectedEchoId] = React.useState<string | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  // Group current transcript into structured turns (Pairs of User -> Sabrina)
  const currentTurns = React.useMemo(() => {
    const turns: Array<{
      turnIndex: number;
      userMessage?: TranscriptEntry;
      modelMessage?: TranscriptEntry;
      systemMessages: TranscriptEntry[];
      timestamp: string;
    }> = [];

    let currentTurn: {
      turnIndex: number;
      userMessage?: TranscriptEntry;
      modelMessage?: TranscriptEntry;
      systemMessages: TranscriptEntry[];
      timestamp: string;
    } | null = null;

    let turnCount = 1;

    currentTranscript.forEach((msg) => {
      if (msg.role === 'user') {
        if (currentTurn && (currentTurn.userMessage || currentTurn.modelMessage)) {
          turns.push(currentTurn);
        }
        currentTurn = {
          turnIndex: turnCount++,
          userMessage: msg,
          systemMessages: [],
          timestamp: msg.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
      } else if (msg.role === 'model') {
        if (!currentTurn) {
          currentTurn = {
            turnIndex: turnCount++,
            systemMessages: [],
            timestamp: msg.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
        }
        currentTurn.modelMessage = msg;
      } else if (msg.role === 'system') {
        if (currentTurn) {
          currentTurn.systemMessages.push(msg);
        } else {
          turns.push({
            turnIndex: turnCount++,
            systemMessages: [msg],
            timestamp: msg.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          });
        }
      }
    });

    if (currentTurn) {
      turns.push(currentTurn);
    }

    return turns;
  }, [currentTranscript]);

  // Filter current turns based on role & search query
  const filteredTurns = React.useMemo(() => {
    return currentTurns.filter((turn) => {
      // Role filter
      if (roleFilter === 'user' && !turn.userMessage) return false;
      if (roleFilter === 'model' && !turn.modelMessage) return false;
      if (roleFilter === 'triggers') {
        const text = `${turn.userMessage?.text || ''} ${turn.modelMessage?.text || ''}`.toLowerCase();
        const hasTrigger = ['tommy', 'highway', 'betrayal', 'darvo', 'cocaine', 'fentanyl', 'trap', 'broken', 'doctor', 'appointment'].some(k => text.includes(k));
        if (!hasTrigger) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesUser = turn.userMessage?.text.toLowerCase().includes(q);
        const matchesModel = turn.modelMessage?.text.toLowerCase().includes(q);
        const matchesSys = turn.systemMessages.some(s => s.text.toLowerCase().includes(q));
        return matchesUser || matchesModel || matchesSys;
      }

      return true;
    });
  }, [currentTurns, roleFilter, searchQuery]);

  // Filter saved echoes
  const filteredEchoes = React.useMemo(() => {
    if (!searchQuery.trim()) return savedEchoes;
    const q = searchQuery.toLowerCase();
    return savedEchoes.filter(echo => 
      echo.transcript.some(msg => msg.text.toLowerCase().includes(q)) ||
      echo.timestamp.toLowerCase().includes(q)
    );
  }, [savedEchoes, searchQuery]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const exportCurrentChat = () => {
    if (currentTranscript.length === 0) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentTranscript, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `sabrina_conversation_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[75] bg-black/95 backdrop-blur-xl flex flex-col p-4 md:p-8 overflow-hidden text-left"
      >
        <div className="max-w-5xl w-full mx-auto flex flex-col h-full space-y-6">
          
          {/* Header & Mode Switcher */}
          <header className="flex flex-wrap justify-between items-center border-b border-white/10 pb-4 gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-[#ff4e00]/20 border border-[#ff4e00]/40 rounded-2xl text-[#ff8040]">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl md:text-2xl font-serif italic text-white/90">
                  Conversation Turns & History
                </h3>
                <p className="text-[10px] uppercase tracking-widest font-mono text-white/40">
                  Inspect turns, psychological states, and saved session echoes
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Tab Selector */}
              <div className="flex bg-white/5 border border-white/10 rounded-xl p-1 gap-1">
                <button
                  onClick={() => setActiveTab('current')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                    activeTab === 'current'
                      ? 'bg-[#ff4e00] text-white font-bold shadow-md shadow-[#ff4e00]/30'
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  Active Session ({currentTurns.length} Turns)
                </button>
                <button
                  onClick={() => setActiveTab('saved')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                    activeTab === 'saved'
                      ? 'bg-[#ff4e00] text-white font-bold shadow-md shadow-[#ff4e00]/30'
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  Saved Echoes ({savedEchoes.length})
                </button>
              </div>

              <button
                onClick={onClose}
                className="p-2 hover:bg-white/10 rounded-full transition-colors cursor-pointer text-white/60 hover:text-white"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </header>

          {/* Search and Filters Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white/[0.02] border border-white/5 p-3 rounded-2xl">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={activeTab === 'current' ? "Search current turns (e.g., appointment, Tommy, trauma)..." : "Search saved echoes..."}
                className="w-full bg-black/40 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs font-sans text-white focus:outline-none focus:border-[#ff4e00]/40"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Role Filter buttons if on current session */}
            {activeTab === 'current' && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                {[
                  { id: 'all' as const, label: 'All Turns' },
                  { id: 'user' as const, label: 'Nate' },
                  { id: 'model' as const, label: 'Sabrina' },
                  { id: 'triggers' as const, label: '⚠️ Triggers & Appts' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setRoleFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      roleFilter === f.id
                        ? 'bg-[#ff4e00]/20 border border-[#ff4e00]/50 text-[#ff8040] font-bold'
                        : 'bg-white/5 border border-white/5 text-white/50 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            {/* Quick Actions */}
            <div className="flex items-center gap-2">
              {activeTab === 'current' && currentTranscript.length > 0 && (
                <>
                  <button
                    onClick={exportCurrentChat}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-mono text-white/70 transition-colors cursor-pointer"
                    title="Export as JSON"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export</span>
                  </button>
                  {onClearCurrentTranscript && (
                    <button
                      onClick={onClearCurrentTranscript}
                      className="p-1.5 hover:bg-red-500/20 text-white/40 hover:text-red-400 rounded-xl transition-colors cursor-pointer"
                      title="Clear live transcript"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex-1 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
            
            {/* ACTIVE SESSION TURNS TAB */}
            {activeTab === 'current' && (
              filteredTurns.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center space-y-3 opacity-30">
                  <MessageSquare className="w-10 h-10 stroke-thin" />
                  <p className="text-sm italic">
                    {searchQuery ? "No conversation turns match your search." : "No conversation turns recorded yet in this session."}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredTurns.map((turn) => {
                    const isAppointmentMention = `${turn.userMessage?.text || ''}`.toLowerCase().includes('appointment');

                    return (
                      <motion.div
                        key={turn.turnIndex}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`p-4 md:p-5 rounded-2xl border transition-all ${
                          isAppointmentMention
                            ? 'bg-[#ff4e00]/5 border-[#ff4e00]/30 shadow-lg shadow-[#ff4e00]/5'
                            : 'bg-white/[0.02] border-white/5 hover:border-white/15'
                        }`}
                      >
                        {/* Turn Header */}
                        <div className="flex justify-between items-center mb-3 pb-2 border-b border-white/5">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full bg-[#ff4e00]/15 text-[#ff8040] text-[10px] font-mono font-bold">
                              Turn #{turn.turnIndex}
                            </span>
                            <span className="text-[10px] font-mono text-white/40 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {turn.timestamp}
                            </span>
                            {isAppointmentMention && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[9px] font-mono">
                                📅 Appointment Mentioned
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {turn.modelMessage && (
                              <button
                                onClick={() => copyToClipboard(turn.modelMessage!.text, `turn-${turn.turnIndex}`)}
                                className="p-1 hover:bg-white/10 rounded text-white/40 hover:text-white transition-colors cursor-pointer"
                                title="Copy Sabrina response"
                              >
                                {copiedId === `turn-${turn.turnIndex}` ? (
                                  <Check className="w-3.5 h-3.5 text-green-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Turn Content */}
                        <div className="space-y-3">
                          {/* User prompt if present */}
                          {turn.userMessage && (
                            <div className="bg-white/[0.03] border border-white/10 rounded-xl p-3 space-y-1">
                              <div className="flex items-center justify-between text-[9px] uppercase tracking-wider font-mono text-white/40">
                                <span className="flex items-center gap-1 text-white/70">
                                  <User className="w-3 h-3 text-[#ff4e00]" /> Nate
                                </span>
                                {onSelectTurnToPrompt && (
                                  <button
                                    onClick={() => onSelectTurnToPrompt(turn.userMessage!.text)}
                                    className="flex items-center gap-1 text-[9px] text-[#ff8040] hover:underline cursor-pointer"
                                    title="Reuse this prompt"
                                  >
                                    <CornerDownLeft className="w-2.5 h-2.5" /> Reuse
                                  </button>
                                )}
                              </div>
                              <p className="text-xs text-white/90 italic font-sans">
                                {turn.userMessage.text}
                              </p>
                            </div>
                          )}

                          {/* Sabrina response if present */}
                          {turn.modelMessage && (
                            <div className="bg-[#ff4e00]/10 border border-[#ff4e00]/20 rounded-xl p-3.5 space-y-1">
                              <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider font-mono text-[#ff8040]">
                                <Sparkles className="w-3 h-3" /> Sabrina
                              </div>
                              <p className="text-sm font-serif text-[#ffaa80] leading-relaxed">
                                {turn.modelMessage.text}
                              </p>
                            </div>
                          )}

                          {/* System Notes */}
                          {turn.systemMessages.length > 0 && (
                            <div className="space-y-1">
                              {turn.systemMessages.map((sys, idx) => (
                                <p key={idx} className="text-[10px] font-mono text-white/30 italic">
                                  [System: {sys.text}]
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )
            )}

            {/* SAVED ECHOES SESSIONS TAB */}
            {activeTab === 'saved' && (
              filteredEchoes.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center space-y-3 opacity-30">
                  <History className="w-10 h-10 stroke-thin" />
                  <p className="text-sm italic">
                    {searchQuery ? "No saved echoes match your search." : "No saved echoes found. Click 'Save Echo' during or after a conversation to store it."}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredEchoes.map((echo) => {
                    const isExpanded = selectedEchoId === echo.id;

                    return (
                      <motion.div
                        key={echo.id}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white/[0.02] border border-white/5 hover:border-white/15 p-5 rounded-2xl space-y-4 transition-all"
                      >
                        <div className="flex justify-between items-start">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono text-white/80 font-bold">
                                Session Echo
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-white/5 text-[10px] font-mono text-white/50">
                                {echo.transcript.length} turns
                              </span>
                            </div>
                            <p className="text-[10px] font-mono text-white/40 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {echo.timestamp}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setSelectedEchoId(isExpanded ? null : echo.id)}
                              className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded-lg text-xs font-mono text-white/70 transition-colors cursor-pointer"
                            >
                              {isExpanded ? 'Collapse' : 'View Full Session'}
                            </button>
                            <button
                              onClick={() => onDeleteEcho(echo.id)}
                              className="p-1.5 hover:bg-red-500/20 text-white/30 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
                              title="Delete echo"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Snippet / Expanded turns */}
                        <div className="space-y-2">
                          {(isExpanded ? echo.transcript : echo.transcript.slice(0, 3)).map((part, i) => (
                            <div
                              key={i}
                              className={`text-xs p-2.5 rounded-xl ${
                                part.role === 'user'
                                  ? 'bg-white/5 text-white/80 italic'
                                  : part.role === 'model'
                                  ? 'bg-[#ff4e00]/10 text-[#ff8040] font-serif'
                                  : 'bg-black/30 text-white/30 font-mono text-[10px]'
                              }`}
                            >
                              <span className="font-mono text-[9px] uppercase tracking-wider block opacity-50 mb-0.5">
                                {part.role === 'user' ? 'Nate' : part.role === 'model' ? 'Sabrina' : 'System'}:
                              </span>
                              {part.text}
                            </div>
                          ))}

                          {!isExpanded && echo.transcript.length > 3 && (
                            <p
                              onClick={() => setSelectedEchoId(echo.id)}
                              className="text-[10px] text-center text-[#ff8040] hover:underline cursor-pointer opacity-70 pt-1"
                            >
                              + {echo.transcript.length - 3} more exchanges (Click to expand)
                            </p>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
