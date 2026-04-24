import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Megaphone, Info, AlertTriangle, AlertCircle } from 'lucide-react';
import { onSnapshot, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Announcement } from '../types';
import { cn } from '../lib/utils';

export default function AnnouncementPopup() {
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'announcements', 'current'), (doc) => {
      if (doc.exists()) {
        const data = doc.data() as Announcement;
        const now = new Date();
        
        const isStarted = !data.startDate || new Date(data.startDate) <= now;
        const isNotEnded = !data.endDate || new Date(data.endDate) >= now;
        
        if (data.enabled && isStarted && isNotEnded) {
          setAnnouncement(data);
          setIsOpen(true);
        } else {
          setAnnouncement(null);
          setIsOpen(false);
        }
      } else {
        setAnnouncement(null);
        setIsOpen(false);
      }
    });

    return () => unsubscribe();
  }, []);

  if (!announcement || !isOpen) return null;

  const Icon = announcement.priority === 'info' ? Info : 
               announcement.priority === 'warning' ? AlertTriangle : AlertCircle;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            setIsOpen(false);
            window.dispatchEvent(new CustomEvent('announcement-closed'));
          }}
          className="absolute inset-0 bg-zinc-900/60 backdrop-blur-md"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className={cn(
            "relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-zinc-100",
            announcement.priority === 'critical' ? "ring-4 ring-red-500/20" : 
            announcement.priority === 'warning' ? "ring-4 ring-amber-500/20" : "ring-4 ring-blue-500/20"
          )}
        >
          {/* Header Theme */}
          <div className={cn(
            "h-32 flex items-center justify-center relative",
            announcement.priority === 'info' ? "bg-blue-600" :
            announcement.priority === 'warning' ? "bg-amber-500" : "bg-red-600"
          )}>
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:20px_20px]" />
            <div className="bg-white/20 p-6 rounded-full backdrop-blur-xl">
              <Megaphone className="w-10 h-10 text-white" />
            </div>
            
            <button 
              onClick={() => {
                setIsOpen(false);
                window.dispatchEvent(new CustomEvent('announcement-closed'));
              }}
              className="absolute top-6 right-6 p-2 bg-black/10 hover:bg-black/20 text-white rounded-full transition-all group"
            >
              <X className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
            </button>
          </div>

          <div className="p-10 space-y-8 text-center">
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-3">
                <Icon className={cn(
                  "w-6 h-6",
                  announcement.priority === 'info' ? "text-blue-600" :
                  announcement.priority === 'warning' ? "text-amber-500" : "text-red-500"
                )} />
                <h2 className="text-sm font-black uppercase tracking-[0.2em] text-zinc-400">
                  Important Announcement
                </h2>
              </div>
              <p className={cn(
                "text-2xl md:text-3xl font-black text-zinc-900 leading-tight",
                announcement.size === 'large' ? "text-3xl md:text-4xl" : "text-xl md:text-2xl"
              )}>
                {announcement.message}
              </p>
            </div>

            <button
              onClick={() => {
                setIsOpen(false);
                window.dispatchEvent(new CustomEvent('announcement-closed'));
              }}
              className={cn(
                "w-full py-5 rounded-2xl font-black text-white shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98]",
                announcement.priority === 'info' ? "bg-blue-600 shadow-blue-500/20" :
                announcement.priority === 'warning' ? "bg-amber-500 shadow-amber-500/20" : "bg-red-600 shadow-red-500/20"
              )}
            >
              ACKNOWLEDGE
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
