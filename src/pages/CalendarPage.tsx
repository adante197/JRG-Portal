import { Calendar as CalendarIcon, Info } from 'lucide-react';
import { motion } from 'motion/react';

export default function CalendarPage() {
  // Use a placeholder public Google Calendar ID or let the user know where to put theirs
  // This is a common public calendar for PH Holidays as a placeholder
  const calendarId = "ashadante186@gmail.com";
  const calendarUrl = "https://calendar.google.com/calendar/embed?height=600&wkst=1&ctz=Asia%2FManila&showPrint=0&src=YXNoYWRhbnRlMTg2QGdtYWlsLmNvbQ&src=ZW4ucGhpbGlwcGluZXMjaG9saWRheUBncm91cC52LmNhbGVuZGFyLmdvb2dsZS5jb20&src=anJndmMudGVjaEBnbWFpbC5jb20&color=%23039be5&color=%230b8043&color=%23009688";

  return (
    <div className="space-y-12 pb-12">
      <header className="text-center space-y-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 text-primary mb-4"
        >
          <CalendarIcon className="w-8 h-8" />
        </motion.div>
        <motion.h1 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl font-black text-zinc-900 tracking-tight sm:text-5xl"
        >
          Event Calendar
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="max-w-2xl mx-auto text-lg text-zinc-600"
        >
          Stay updated with rehearsal schedules, choir performances, and organization events.
        </motion.p>
      </header>

      <section className="max-w-5xl mx-auto px-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white border border-zinc-100 rounded-[2.5rem] p-4 sm:p-8 shadow-xl shadow-zinc-200/50 overflow-hidden aspect-[4/3] sm:aspect-video relative"
        >
          <iframe 
            src={calendarUrl}
            style={{ border: 0 }} 
            width="100%" 
            height="100%" 
            frameBorder="0" 
            scrolling="no"
            className="rounded-2xl"
            title="Google Calendar"
          ></iframe>
          
          <div className="absolute top-4 right-4 sm:top-8 sm:right-8">
            <div className="bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-full border border-zinc-100 shadow-sm flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Live Sync</span>
            </div>
          </div>
        </motion.div>
      </section>

      <footer className="max-w-3xl mx-auto pt-8">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-primary/5 border border-primary/10 rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left justify-center shadow-sm"
        >
          <div className="p-3 bg-primary/10 rounded-xl text-primary flex-shrink-0">
            <Info className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-zinc-800 leading-tight">
              Looking for a specific event details?
            </p>
            <p className="text-xs text-zinc-500">
              Changes in schedule are usually reflected here in real-time. Contact the Membership Head if you have questions.
            </p>
          </div>
        </motion.div>
      </footer>
    </div>
  );
}
