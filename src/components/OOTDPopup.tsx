import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Shirt, Users, Info } from 'lucide-react';
import { onSnapshot, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { OOTDConfig, Announcement } from '../types';
import { cn } from '../lib/utils';

export default function OOTDPopup() {
  const [ootd, setOotd] = useState<OOTDConfig | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isAnnouncementActive, setIsAnnouncementActive] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    // Listen to OOTD
    const unsubscribeOOTD = onSnapshot(doc(db, 'settings', 'ootd'), (doc) => {
      if (doc.exists()) {
        const data = doc.data() as OOTDConfig;
        if (data.enabled) {
          setOotd(data);
        } else {
          setOotd(null);
          setIsOpen(false);
        }
      }
    });

    // Listen to Announcement to know if one is active
    const unsubscribeAnnouncement = onSnapshot(doc(db, 'announcements', 'current'), (doc) => {
      if (doc.exists()) {
        const data = doc.data() as Announcement;
        const now = new Date();
        const isStarted = !data.startDate || new Date(data.startDate) <= now;
        const isNotEnded = !data.endDate || new Date(data.endDate) >= now;
        
        if (data.enabled && isStarted && isNotEnded) {
          setIsAnnouncementActive(true);
        } else {
          setIsAnnouncementActive(false);
        }
      }
    });

    const handleAnnouncementClosed = () => {
      setIsAnnouncementActive(false);
    };

    window.addEventListener('announcement-closed', handleAnnouncementClosed);

    return () => {
      unsubscribeOOTD();
      unsubscribeAnnouncement();
      window.removeEventListener('announcement-closed', handleAnnouncementClosed);
    };
  }, []);

  useEffect(() => {
    // If OOTD is enabled and NOT acknowledged yet
    if (ootd && !acknowledged) {
      // If there's NO announcement active, show OOTD
      if (!isAnnouncementActive) {
        // Slight delay for smoothness
        const timer = setTimeout(() => {
          setIsOpen(true);
        }, 500);
        return () => clearTimeout(timer);
      } else {
        // If announcement is active, wait (hide if it was somehow shown)
        setIsOpen(false);
      }
    }
  }, [ootd, isAnnouncementActive, acknowledged]);

  if (!ootd || !isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            setIsOpen(false);
            setAcknowledged(true);
          }}
          className="absolute inset-0 bg-zinc-900/60 backdrop-blur-md"
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative w-full max-w-4xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-zinc-100 flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="bg-primary p-8 text-white relative overflow-hidden shrink-0">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-white/20 backdrop-blur-xl rounded-2xl">
                  <Shirt className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-black italic uppercase tracking-wider">Outfit of the Day</h2>
                  <p className="text-white/70 text-xs font-bold uppercase tracking-widest">by Costume Committee</p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setIsOpen(false);
                  setAcknowledged(true);event
                }}
                className="p-2 bg-black/10 hover:bg-black/20 text-white rounded-full transition-all group"
              >
                <X className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-8 lg:p-12 overflow-y-auto custom-scrollbar">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
              {/* Boys */}
              <div className="space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-zinc-100">
                  <div className="p-2 bg-blue-50 rounded-xl">
                    <Users className="w-5 h-5 text-blue-600" />
                  </div>
                  <h3 className="text-xl font-bold text-zinc-900 italic">For Boys</h3>
                </div>
                <div className="aspect-[4/5] bg-zinc-50 rounded-3xl border border-zinc-100 overflow-hidden shadow-sm relative group">
                  {ootd.boysImage ? (
                    <img 
                      src={ootd.boysImage} 
                      alt="Boys Outfit" 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-zinc-300">
                      <Shirt className="w-16 h-16 mb-4" />
                      <p className="text-xs font-black uppercase tracking-widest">No Image</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Girls */}
              <div className="space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-zinc-100">
                  <div className="p-2 bg-rose-50 rounded-xl">
                    <Users className="w-5 h-5 text-rose-600" />
                  </div>
                  <h3 className="text-xl font-bold text-zinc-900 italic">For Girls</h3>
                </div>
                <div className="aspect-[4/5] bg-zinc-50 rounded-3xl border border-zinc-100 overflow-hidden shadow-sm relative group">
                  {ootd.girlsImage ? (
                    <img 
                      src={ootd.girlsImage} 
                      alt="Girls Outfit" 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-zinc-300">
                      <Shirt className="w-16 h-16 mb-4" />
                      <p className="text-xs font-black uppercase tracking-widest">No Image</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {ootd.description && (
              <div className="mt-12 p-8 bg-zinc-50 rounded-[2rem] border border-zinc-100 flex gap-6 items-start">
                <div className="p-3 bg-white rounded-2xl shadow-sm shrink-0">
                  <Info className="w-6 h-6 text-primary" />
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-black text-zinc-400 uppercase tracking-widest">Additional Notes</p>
                  <p className="text-zinc-700 font-medium leading-relaxed whitespace-pre-wrap">{ootd.description}</p>
                </div>
              </div>
            )}
          </div>

          {/* Footer Acknowledge */}
          <div className="p-8 bg-zinc-50/50 border-t border-zinc-100 shrink-0">
            <button
              onClick={() => {
                setIsOpen(false);
                setAcknowledged(true);
              }}
              className="w-full py-5 bg-primary text-white font-black rounded-2xl shadow-xl shadow-primary/20 hover:scale-[1.01] active:scale-[0.99] transition-all"
            >
              GOT IT! PREPARED.
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
