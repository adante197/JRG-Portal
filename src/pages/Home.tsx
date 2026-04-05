import { Link } from 'react-router-dom';
import { ClipboardCheck, LayoutDashboard, ArrowRight, MessageSquare, Package } from 'lucide-react';
import { motion } from 'motion/react';

export default function Home() {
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-5xl px-4">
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
