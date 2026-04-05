import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { MessageSquare, User as UserIcon, Send, ArrowLeft, Info, AlertCircle, Heart, Smile, Meh, Frown, AlertTriangle, Lightbulb } from 'lucide-react';
import { Link } from 'react-router-dom';
import { submitSpeakUp } from '../lib/firebase';
import { cn } from '../lib/utils';

const formSchema = z.object({
  name: z.string().optional(),
  voicePart: z.string().optional(),
  submissionType: z.enum(['Feedback', 'Suggestion', 'Concern', 'Complaint']),
  message: z.string().min(1, 'Please tell us what’s on your mind'),
  urgency: z.enum(['Not urgent', 'Needs attention soon', 'Urgent']).optional(),
  wantsResponse: z.enum(['Yes, please contact me', 'No, just sharing']).optional(),
  contactDetails: z.string().optional(),
  feeling: z.enum(['Good', 'Neutral', 'Concerned', 'Frustrated']).optional(),
}).refine((data) => {
  if (data.wantsResponse === 'Yes, please contact me' && (!data.contactDetails || data.contactDetails.trim() === '')) {
    return false;
  }
  return true;
}, {
  message: "Please provide contact details so we can reach you",
  path: ["contactDetails"],
});

type FormData = z.infer<typeof formSchema>;

