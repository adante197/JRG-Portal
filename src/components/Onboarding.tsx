import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, CheckCircle2, ClipboardCheck, MessageSquare, Package, LayoutDashboard, Users, X } from 'lucide-react';
import { toast } from 'sonner';

const CLICK_SOUND = 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3';
const SUCCESS_SOUND = 'https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3';

export default function Onboarding() {
  const [step, setStep] = useState<'guide' | 'complete'>('guide');
  const [guideStep, setGuideStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const onboardingDone = localStorage.getItem('jrgvc_onboarding_v2_done');

    if (!onboardingDone) {
      setIsVisible(true);
      setStep('guide');
    }

    const handleOpenOnboarding = () => {
      setIsVisible(true);
      setStep('guide');
      setGuideStep(0);
    };

    window.addEventListener('open-onboarding', handleOpenOnboarding);
    return () => window.removeEventListener('open-onboarding', handleOpenOnboarding);
  }, []);

  const playSound = (url: string) => {
    const audio = new Audio(url);
    audio.volume = 0.4;
    audio.play().catch(() => {
      // Ignore audio play errors (e.g. user hasn't interacted yet)
    });
  };

  const guideSteps = [
    {
      title: "Welcome to JRGVC Member Portal",
      description: "This portal is designed to streamline our choir's administrative tasks and communication.",
      icon: <CheckCircle2 className="w-12 h-12 text-primary" />
    },
    {
      title: "Absence Notifications",
      description: "Need to miss a rehearsal or event? Submit your notification here for approval by the board.",
      icon: <ClipboardCheck className="w-12 h-12 text-primary" />
    },
    {
      title: "Speak-Up Space",
      description: "Your voice matters. Share feedback, suggestions, or concerns directly with the management.",
      icon: <MessageSquare className="w-12 h-12 text-primary" />
    },
    {
      title: "Logistics Hub",
      description: "Manage choir property and equipment. Report damages or track inventory items.",
      icon: <Package className="w-12 h-12 text-primary" />
    },
    {
      title: "Officer Directory",
      description: "Get to know the leadership team. Find contact information for section leaders and heads.",
      icon: <Users className="w-12 h-12 text-primary" />
    },
    {
      title: "Admin Dashboard",
      description: "Authorized personnel can manage all submissions, export reports, and track choir statistics.",
      icon: <LayoutDashboard className="w-12 h-12 text-primary" />
    }
  ];

  const nextGuideStep = () => {
    if (guideStep < guideSteps.length - 1) {
      playSound(CLICK_SOUND);
      setGuideStep(prev => prev + 1);
    } else {
      playSound(SUCCESS_SOUND);
      localStorage.setItem('jrgvc_onboarding_v2_done', 'true');
      setStep('complete');
      setTimeout(() => setIsVisible(false), 2000);
    }
  };

  const skipOnboarding = () => {
    playSound(CLICK_SOUND);
    localStorage.setItem('jrgvc_onboarding_v2_done', 'true');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  const progress = ((guideStep + 1) / guideSteps.length) * 100;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-900/70 backdrop-blur-lg">
      <AnimatePresence mode="wait">
        {step === 'guide' ? (
          <motion.div
            key="guide"
            initial={{ opacity: 0, scale: 0.9, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -40 }}
            className="bg-white rounded-[2.5rem] shadow-2xl max-w-lg w-full relative overflow-hidden flex flex-col"
          >
            {/* Progress Bar */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-zinc-100">
              <motion.div 
                className="h-full bg-primary"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ type: 'spring', stiffness: 50, damping: 15 }}
              />
            </div>

            <div className="p-8 md:p-12 space-y-8">
              <div className="flex justify-between items-center relative z-10">
                <div className="flex gap-1.5">
                  {guideSteps.map((_, i) => (
                    <div 
                      key={i} 
                      className={`h-1.5 rounded-full transition-all duration-500 ${i === guideStep ? 'w-8 bg-primary' : 'w-2 bg-zinc-100'}`} 
                    />
                  ))}
                </div>
                <button 
                  onClick={skipOnboarding}
                  className="flex items-center gap-1 text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-primary transition-colors group"
                >
                  Skip
                  <X className="w-3.5 h-3.5 group-hover:rotate-90 transition-transform" />
                </button>
              </div>

              <div className="relative min-h-[280px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={guideStep}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                    className="flex flex-col items-center text-center space-y-6 py-4"
                  >
                    <div className="p-8 bg-primary/5 rounded-[2.5rem] relative">
                      <motion.div
                        initial={{ scale: 0.5, rotate: -10 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', bounce: 0.5 }}
                      >
                        {guideSteps[guideStep].icon}
                      </motion.div>
                      <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-white rounded-full shadow-sm flex items-center justify-center text-[10px] font-black text-primary border border-zinc-100">
                        {guideStep + 1}
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <h2 className="text-3xl font-black text-zinc-900 tracking-tight leading-none">
                        {guideSteps[guideStep].title}
                      </h2>
                      <p className="text-zinc-500 font-medium leading-relaxed max-w-sm mx-auto text-lg">
                        {guideSteps[guideStep].description}
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <button
                onClick={nextGuideStep}
                className="w-full py-5 bg-primary text-white font-black rounded-2xl hover:bg-primary/90 transition-all shadow-xl shadow-primary/25 flex items-center justify-center gap-3 group relative z-10 text-lg"
              >
                {guideStep === guideSteps.length - 1 ? 'Get Started' : 'Continue'}
                <ArrowRight className="w-6 h-6 group-hover:translate-x-1.5 transition-transform" />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="complete"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[3rem] p-12 shadow-2xl max-w-sm w-full flex flex-col items-center text-center space-y-8 border-4 border-green-50"
          >
            <motion.div 
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', delay: 0.2 }}
              className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center shadow-lg shadow-green-200"
            >
              <CheckCircle2 className="w-12 h-12 text-white" />
            </motion.div>
            <div className="space-y-3">
              <h2 className="text-3xl font-black text-zinc-900">You're all set!</h2>
              <p className="text-zinc-500 font-bold text-lg">Welcome to the JRGVC family.</p>
            </div>
            <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-green-500"
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                transition={{ duration: 1.5 }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
