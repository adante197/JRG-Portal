import { Mail, Phone, Copy, Check, Lock, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { useState } from 'react';

interface Officer {
  id: string;
  fullName: string;
  role: string;
  email?: string;
  phone?: string;
  photoUrl: string;
}

const OFFICERS: Officer[] = [
  {
    id: '1',
    fullName: 'Nena B. Gullas',
    role: 'Founding Chairperson',
    photoUrl: '/MaamNena.png'
  },
  {
    id: '2',
    fullName: 'Rodolfo Denolan',
    role: 'Conductor',
    phone: '09357251918',
    photoUrl: '/Rodolfo.png'
  },
  {
    id: '3',
    fullName: 'Reymart Alimoren',
    role: 'Chief Operating Officer (COO)/Assistant Conductor',
    phone: '09694108374',
    photoUrl: '/Reymart.png'
  },
  {
    id: '4',
    fullName: 'Scott Marl Decon',
    role: 'Executive Secretary / Documentation Head',
    phone: '09944565304',
    photoUrl: '/Scott.png'
  },
  {
    id: '5',
    fullName: 'Viñe April Rose Cabural',
    role: 'Soprano Section Leader / Costume Head',
    phone: '09493565106',
    photoUrl: '/Vine.png'
  },
  {
    id: '6',
    fullName: 'Lourdes Nacua',
    role: 'Alto Section Leader',
    phone: '09999566503',
    photoUrl: '/Lourdes.png'
  },
  {
    id: '7',
    fullName: 'Wilson Rallos Jr',
    role: 'Tenor Section Leader',
    phone: '09685328475',
    photoUrl: '/Wilson.png'
  },
  {
    id: '8',
    fullName: 'Rondoe Abonales',
    role: 'Bass Section Leader',
    phone: '09451576779',
    photoUrl: '/Rondoe.png'
  },
  {
    id: '9',
    fullName: 'Jhon Alrey Malto',
    role: 'Membership Head',
    phone: '09953620618',
    photoUrl: '/Jhon.png'
  },
  {
    id: '10',
    fullName: 'Takashi Adante',
    role: 'Logistics Head',
    phone: '09192085385',
    photoUrl: '/Takashi.png'
  },
  {
    id: '11',
    fullName: 'Jay Ford Diabelos',
    role: 'Finance Head',
    phone: '09812451750',
    photoUrl: '/Jayford.png'
  },
  {
    id: '12',
    fullName: 'Gilbert Gutual',
    role: 'External Head / Librarian',
    phone: '09241098210',
    photoUrl: '/Guti.png'
  }
];

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Number copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error('Unable to copy');
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="ml-2 p-1 hover:bg-zinc-100 rounded-md transition-colors group/copy relative"
      title="Copy to clipboard"
    >
      <AnimatePresence mode="wait" initial={false}>
        {copied ? (
          <motion.div
            key="check"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
          >
            <Check className="w-3 h-3 text-green-500" />
          </motion.div>
        ) : (
          <motion.div
            key="copy"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
          >
            <Copy className="w-3 h-3 text-zinc-400 group-hover/copy:text-primary transition-colors" />
          </motion.div>
        )}
      </AnimatePresence>
    </button>
  );
}

