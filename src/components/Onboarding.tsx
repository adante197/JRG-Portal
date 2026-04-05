import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, CheckCircle2, ClipboardCheck, MessageSquare, Package, LayoutDashboard } from 'lucide-react';
import { toast } from 'sonner';

export default function Onboarding() {
  const [step, setStep] = useState<'guide' | 'complete'>('guide');
  const [guideStep, setGuideStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const onboardingDone = localStorage.getItem('jrgvc_onboarding_done');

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
      title: "Admin Dashboard",
      description: "Authorized personnel can manage all submissions, export reports, and track choir statistics.",
      icon: <LayoutDashboard className="w-12 h-12 text-primary" />
    }
  ];

  const nextGuideStep = () => {
    if (guideStep < guideSteps.length - 1) {
      setGuideStep(prev => prev + 1);
    } else {
      localStorage.setItem('jrgvc_onboarding_done', 'true');
      setStep('complete');
      setTimeout(() => setIsVisible(false), 1500);
    }
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-900/60 backdrop-blur-md">
      <AnimatePresence mode="wait">
        {step === 'guide' ? (
          <motion.div
            key="guide"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-2xl max-w-lg w-full space-y-8 relative overflow-hidden"
          >
            <div className="flex justify-between items-center relative z-10">
              <div className="flex gap-1">
                {guideSteps.map((_, i) => (
                  <div 
                    key={i} 
                    className={`h-1.5 rounded-full transition-all duration-300 ${i === guideStep ? 'w-8 bg-primary' : 'w-2 bg-zinc-100'}`} 
                  />
                ))}
              </div>
              <button 
                onClick={() => {
                  localStorage.setItem('jrgvc_onboarding_done', 'true');
                  setIsVisible(false);
                }}
                className="text-zinc-400 hover:text-zinc-600 transition-colors"
              >
                Skip
              </button>
            </div>

            <div className="flex flex-col items-center text-center space-y-6 relative z-10 py-4">
              <motion.div
                key={guideStep}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-6 bg-primary/5 rounded-[2rem]"
              >
                {guideSteps[guideStep].icon}
              </motion.div>
              
              <div className="space-y-3">
                <h2 className="text-3xl font-bold text-zinc-900 tracking-tight">
                  {guideSteps[guideStep].title}
                </h2>
                <p className="text-zinc-500 font-medium leading-relaxed max-w-sm mx-auto">
                  {guideSteps[guideStep].description}
                </p>
              </div>
            </div>

            <button
              onClick={nextGuideStep}
              className="w-full py-4 bg-primary text-white font-bold rounded-2xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 group relative z-10"
            >
              {guideStep === guideSteps.length - 1 ? 'Get Started' : 'Next Step'}
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="complete"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-[2.5rem] p-12 shadow-2xl max-w-sm w-full flex flex-col items-center text-center space-y-6"
          >
            <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-green-500" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-zinc-900">You're all set!</h2>
              <p className="text-zinc-500 font-medium">Redirecting to the portal...</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