export default function SpeakUp() {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      submissionType: 'Feedback',
      urgency: 'Not urgent',
      wantsResponse: 'No, just sharing',
      feeling: 'Good',
    },
  });

  const wantsResponse = watch('wantsResponse');

  const onSubmit = async (data: FormData) => {
    try {
      await submitSpeakUp(data);
      
      toast.success('Thank you for sharing. Your voice matters and helps JRGVC grow.');
      reset();
    } catch (error: any) {
      console.error('Submission error:', error);
      toast.error('Failed to submit. Please check your connection.');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <Link 
        to="/" 
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-500 hover:text-primary transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Home
      </Link>

      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-primary rounded-2xl">
            <MessageSquare className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-zinc-900">JRGVC Speak-Up Space</h1>
        </div>
        <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-6 space-y-3">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-primary mt-0.5" />
            <p className="text-zinc-600 text-sm leading-relaxed">
              This is a safe space for all JRGVC members to share feedback, suggestions, concerns, or complaints anytime. 
              You may choose to stay anonymous. All responses will be treated with confidentiality. Your voice helps us grow.
            </p>
          </div>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/80 backdrop-blur-sm border border-zinc-100 rounded-3xl p-8 shadow-sm"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-700 flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-primary" />
                Name (Optional)
              </label>
              <input
                {...register('name')}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all text-zinc-900 placeholder-zinc-400"
                placeholder="Your name or leave blank"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-zinc-700 flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-primary" />
                Voice Part / Section (Optional)
              </label>
              <input
                {...register('voicePart')}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all text-zinc-900 placeholder-zinc-400"
                placeholder="e.g. Soprano, Tenor"
              />
            </div>
          </div>

          <div className="space-y-4">
            <label className="text-sm font-semibold text-zinc-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-primary" />
              What would you like to share? (Required)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { id: 'Feedback', icon: MessageSquare, color: 'peer-checked:bg-primary peer-checked:border-primary' },
                { id: 'Suggestion', icon: Lightbulb, color: 'peer-checked:bg-accent peer-checked:border-accent peer-checked:text-black' },
                { id: 'Concern', icon: AlertCircle, color: 'peer-checked:bg-primary peer-checked:border-primary' },
                { id: 'Complaint', icon: Frown, color: 'peer-checked:bg-accent peer-checked:border-accent peer-checked:text-black' }
              ].map((type) => (
                <label key={type.id} className="relative group cursor-pointer">
                  <input
                    type="radio"
                    {...register('submissionType')}
                    value={type.id}
                    className="peer sr-only"
                  />
                  <div className={cn(
                    "flex flex-col items-center justify-center gap-2 px-3 py-4 text-center border border-zinc-200 rounded-2xl transition-all duration-200",
                    "hover:border-primary/50 hover:bg-zinc-50",
                    "peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-primary/20 peer-checked:scale-[0.98]",
                    type.color
                  )}>
                    <type.icon className="w-5 h-5" />
                    <span className="text-xs font-bold uppercase tracking-wider">{type.id}</span>
                  </div>
                </label>
              ))}
            </div>
            {errors.submissionType && <p className="text-xs font-medium text-red-500">{errors.submissionType.message}</p>}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-zinc-700 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-primary" />
              Tell us what’s on your mind (Required)
            </label>
            <p className="text-xs text-zinc-500">Please be as honest and specific as you’re comfortable with.</p>
            <textarea
              {...register('message')}
              rows={6}
              className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all resize-none text-zinc-900 placeholder-zinc-400"
              placeholder="Share your thoughts here..."
            />
            {errors.message && <p className="text-xs font-medium text-red-500">{errors.message.message}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <label className="text-sm font-semibold text-zinc-700">How urgent is this?</label>
              <div className="flex flex-col gap-2">
                {['Not urgent', 'Needs attention soon', 'Urgent'].map((level) => (
                  <label key={level} className="flex items-center gap-3 cursor-pointer group">
                    <input
                      type="radio"
                      {...register('urgency')}
                      value={level}
                      className="w-4 h-4 text-primary border-zinc-300 focus:ring-primary"
                    />
                    <span className="text-sm text-zinc-600 group-hover:text-primary transition-colors">{level}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <label className="text-sm font-semibold text-zinc-700">Would you like a response?</label>
              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-3 cursor-pointer group">
                  <input
                    type="radio"
                    {...register('wantsResponse')}
                    value="Yes, please contact me"
                    className="w-4 h-4 text-primary border-zinc-300 focus:ring-primary"
                  />
                  <span className="text-sm text-zinc-600 group-hover:text-primary transition-colors">Yes, please contact me</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer group">
                  <input
                    type="radio"
                    {...register('wantsResponse')}
                    value="No, just sharing"
                    className="w-4 h-4 text-primary border-zinc-300 focus:ring-primary"
                  />
                  <span className="text-sm text-zinc-600 group-hover:text-primary transition-colors">No, just sharing</span>
                </label>
              </div>
            </div>
          </div>

          {wantsResponse === 'Yes, please contact me' && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="space-y-2"
            >
              <label className="text-sm font-semibold text-zinc-700">How can we reach you?</label>
              <p className="text-xs text-zinc-500">You may leave your email, Messenger, or any preferred contact.</p>
              <input
                {...register('contactDetails')}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all text-zinc-900 placeholder-zinc-400"
                placeholder="e.g. email@example.com or @username"
              />
              {errors.contactDetails && <p className="text-xs font-medium text-red-500">{errors.contactDetails.message}</p>}
            </motion.div>
          )}

          <div className="space-y-4">
            <label className="text-sm font-semibold text-zinc-700 flex items-center gap-2">
              <Heart className="w-4 h-4 text-primary" />
              How are you feeling about JRGVC lately?
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { id: 'Good', icon: Smile, color: 'peer-checked:bg-primary peer-checked:border-primary' },
                { id: 'Neutral', icon: Meh, color: 'peer-checked:bg-zinc-500 peer-checked:border-zinc-500' },
                { id: 'Concerned', icon: AlertTriangle, color: 'peer-checked:bg-accent peer-checked:border-accent peer-checked:text-black' },
                { id: 'Frustrated', icon: Frown, color: 'peer-checked:bg-primary peer-checked:border-primary' }
              ].map((f) => (
                <label key={f.id} className="relative group cursor-pointer">
                  <input
                    type="radio"
                    {...register('feeling')}
                    value={f.id}
                    className="peer sr-only"
                  />
                  <div className={cn(
                    "flex flex-col items-center justify-center gap-2 px-3 py-4 text-center border border-zinc-200 rounded-2xl transition-all duration-200",
                    "hover:border-primary/50 hover:bg-zinc-50",
                    "peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-primary/20 peer-checked:scale-[0.98]",
                    f.color
                  )}>
                    <f.icon className="w-6 h-6" />
                    <span className="text-xs font-bold uppercase tracking-wider">{f.id}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 bg-primary text-white font-bold rounded-2xl hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 group shadow-lg shadow-primary/20"
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                Submit to Speak-Up Space
                <Send className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