export default function OfficerDirectory() {
  const [isRevealed, setIsRevealed] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [code, setCode] = useState('');
  const REQUIRED_CODE = '1999';

  const handleRevealClick = () => {
    if (isRevealed) {
      setIsRevealed(false);
    } else {
      setShowModal(true);
    }
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (code === REQUIRED_CODE) {
      setIsRevealed(true);
      setShowModal(false);
      setCode('');
      toast.success('Directory contact details revealed');
    } else {
      toast.error('Incorrect access code');
      setCode('');
    }
  };

  const maskPhone = (phone: string) => {
    if (!phone) return '';
    return phone.slice(0, 4) + ' •••• ' + phone.slice(-4);
  };

  return (
    <div className="space-y-8">
      {/* Search/Access Control Bar */}
      <div className="flex justify-end">
        <button
          onClick={handleRevealClick}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${
            isRevealed 
              ? 'bg-zinc-100 border-zinc-200 text-zinc-600 hover:bg-zinc-200' 
              : 'bg-primary/10 border-primary/20 text-primary hover:bg-primary/20 shadow-sm'
          }`}
        >
          {isRevealed ? (
            <>
              <EyeOff className="w-4 h-4" />
              <span className="text-sm font-bold">HIDE CONTACTS</span>
            </>
          ) : (
            <>
              <Lock className="w-4 h-4" />
              <span className="text-sm font-bold tracking-tight">REVEAL PHONE NUMBERS</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {OFFICERS.map((officer, index) => (
          <motion.div
            key={officer.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white/80 backdrop-blur-sm border border-zinc-100 rounded-3xl p-6 flex items-center gap-6 shadow-sm hover:shadow-xl hover:shadow-zinc-200/50 transition-all duration-500 group"
          >
            {/* Left Side: Profile Photo */}
            <div className="flex-shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[2rem] overflow-hidden border-2 border-zinc-100 group-hover:border-primary/20 transition-colors ring-8 ring-zinc-50 shadow-inner relative">
                <img
                  src={officer.photoUrl}
                  alt={officer.fullName}
                  className="w-full h-full object-cover grayscale-[0.2] group-hover:grayscale-0 transition-all duration-500"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>

            {/* Right Side: Information */}
            <div className="flex-grow min-w-0">
              <h3 className="text-xl font-black text-zinc-900 truncate tracking-tight mb-0.5">
                {officer.fullName}
              </h3>
              <p className="text-xs font-bold text-primary uppercase tracking-widest mb-4">
                {officer.role}
              </p>
              
              <div className="flex flex-col gap-2.5">
                {officer.email && (
                  <div className="flex items-center gap-2.5 text-zinc-500 group/item">
                    <div className="p-1.5 bg-zinc-100 rounded-lg group-hover/item:bg-primary/10 transition-colors">
                      <Mail className="w-3 h-3 text-zinc-400 group-hover/item:text-primary" />
                    </div>
                    <span className="text-xs font-medium truncate">{officer.email}</span>
                  </div>
                )}
                {officer.phone && (
                  <div className="flex items-center gap-2.5 text-zinc-500 group/item">
                    <div className="p-1.5 bg-zinc-100 rounded-lg group-hover/item:bg-primary/10 transition-colors">
                      <Phone className="w-3 h-3 text-zinc-400 group-hover/item:text-primary" />
                    </div>
                    <div className="flex items-center">
                      <span className={`text-xs font-bold font-mono ${!isRevealed ? 'text-zinc-300' : 'text-zinc-600'}`}>
                        {isRevealed ? officer.phone : maskPhone(officer.phone)}
                      </span>
                      {isRevealed && <CopyButton text={officer.phone} />}
                      {!isRevealed && (
                        <button 
                          onClick={() => setShowModal(true)}
                          className="ml-2 text-[10px] font-black text-primary uppercase tracking-tighter hover:underline"
                        >
                          View
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Code Input Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)}
              className="absolute inset-0 bg-zinc-900/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-[2.5rem] shadow-2xl p-8 space-y-6 text-center overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-primary" />
              
              <div className="inline-flex p-4 bg-zinc-100 rounded-2xl">
                <Lock className="w-8 h-8 text-zinc-900" />
              </div>

              <div className="space-y-2">
                <h3 className="text-2xl font-black text-zinc-900 tracking-tight">Access Secure Info</h3>
                <p className="text-zinc-500 text-sm font-medium">
                  Please enter the 4-digit access code provided to members to view contact numbers.
                </p>
              </div>

              <form onSubmit={handleVerify} className="space-y-4">
                <input
                  autoFocus
                  type="password"
                  maxLength={4}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="••••"
                  className="w-full text-center text-4xl font-black tracking-[1em] py-4 bg-zinc-50 border-2 border-zinc-100 rounded-2xl focus:border-primary focus:ring-0 transition-all outline-none"
                />
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setCode('');
                    }}
                    className="py-3 px-4 bg-zinc-100 text-zinc-600 font-bold rounded-xl hover:bg-zinc-200 transition-colors"
                  >
                    CANCEL
                  </button>
                  <button
                    type="submit"
                    className="py-3 px-4 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-colors shadow-lg shadow-zinc-900/10"
                  >
                    VERIFY
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
