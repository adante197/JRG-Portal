import { Mail, Phone, Copy, Check } from 'lucide-react';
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
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {OFFICERS.map((officer, index) => (
        <motion.div
          key={officer.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="bg-white/80 backdrop-blur-sm border border-zinc-100 rounded-2xl p-4 flex items-center gap-6 shadow-sm hover:shadow-md transition-all duration-300"
        >
          {/* Left Side: Profile Photo */}
          <div className="flex-shrink-0">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 border-primary/10 ring-4 ring-primary/5">
              <img
                src={officer.photoUrl}
                alt={officer.fullName}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

          {/* Right Side: Information */}
          <div className="flex-grow min-w-0">
            <h3 className="text-lg font-bold text-zinc-900 truncate">
              {officer.fullName}
            </h3>
            <p className="text-sm font-medium text-primary mb-2">
              {officer.role}
            </p>
            
            <div className="flex flex-col gap-1.5">
              {officer.email && (
                <div className="flex items-center gap-2 text-zinc-500">
                  <Mail className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="text-xs truncate">{officer.email}</span>
                </div>
              )}
              {officer.phone && (
                <div className="flex items-center gap-2 text-zinc-500">
                  <Phone className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="text-xs truncate">{officer.phone}</span>
                  <CopyButton text={officer.phone} />
                </div>
              )}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
