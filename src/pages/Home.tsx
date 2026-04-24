import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, LayoutDashboard, ArrowRight, MessageSquare, Package, Users, MapPin, Clock, Calendar, Truck, Music, ChevronDown, ChevronUp, Scissors } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { onSnapshot, doc } from 'firebase/firestore';
import { format, parse } from 'date-fns';
import { db } from '../lib/firebase';
import { AssignmentPanel } from '../types';

export default function Home() {
  const [assignment, setAssignment] = useState<AssignmentPanel | null>(null);
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'assignments', 'current'), (doc) => {
      if (doc.exists()) {
        setAssignment(doc.data() as AssignmentPanel);
      }
    });
    return () => unsubscribe();
  }, []);

  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return 'TBA';
    try {
      // Check if it's in YYYY-MM-DD format
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return format(parse(dateStr, 'yyyy-MM-dd', new Date()), 'MMMM d, yyyy');
      }
      return dateStr;
    } catch (e) {
      return dateStr;
    }
  };

  const formatDisplayTime = (timeStr: string) => {
    if (!timeStr) return '--:--';
    try {
      // Check if it's in HH:mm format
      if (/^\d{2}:\d{2}$/.test(timeStr)) {
        return format(parse(timeStr, 'HH:mm', new Date()), 'h:mm a');
      }
      return timeStr;
    } catch (e) {
      return timeStr;
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] gap-12 py-12">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center space-y-6 max-w-2xl"
      >
        <h1 className="text-6xl font-bold tracking-tighter text-zinc-900 sm:text-7xl">
          JRGVC<br />
          <span className="text-accent italic font-serif">Member Portal</span>
        </h1>
        <p className="text-xl text-zinc-600 leading-relaxed font-medium">
          Submit absence notifications, share your feedback in the Speak-Up Space, or manage records.
        </p>
      </motion.div>

      {/* Assignment Panel */}
      {assignment && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-6xl px-4"
        >
          <div className="bg-white/90 backdrop-blur-md border border-zinc-200 rounded-[2.5rem] shadow-2xl shadow-primary/5 overflow-hidden">
            <button 
              onClick={() => setIsExpanded(!isExpanded)}
              className="w-full text-left bg-primary p-8 text-white relative overflow-hidden group transition-colors hover:bg-primary/95"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-primary-foreground/80 font-bold uppercase tracking-widest text-xs">
                    <Truck className="w-4 h-4" />
                    Current Logistics
                  </div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-3xl font-bold tracking-tight">Transportation / Item Assignment</h2>
                    {isExpanded ? <ChevronUp className="w-6 h-6 opacity-50 group-hover:opacity-100 transition-opacity" /> : <ChevronDown className="w-6 h-6 opacity-50 group-hover:opacity-100 transition-opacity" />}
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="px-4 py-2 bg-white/20 backdrop-blur-md rounded-2xl border border-white/20">
                    <p className="text-[10px] font-bold uppercase tracking-tighter opacity-70">Last Updated</p>
                    <p className="text-sm font-bold">
                      {assignment.updatedAt ? new Date(assignment.updatedAt.toDate()).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' }) : 'N/A'}
                    </p>
                  </div>
                </div>
              </div>
            </button>

            <AnimatePresence>
              {isExpanded && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="p-8 lg:p-12 space-y-12">
                    {/* Main Details Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      <div className="p-6 bg-zinc-50 rounded-3xl border border-zinc-100 space-y-3">
                        <div className="p-2 bg-white rounded-xl w-fit shadow-sm">
                          <MapPin className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Venue</p>
                          <p className="text-lg font-bold text-zinc-900">{assignment.venue || 'TBA'}</p>
                        </div>
                      </div>
                      <div className="p-6 bg-zinc-50 rounded-3xl border border-zinc-100 space-y-3">
                        <div className="p-2 bg-white rounded-xl w-fit shadow-sm">
                          <Calendar className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Date</p>
                          <p className="text-lg font-bold text-zinc-900">{formatDisplayDate(assignment.date)}</p>
                        </div>
                      </div>
                      <div className="p-6 bg-zinc-50 rounded-3xl border border-zinc-100 space-y-3">
                        <div className="p-2 bg-white rounded-xl w-fit shadow-sm">
                          <Clock className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Time Schedule</p>
                          <div className="flex items-center gap-3">
                            <div>
                              <p className="text-[10px] font-bold text-zinc-400 uppercase">Call Time</p>
                              <p className="font-bold text-zinc-900">{formatDisplayTime(assignment.callTime)}</p>
                            </div>
                            <div className="w-px h-8 bg-zinc-200" />
                            <div>
                              <p className="text-[10px] font-bold text-zinc-400 uppercase">Move Out</p>
                              <p className="font-bold text-zinc-900">{formatDisplayTime(assignment.moveOutTime)}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="p-6 bg-zinc-50 rounded-3xl border border-zinc-100 space-y-3">
                        <div className="p-2 bg-white rounded-xl w-fit shadow-sm">
                          <Truck className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Pick-up</p>
                          <p className="text-lg font-bold text-zinc-900">{assignment.pickup || 'TBA'}</p>
                        </div>
                      </div>
                    </div>

                    {/* Assignment Lists */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                      {/* Going To */}
                      <div className="space-y-6">
                        <div className="flex items-center gap-3 pb-4 border-b border-zinc-100">
                          <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                            <ArrowRight className="w-6 h-6 text-primary" />
                          </div>
                          <div>
                            <h3 className="text-xl font-bold text-zinc-900">Assigned (Going to)</h3>
                            <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Departure Logistics</p>
                          </div>
                        </div>
                        <div className="space-y-3">
                          {assignment.goingTo?.map((row, idx) => (
                            <div key={idx} className="flex items-center justify-between p-4 bg-white border border-zinc-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow group">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-zinc-50 rounded-full flex items-center justify-center text-sm font-bold text-zinc-600 group-hover:bg-primary group-hover:text-white transition-colors">
                                  {row.person.charAt(0)}
                                </div>
                                <span className="font-bold text-zinc-900">{row.person}</span>
                              </div>
                              <div className="flex items-center gap-2 px-4 py-1.5 bg-zinc-50 rounded-xl text-xs font-bold text-zinc-500 group-hover:bg-primary/5 group-hover:text-primary transition-colors">
                                <Music className="w-3.5 h-3.5" />
                                {row.item}
                              </div>
                            </div>
                          ))}
                          {(!assignment.goingTo || assignment.goingTo.length === 0) && (
                            <div className="text-center py-8 bg-zinc-50/50 rounded-3xl border border-dashed border-zinc-200">
                              <p className="text-sm text-zinc-400 font-medium">No assignments for this trip yet.</p>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Going Back */}
                      <div className="space-y-6">
                        <div className="flex items-center gap-3 pb-4 border-b border-zinc-100">
                          <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center">
                            <ArrowRight className="w-6 h-6 text-accent rotate-180" />
                          </div>
                          <div>
                            <h3 className="text-xl font-bold text-zinc-900">Assigned (Going back)</h3>
                            <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Return Logistics</p>
                          </div>
                        </div>
                        <div className="space-y-3">
                          {assignment.goingBack?.map((row, idx) => (
                            <div key={idx} className="flex items-center justify-between p-4 bg-white border border-zinc-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow group">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-zinc-50 rounded-full flex items-center justify-center text-sm font-bold text-zinc-600 group-hover:bg-accent group-hover:text-white transition-colors">
                                  {row.person.charAt(0)}
                                </div>
                                <span className="font-bold text-zinc-900">{row.person}</span>
                              </div>
                              <div className="flex items-center gap-2 px-4 py-1.5 bg-zinc-50 rounded-xl text-xs font-bold text-zinc-500 group-hover:bg-accent/5 group-hover:text-accent transition-colors">
                                <Music className="w-3.5 h-3.5" />
                                {row.item}
                              </div>
                            </div>
                          ))}
                          {(!assignment.goingBack || assignment.goingBack.length === 0) && (
                            <div className="text-center py-8 bg-zinc-50/50 rounded-3xl border border-dashed border-zinc-200">
                              <p className="text-sm text-zinc-400 font-medium">No assignments for this trip yet.</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full max-w-6xl px-4">
        <motion.div
          whileHover={{ y: -8 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <Link 
            to="/submit"
            className="group h-full block p-8 bg-white/80 backdrop-blur-sm border border-zinc-100 rounded-3xl shadow-sm hover:shadow-xl hover:border-primary transition-all duration-300 relative overflow-hidden"
          >
            <div className="absolute -right-4 -top-4 w-32 h-32 bg-zinc-50/50 rounded-full group-hover:bg-primary/5 transition-colors" />
            <div className="relative z-10 space-y-4">
              <div className="p-4 bg-primary rounded-2xl w-fit group-hover:scale-110 transition-transform">
                <ClipboardCheck className="w-8 h-8 text-white" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
                  Absence Notification
                  <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all text-primary" />
                </h2>
                <p className="text-zinc-500 font-medium">Report an upcoming absence</p>
              </div>
            </div>
          </Link>
        </motion.div>

        <motion.div
          whileHover={{ y: -8 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <Link 
            to="/speak-up"
            className="group h-full block p-8 bg-white/80 backdrop-blur-sm border border-zinc-100 rounded-3xl shadow-sm hover:shadow-xl hover:border-primary transition-all duration-300 relative overflow-hidden"
          >
            <div className="absolute -right-4 -top-4 w-32 h-32 bg-zinc-50/50 rounded-full group-hover:bg-primary/5 transition-colors" />
            <div className="relative z-10 space-y-4">
              <div className="p-4 bg-primary rounded-2xl w-fit group-hover:scale-110 transition-transform">
                <MessageSquare className="w-8 h-8 text-white" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
                  Speak-Up Space
                  <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all text-primary" />
                </h2>
                <p className="text-zinc-500 font-medium">Share feedback, suggestions, or concerns</p>
              </div>
            </div>
          </Link>
        </motion.div>

        <motion.div
          whileHover={{ y: -8 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
        >
          <Link 
            to="/logistics"
            className="group h-full block p-8 bg-white/80 backdrop-blur-sm border border-zinc-100 rounded-3xl shadow-sm hover:shadow-xl hover:border-primary transition-all duration-300 relative overflow-hidden"
          >
            <div className="absolute -right-4 -top-4 w-32 h-32 bg-zinc-50/50 rounded-full group-hover:bg-primary/5 transition-colors" />
            <div className="relative z-10 space-y-4">
              <div className="p-4 bg-primary rounded-2xl w-fit group-hover:scale-110 transition-transform">
                <Package className="w-8 h-8 text-white" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
                  Logistics Hub
                  <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all text-primary" />
                </h2>
                <p className="text-zinc-500 font-medium">Track and submit logistics items</p>
              </div>
            </div>
          </Link>
        </motion.div>

        <motion.div
          whileHover={{ y: -8 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
        >
          <Link 
            to="/directory"
            className="group h-full block p-8 bg-white/80 backdrop-blur-sm border border-zinc-100 rounded-3xl shadow-sm hover:shadow-xl hover:border-primary transition-all duration-300 relative overflow-hidden"
          >
            <div className="absolute -right-4 -top-4 w-32 h-32 bg-zinc-50/50 rounded-full group-hover:bg-primary/5 transition-colors" />
            <div className="relative z-10 space-y-4">
              <div className="p-4 bg-primary rounded-2xl w-fit group-hover:scale-110 transition-transform">
                <Users className="w-8 h-8 text-white" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
                  Officer Directory
                  <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all text-primary" />
                </h2>
                <p className="text-zinc-500 font-medium">Meet the leadership team</p>
              </div>
            </div>
          </Link>
        </motion.div>

        <motion.div
          whileHover={{ y: -8 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
        >
          <Link 
            to="/calendar"
            className="group h-full block p-8 bg-white/80 backdrop-blur-sm border border-zinc-100 rounded-3xl shadow-sm hover:shadow-xl hover:border-primary transition-all duration-300 relative overflow-hidden"
          >
            <div className="absolute -right-4 -top-4 w-32 h-32 bg-zinc-50/50 rounded-full group-hover:bg-primary/5 transition-colors" />
            <div className="relative z-10 space-y-4">
              <div className="p-4 bg-primary rounded-2xl w-fit group-hover:scale-110 transition-transform">
                <Calendar className="w-8 h-8 text-white" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
                  Event Calendar
                  <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all text-primary" />
                </h2>
                <p className="text-zinc-500 font-medium">View schedules and rehearsals</p>
              </div>
            </div>
          </Link>
        </motion.div>

        <motion.div
          whileHover={{ y: -8 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.7 }}
        >
          <Link 
            to="/members"
            className="group h-full block p-8 bg-white/80 backdrop-blur-sm border border-zinc-100 rounded-3xl shadow-sm hover:shadow-xl hover:border-primary transition-all duration-300 relative overflow-hidden"
          >
            <div className="absolute -right-4 -top-4 w-32 h-32 bg-zinc-50/50 rounded-full group-hover:bg-primary/5 transition-colors" />
            <div className="relative z-10 space-y-4">
              <div className="p-4 bg-primary rounded-2xl w-fit group-hover:scale-110 transition-transform">
                <Users className="w-8 h-8 text-white" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
                  Members
                  <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all text-primary" />
                </h2>
                <p className="text-zinc-500 font-medium">View choir members and leave credits</p>
              </div>
            </div>
          </Link>
        </motion.div>

        <motion.div
          whileHover={{ y: -8 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
        >
          <Link 
            to="/costume-request"
            className="group h-full block p-8 bg-white/80 backdrop-blur-sm border border-zinc-100 rounded-3xl shadow-sm hover:shadow-xl hover:border-primary transition-all duration-300 relative overflow-hidden"
          >
            <div className="absolute -right-4 -top-4 w-32 h-32 bg-zinc-50/50 rounded-full group-hover:bg-primary/5 transition-colors" />
            <div className="relative z-10 space-y-4">
              <div className="p-4 bg-primary rounded-2xl w-fit group-hover:scale-110 transition-transform">
                <Scissors className="w-8 h-8 text-white" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
                  Costume Request
                  <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all text-primary" />
                </h2>
                <p className="text-zinc-500 font-medium">Request costume or uniform coordination</p>
              </div>
            </div>
          </Link>
        </motion.div>

        <motion.div
          whileHover={{ y: -8 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.9 }}
        >
          <Link 
            to="/admin"
            className="group h-full block p-8 bg-white/80 backdrop-blur-sm border border-zinc-100 rounded-3xl shadow-sm hover:shadow-xl hover:border-primary transition-all duration-300 relative overflow-hidden"
          >
            <div className="absolute -right-4 -top-4 w-32 h-32 bg-zinc-50/50 rounded-full group-hover:bg-primary/5 transition-colors" />
            <div className="relative z-10 space-y-4">
              <div className="p-4 bg-zinc-100 rounded-2xl w-fit group-hover:scale-110 transition-transform">
                <LayoutDashboard className="w-8 h-8 text-primary" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-zinc-900 flex items-center gap-2">
                  Admin Login
                  <ArrowRight className="w-5 h-5 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all text-primary" />
                </h2>
                <p className="text-zinc-500 font-medium">Manage and export records</p>
              </div>
            </div>
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
