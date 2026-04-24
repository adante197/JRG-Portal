import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Users, Mail, Music, Award, Shield, Search, Filter, Loader2, ArrowLeft } from 'lucide-react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Member } from '../types';
import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

export default function Members() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [voiceFilter, setVoiceFilter] = useState('All');

  useEffect(() => {
    const q = query(collection(db, 'members'), orderBy('fullName', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const allData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Member[];
      
      // Deduplicate by email just in case
      const uniqueData: Member[] = [];
      const seenEmails = new Set();
      
      allData.forEach(member => {
        const email = member.email?.toLowerCase().trim();
        if (email && !seenEmails.has(email)) {
          seenEmails.add(email);
          uniqueData.push(member);
        } else if (!email) {
          uniqueData.push(member);
        }
      });

      setMembers(uniqueData);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const filteredMembers = members.filter(m => {
    const searchTerm = search.toLowerCase();
    const matchesSearch = 
      m.fullName.toLowerCase().includes(searchTerm) || 
      m.email.toLowerCase().includes(searchTerm);
    const matchesFilter = voiceFilter === 'All' || m.voiceGroup === voiceFilter;
    return matchesSearch && matchesFilter;
  });

  const voiceGroups = ['All', 'Soprano', 'Alto', 'Tenor', 'Bass'];

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-zinc-500 font-medium animate-pulse">Loading chorale members...</p>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-24">
      {/* Header section with back button */}
      <header className="space-y-8">
        <Link 
          to="/" 
          className="inline-flex items-center gap-2 text-zinc-500 hover:text-primary transition-colors font-medium group"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          Back to Portal
        </Link>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 text-primary"
            >
              <Users className="w-8 h-8" />
            </motion.div>
            <div className="space-y-1">
              <motion.h1 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-4xl font-black text-zinc-900 tracking-tight sm:text-5xl"
              >
                Chorale Members
              </motion.h1>
              <motion.p 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-lg text-zinc-500 font-medium"
              >
                {members.length} dedicated voices, one unified spirit.
              </motion.p>
            </div>
          </div>
          
          {/* Stats Summary */}
          <div className="flex gap-4 p-4 bg-zinc-50 rounded-3xl border border-zinc-100">
             {['Soprano', 'Alto', 'Tenor', 'Bass'].map(group => (
               <div key={group} className="text-center px-4 border-r last:border-0 border-zinc-200">
                 <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-tighter">{group}</p>
                 <p className="text-lg font-black text-zinc-900">{members.filter(m => m.voiceGroup === group).length}</p>
               </div>
             ))}
          </div>
        </div>
      </header>

      {/* Controls */}
      <section className="sticky top-20 z-30 py-4 bg-white/80 backdrop-blur-md border-b border-zinc-100 -mx-4 px-4 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
          <input 
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-zinc-50 border-none rounded-2xl focus:ring-2 focus:ring-primary/20 transition-all font-medium text-zinc-900"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 scrollbar-hide">
          <div className="flex items-center gap-2 min-w-max">
            <Filter className="w-4 h-4 text-zinc-400 ml-2" />
            {voiceGroups.map(group => (
              <button
                key={group}
                onClick={() => setVoiceFilter(group)}
                className={cn(
                  "px-4 py-2 rounded-xl text-sm font-bold transition-all whitespace-nowrap",
                  voiceFilter === group 
                    ? "bg-primary text-white shadow-lg shadow-primary/20 scale-105" 
                    : "bg-zinc-50 text-zinc-500 hover:bg-zinc-100"
                )}
              >
                {group}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Members Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMembers.map((member, idx) => (
          <motion.div
            key={member.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.03 }}
            className="group relative bg-white border border-zinc-100 rounded-[2.5rem] p-7 shadow-sm hover:shadow-xl hover:border-primary/20 transition-all duration-300"
          >
            <div className="flex items-start justify-between mb-8 gap-4">
              <div className="flex items-start gap-4 min-w-0">
                <div className={cn(
                  "w-14 h-14 rounded-2xl flex-shrink-0 flex items-center justify-center text-2xl font-black text-white shadow-lg",
                  member.voiceGroup === 'Soprano' ? "bg-rose-500 shadow-rose-100" :
                  member.voiceGroup === 'Alto' ? "bg-amber-500 shadow-amber-100" :
                  member.voiceGroup === 'Tenor' ? "bg-emerald-500 shadow-emerald-100" :
                  "bg-blue-500 shadow-blue-100"
                )}>
                  {member.fullName.charAt(0)}
                </div>
                <div className="min-w-0 pt-1">
                  <h3 className="text-lg font-bold text-zinc-900 leading-tight group-hover:text-primary transition-colors break-words">
                    {member.fullName}
                  </h3>
                  <div className="flex items-center gap-1.5 text-zinc-400 group-hover:text-zinc-500 transition-colors mt-1">
                    <Mail className="w-3 h-3" />
                    <span className="text-[10px] font-medium truncate max-w-[120px] sm:max-w-none">{member.email}</span>
                  </div>
                </div>
              </div>
              
              <div className="flex-shrink-0">
                <div className={cn(
                  "px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow-sm border",
                  member.role === 'Trainee' ? "bg-accent/5 text-accent border-accent/20" : "bg-primary/5 text-primary border-primary/20"
                )}>
                  {member.role === 'Trainee' ? <Award className="w-3 h-3" /> : <Shield className="w-3 h-3" />}
                  {member.role}
                </div>
              </div>
            </div>

            <div className="space-y-5">
              <div className="flex items-center justify-between p-5 bg-zinc-50/50 rounded-2xl border border-zinc-100/50">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-white rounded-xl shadow-sm">
                    <Music className="w-4 h-4 text-zinc-400" />
                  </div>
                  <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-tight">Leave Credits</span>
                </div>
                <span className={cn(
                  "text-3xl font-black tabular-nums",
                  member.leaveCredits > 0 ? "text-primary" : "text-zinc-300"
                )}>
                  {member.leaveCredits}
                </span>
              </div>
              
              <div className="space-y-3">
                <div className={cn(
                  "h-2 w-full rounded-full bg-zinc-100 overflow-hidden"
                )}>
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min((member.leaveCredits / 12) * 100, 100)}%` }}
                    className={cn(
                      "h-full rounded-full transition-all duration-1000",
                      member.leaveCredits >= 12 ? "bg-emerald-500" :
                      member.leaveCredits > 3 ? "bg-primary" : 
                      member.leaveCredits > 0 ? "bg-amber-400" : "bg-zinc-200"
                    )}
                  />
                </div>
                <div className="flex justify-end">
                  <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">
                    Goal: 12 Credits
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        ))}

        {filteredMembers.length === 0 && (
          <div className="col-span-full py-24 flex flex-col items-center justify-center text-center space-y-4 bg-zinc-50 rounded-[3rem] border border-dashed border-zinc-200">
            <div className="p-4 bg-white rounded-2xl shadow-sm">
              <Search className="w-8 h-8 text-zinc-300" />
            </div>
            <div className="space-y-1">
              <p className="text-xl font-bold text-zinc-900">No members found</p>
              <p className="text-zinc-500 font-medium">Try adjusting your search or filter settings.</p>
            </div>
            <button 
              onClick={() => { setSearch(''); setVoiceFilter('All'); }}
              className="text-primary font-bold hover:underline"
            >
              Clear all filters
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
