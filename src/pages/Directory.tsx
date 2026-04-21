import { Users, Info } from 'lucide-react';
import OfficerDirectory from '../components/OfficerDirectory';
import { motion } from 'motion/react';

export default function Directory() {
  return (
    <div className="space-y-12 pb-12">
      <header className="text-center space-y-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 text-primary mb-4"
        >
          <Users className="w-8 h-8" />
        </motion.div>
        <motion.h1 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl font-black text-zinc-900 tracking-tight sm:text-5xl"
        >
          Officer Directory
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="max-w-2xl mx-auto text-lg text-zinc-600"
        >
          Meet the leadership team dedicated to serving our chorale community.
        </motion.p>
      </header>

      <section className="max-w-5xl mx-auto">
        <OfficerDirectory />
      </section>

      <footer className="max-w-3xl mx-auto pt-16">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-primary/5 border border-primary/10 rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left justify-center shadow-sm"
        >
          <div className="p-3 bg-primary/10 rounded-xl text-primary flex-shrink-0">
            <Info className="w-6 h-6" />
          </div>
          <p className="text-base font-bold text-zinc-800 leading-tight">
            For any concerns, you may reach out to the respective officers via their contact details above.
          </p>
        </motion.div>
      </footer>
    </div>
  );
}
