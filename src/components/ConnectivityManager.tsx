import { useState, useEffect } from 'react';
import { Wifi, WifiOff, RefreshCcw } from 'lucide-react';
import { syncOfflineNotifications } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

export default function ConnectivityManager() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      handleSync();
      toast.success('Connection restored! Syncing pending data...');
    };
    
    const handleOffline = () => {
      setIsOnline(false);
      toast.warning('Working offline. Notifications will be saved locally.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check
    if (navigator.onLine) {
      handleSync();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      await syncOfflineNotifications();
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-0 left-0 right-0 z-[110] flex items-center justify-center p-2"
        >
          <div className="bg-amber-500 text-white px-4 py-1.5 rounded-full text-xs font-black shadow-lg flex items-center gap-2 shadow-amber-500/20 backdrop-blur-md">
            {isSyncing ? <RefreshCcw className="w-3.5 h-3.5 animate-spin" /> : <WifiOff className="w-3.5 h-3.5" />}
            WORKING OFFLINE
          </div>
        </motion.div>
      )}
      
      {isOnline && isSyncing && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-0 left-0 right-0 z-[110] flex items-center justify-center p-2"
        >
          <div className="bg-blue-600 text-white px-4 py-1.5 rounded-full text-xs font-black shadow-lg flex items-center gap-2 shadow-blue-600/20 backdrop-blur-md">
            <RefreshCcw className="w-3.5 h-3.5 animate-spin" />
            SYNCING PENDING DATA...
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
