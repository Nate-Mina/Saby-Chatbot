import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, CheckCircle2, Circle, Clock, Plus, Trash2, ExternalLink, AlertCircle, RefreshCw, X, ShieldCheck, Check } from 'lucide-react';
import { googleTasksService, GoogleTaskItem, ExtractedAppointment } from '../services/googleTasksService';
import { getAccessToken, signInWithGoogle } from '../lib/firebase';
import { User } from 'firebase/auth';

interface GoogleTasksAppointmentsProps {
  user: User | null;
  detectedAppointment: ExtractedAppointment | null;
  onClearDetected: () => void;
  onAppointmentAdded?: (task: GoogleTaskItem) => void;
}

export const GoogleTasksAppointments: React.FC<GoogleTasksAppointmentsProps> = ({
  user,
  detectedAppointment,
  onClearDetected,
  onAppointmentAdded,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [tasks, setTasks] = React.useState<GoogleTaskItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [isAdding, setIsAdding] = React.useState(false);
  const [needsAuth, setNeedsAuth] = React.useState(false);
  const [customTitle, setCustomTitle] = React.useState('');
  const [customDate, setCustomDate] = React.useState('');
  const [customTime, setCustomTime] = React.useState('');
  const [showManualForm, setShowManualForm] = React.useState(false);
  const [successToast, setSuccessToast] = React.useState<string | null>(null);

  // Check auth and load tasks
  const loadTasks = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        setNeedsAuth(true);
        setLoading(false);
        return;
      }
      setNeedsAuth(false);
      const listId = await googleTasksService.getOrCreateDefaultList();
      const items = await googleTasksService.getTasks(listId);
      setTasks(items);
    } catch (err: any) {
      console.warn('Google Tasks load error:', err);
      if (err?.message?.includes('NOT_AUTHENTICATED') || err?.message?.includes('401') || err?.message?.includes('credentials')) {
        setNeedsAuth(true);
      } else {
        setError(err?.message || 'Failed to load Google Tasks.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (isOpen) {
      loadTasks();
    }
  }, [isOpen, loadTasks, user]);

  const handleAuthenticate = async () => {
    try {
      setLoading(true);
      setError(null);
      await signInWithGoogle();
      setNeedsAuth(false);
      await loadTasks();
    } catch (err: any) {
      setError(err?.message || 'Failed to authenticate Google Tasks.');
    } finally {
      setLoading(false);
    }
  };

  // Confirm and add detected appointment
  const handleConfirmDetectedAppointment = async () => {
    if (!detectedAppointment) return;

    setIsAdding(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        await signInWithGoogle();
      }

      const listId = await googleTasksService.getOrCreateDefaultList();
      const created = await googleTasksService.createAppointmentTask({
        title: detectedAppointment.title,
        notes: `Sabrina conversation context: "${detectedAppointment.rawText}"`,
        dueISO: detectedAppointment.dueISO,
      }, listId);

      setTasks(prev => [created, ...prev]);
      onAppointmentAdded?.(created);
      onClearDetected();

      setSuccessToast(`Added "${created.title}" to Google Tasks!`);
      setTimeout(() => setSuccessToast(null), 3500);
    } catch (err: any) {
      setError(err?.message || 'Failed to add appointment to Google Tasks.');
    } finally {
      setIsAdding(false);
    }
  };

  // Toggle completion
  const handleToggleTask = async (task: GoogleTaskItem) => {
    try {
      const updated = await googleTasksService.toggleTaskStatus(task.id, task.status);
      setTasks(prev => prev.map(t => (t.id === task.id ? updated : t)));
    } catch (err: any) {
      setError(err?.message || 'Failed to update task.');
    }
  };

  // Delete task with user confirmation
  const handleDeleteTask = async (task: GoogleTaskItem) => {
    const confirmed = window.confirm(`Delete "${task.title}" from Google Tasks?`);
    if (!confirmed) return;

    try {
      await googleTasksService.deleteTask(task.id);
      setTasks(prev => prev.filter(t => t.id !== task.id));
    } catch (err: any) {
      setError(err?.message || 'Failed to delete task.');
    }
  };

  // Create manual appointment task
  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;

    setIsAdding(true);
    setError(null);
    try {
      let dueISO: string | undefined;
      if (customDate) {
        const d = new Date(customDate);
        if (customTime) {
          const [hours, minutes] = customTime.split(':').map(Number);
          d.setHours(hours, minutes, 0, 0);
        } else {
          d.setHours(12, 0, 0, 0);
        }
        dueISO = d.toISOString();
      }

      const listId = await googleTasksService.getOrCreateDefaultList();
      const created = await googleTasksService.createAppointmentTask({
        title: customTitle.trim(),
        notes: 'Manually scheduled appointment via Sabrina Guarded Echoes.',
        dueISO,
      }, listId);

      setTasks(prev => [created, ...prev]);
      setCustomTitle('');
      setCustomDate('');
      setCustomTime('');
      setShowManualForm(false);
      setSuccessToast(`Created "${created.title}" in Google Tasks!`);
      setTimeout(() => setSuccessToast(null), 3000);
    } catch (err: any) {
      setError(err?.message || 'Failed to create task in Google Tasks.');
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <>
      {/* Toast Notification */}
      <AnimatePresence>
        {successToast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 z-[90] bg-gradient-to-r from-emerald-950 to-emerald-900 border border-emerald-500/50 text-emerald-100 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-xs font-mono backdrop-blur-md"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DETECTED APPOINTMENT BANNER / CONFIRMATION MODAL */}
      <AnimatePresence>
        {detectedAppointment && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            className="w-full max-w-xl mx-auto my-3 bg-gradient-to-r from-[#1c120c] via-[#241712] to-[#1a100c] border-2 border-[#ff4e00]/60 rounded-2xl p-4 shadow-2xl backdrop-blur-md text-left relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#ff4e00]/10 rounded-full blur-2xl pointer-events-none" />
            
            <div className="flex justify-between items-start mb-2 relative z-10">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-[#ff4e00]/20 text-[#ff8040]">
                  <Calendar className="w-4 h-4 text-[#ff4e00]" />
                </span>
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-mono text-[#ff8040] font-bold flex items-center gap-1.5">
                    <span>Appointment Mention Detected</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#ff4e00] animate-ping" />
                  </div>
                  <h4 className="text-sm font-semibold text-white/95">
                    {detectedAppointment.title}
                  </h4>
                </div>
              </div>

              <button
                onClick={onClearDetected}
                className="p-1 text-white/40 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-black/40 rounded-xl p-2.5 my-2 text-xs font-mono text-white/70 space-y-1 border border-white/5 relative z-10">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[#ff4e00]" />
                <span>
                  Date & Time: <strong className="text-white">{detectedAppointment.displayDate} {detectedAppointment.displayTime ? `@ ${detectedAppointment.displayTime}` : ''}</strong>
                </span>
              </div>
              <p className="text-[11px] text-white/50 italic line-clamp-1">
                Context: "{detectedAppointment.rawText}"
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t border-white/10 relative z-10">
              <span className="text-[10px] font-mono text-white/50">
                Add this appointment to Google Tasks?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClearDetected}
                  className="px-3 py-1.5 rounded-xl border border-white/10 text-[10px] font-mono text-white/60 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  Ignore
                </button>
                <button
                  type="button"
                  disabled={isAdding}
                  onClick={handleConfirmDetectedAppointment}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-[#ff4e00] hover:bg-[#ff6a20] text-white rounded-xl text-[10px] font-mono font-bold shadow-lg shadow-[#ff4e00]/25 transition-all cursor-pointer hover:scale-105 active:scale-95 disabled:opacity-50"
                >
                  {isAdding ? (
                    <RefreshCw className="w-3 h-3 animate-spin" />
                  ) : (
                    <Check className="w-3 h-3" />
                  )}
                  <span>{isAdding ? 'Adding...' : 'Add to Google Tasks'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Action Trigger Button for Tasks Panel */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] font-mono opacity-60 hover:opacity-100 transition-all cursor-pointer px-3 py-1.5 rounded-xl bg-white/5 hover:bg-[#ff4e00]/15 hover:text-[#ff8040] border border-white/10 hover:border-[#ff4e00]/40"
        title="View and manage Google Tasks appointments"
      >
        <Calendar className="w-3.5 h-3.5 text-[#ff4e00]" />
        <span>Google Tasks</span>
        {tasks.length > 0 && (
          <span className="px-1.5 py-0.2 rounded-full bg-[#ff4e00]/30 text-[#ffaa80] text-[9px] font-bold">
            {tasks.filter(t => t.status === 'needsAction').length}
          </span>
        )}
      </button>

      {/* Full Tasks / Appointments Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/90 backdrop-blur-xl flex justify-end"
          >
            <div className="w-full max-w-lg bg-[#110d0d] border-l border-white/10 h-full flex flex-col shadow-2xl p-6 md:p-8 overflow-hidden">
              
              {/* Header */}
              <div className="flex justify-between items-start border-b border-white/10 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[#ff4e00]">
                    <Calendar className="w-5 h-5" />
                    <h3 className="text-xl font-serif italic text-white/90">Google Tasks & Appointments</h3>
                  </div>
                  <p className="text-[10px] uppercase tracking-widest font-mono text-white/40">
                    Synced with your Google Workspace Account
                  </p>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors cursor-pointer text-white/60 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Auth Prompt if needed */}
              {needsAuth ? (
                <div className="my-auto text-center space-y-4 p-6 bg-white/[0.02] border border-white/10 rounded-2xl">
                  <ShieldCheck className="w-10 h-10 text-[#ff4e00] mx-auto opacity-70" />
                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-white">Google Tasks Authorization Required</h4>
                    <p className="text-xs text-white/50 leading-relaxed">
                      Connect your Google Account to view, schedule, and sync appointments directly with Google Tasks.
                    </p>
                  </div>
                  <button
                    onClick={handleAuthenticate}
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#ff4e00] hover:bg-[#ff6a20] text-white rounded-xl text-xs font-mono font-bold transition-all shadow-lg shadow-[#ff4e00]/20 cursor-pointer"
                  >
                    {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Calendar className="w-4 h-4" />}
                    Sign in & Connect Google Tasks
                  </button>
                </div>
              ) : (
                <div className="flex-1 flex flex-col overflow-hidden pt-4 space-y-4">
                  
                  {/* Action Bar */}
                  <div className="flex justify-between items-center gap-2">
                    <button
                      onClick={() => setShowManualForm(!showManualForm)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-mono text-white/80 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#ff4e00]" />
                      <span>{showManualForm ? 'Cancel New Task' : 'New Appointment'}</span>
                    </button>

                    <button
                      onClick={loadTasks}
                      disabled={loading}
                      className="p-2 hover:bg-white/5 rounded-xl border border-white/5 text-white/40 hover:text-white transition-colors cursor-pointer"
                      title="Refresh Tasks"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#ff4e00]' : ''}`} />
                    </button>
                  </div>

                  {/* Manual Creation Form */}
                  <AnimatePresence>
                    {showManualForm && (
                      <motion.form
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        onSubmit={handleCreateManual}
                        className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 space-y-3"
                      >
                        <div className="space-y-1">
                          <label className="text-[10px] font-mono uppercase tracking-wider text-white/50">
                            Appointment Title
                          </label>
                          <input
                            type="text"
                            required
                            value={customTitle}
                            onChange={(e) => setCustomTitle(e.target.value)}
                            placeholder="e.g. Therapy with Dr. Ramirez"
                            className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs font-sans focus:outline-none focus:border-[#ff4e00]/50"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[10px] font-mono uppercase tracking-wider text-white/50">
                              Date
                            </label>
                            <input
                              type="date"
                              value={customDate}
                              onChange={(e) => setCustomDate(e.target.value)}
                              className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-1.5 text-xs font-mono focus:outline-none focus:border-[#ff4e00]/50 text-white/80"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-mono uppercase tracking-wider text-white/50">
                              Time
                            </label>
                            <input
                              type="time"
                              value={customTime}
                              onChange={(e) => setCustomTime(e.target.value)}
                              className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-1.5 text-xs font-mono focus:outline-none focus:border-[#ff4e00]/50 text-white/80"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={isAdding || !customTitle.trim()}
                          className="w-full py-2 bg-[#ff4e00] hover:bg-[#ff6a20] text-white rounded-xl text-xs font-mono font-bold transition-all shadow-md cursor-pointer disabled:opacity-40"
                        >
                          {isAdding ? 'Saving to Google Tasks...' : 'Save Appointment'}
                        </button>
                      </motion.form>
                    )}
                  </AnimatePresence>

                  {/* Error Notification */}
                  {error && (
                    <div className="p-3 bg-red-950/40 border border-red-500/40 rounded-xl text-xs font-mono text-red-300 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Tasks List */}
                  <div className="flex-1 overflow-y-auto pr-1 space-y-2.5 custom-scrollbar">
                    {loading && tasks.length === 0 ? (
                      <div className="py-12 flex flex-col items-center justify-center space-y-3 opacity-40">
                        <RefreshCw className="w-6 h-6 animate-spin text-[#ff4e00]" />
                        <p className="text-xs font-mono">Syncing Google Tasks...</p>
                      </div>
                    ) : tasks.length === 0 ? (
                      <div className="py-12 text-center space-y-2 opacity-40">
                        <Calendar className="w-8 h-8 mx-auto stroke-thin" />
                        <p className="text-xs italic">No appointment tasks found in Google Tasks.</p>
                        <p className="text-[10px] font-mono">Tell Sabrina about an appointment or add one manually.</p>
                      </div>
                    ) : (
                      tasks.map((task) => {
                        const isDone = task.status === 'completed';
                        const dueDate = task.due ? new Date(task.due) : null;

                        return (
                          <motion.div
                            key={task.id}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`p-3.5 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                              isDone
                                ? 'bg-white/[0.01] border-white/5 opacity-50'
                                : 'bg-white/[0.03] border-white/10 hover:border-[#ff4e00]/40'
                            }`}
                          >
                            <div className="flex items-start gap-3 flex-1 min-w-0">
                              <button
                                onClick={() => handleToggleTask(task)}
                                className="mt-0.5 text-white/40 hover:text-green-400 transition-colors cursor-pointer shrink-0"
                                title={isDone ? 'Mark uncompleted' : 'Mark completed'}
                              >
                                {isDone ? (
                                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                                ) : (
                                  <Circle className="w-4 h-4 hover:text-[#ff4e00]" />
                                )}
                              </button>

                              <div className="space-y-1 min-w-0">
                                <h5 className={`text-xs font-medium ${isDone ? 'line-through text-white/40' : 'text-white/90'}`}>
                                  {task.title}
                                </h5>

                                {dueDate && (
                                  <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#ff8040]">
                                    <Clock className="w-3 h-3 text-[#ff4e00]" />
                                    <span>
                                      Due: {dueDate.toLocaleDateString()} {dueDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>
                                )}

                                {task.notes && (
                                  <p className="text-[10px] text-white/40 line-clamp-2 italic font-serif">
                                    {task.notes}
                                  </p>
                                )}
                              </div>
                            </div>

                            <button
                              onClick={() => handleDeleteTask(task)}
                              className="p-1 opacity-20 hover:opacity-100 hover:text-red-400 rounded transition-opacity cursor-pointer shrink-0"
                              title="Delete task"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </motion.div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* Footer */}
              <div className="pt-4 border-t border-white/10 text-center text-[10px] font-mono text-white/30">
                Sabrina can track appointments mentioned in voice or text.
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
