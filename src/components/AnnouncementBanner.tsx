import { useEffect, useState } from 'react';
import { onSnapshot, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Announcement } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { cn } from '../lib/utils';

export default function AnnouncementBanner() {
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'announcements', 'current'), (doc) => {
      if (doc.exists()) {
        const data = doc.data() as Announcement;
        
        // Check if announcement is enabled and within schedule
        const now = new Date();
        const start = data.startDate ? new Date(data.startDate) : null;
        const end = data.endDate ? new Date(data.endDate) : null;
        
        const isWithinSchedule = (!start || now >= start) && (!end || now <= end);
        
        if (data.enabled && isWithinSchedule) {
          setAnnouncement(data);
          
          // Check session storage for dismissal
          const dismissedMessage = sessionStorage.getItem('announcement_dismissed_message');
          if (dismissedMessage === data.message) {
            setIsDismissed(true);
          } else {
            setIsDismissed(false);
          }
        } else {
          setAnnouncement(null);
        }
      } else {
        setAnnouncement(null);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleDismiss = () => {
    if (announcement) {
      sessionStorage.setItem('announcement_dismissed_message', announcement.message);
      setIsDismissed(true);
    }
  };

  if (!announcement || isDismissed) return null;

  const priorityStyles = {
    info: {
      bg: 'bg-blue-600',
      icon: <Info className="w-4 h-4" />,
      text: 'text-white'
    },
    warning: {
      bg: 'bg-amber-500',
      icon: <AlertTriangle className="w-4 h-4" />,
      text: 'text-white'
    },
    critical: {
      bg: 'bg-red-600',
      icon: <AlertCircle className="w-4 h-4" />,
      text: 'text-white'
    }
  };

  const sizeStyles = {
    small: 'py-1.5 text-xs',
    medium: 'py-2.5 text-sm',
    large: 'py-4 text-base'
  };

  const style = priorityStyles[announcement.priority];
  const sizeClass = sizeStyles[announcement.size || 'medium'];

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className={`${style.bg} ${style.text} sticky top-[64px] z-[40] border-b border-white/10`}
        >
          <div className={cn(
            "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4",
            sizeClass
          )}>
            <div className="flex items-center gap-3 flex-1 min-w-0 overflow-hidden">
              <span className="flex-shrink-0 z-10 pr-2">{style.icon}</span>
              <div className="flex-1 overflow-hidden relative">
                <p className="font-bold whitespace-nowrap animate-marquee md:animate-none md:truncate">
                  {announcement.message}
                </p>
              </div>
            </div>
            <button
              onClick={handleDismiss}
              className="p-1 hover:bg-white/20 rounded-lg transition-colors flex-shrink-0"
              title="Dismiss for this session"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
