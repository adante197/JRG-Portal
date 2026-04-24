import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Calendar, Mail, User, FileText, Send, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { submitNotification } from '../lib/firebase';
import { Timestamp } from 'firebase/firestore';
import DatePicker from '../components/DatePicker';

const formSchema = z.object({
  fullName: z.string().min(1, 'Full name is required'),
  voiceSection: z.enum(['Soprano', 'Alto', 'Tenor', 'Bass'], {
    message: 'Voice/Section is required',
  }),
  dateOfAbsence: z.string().min(1, 'Date of absence is required'),
  eventToMiss: z.enum(['Mass Service', 'Rehearsal', 'Performance', 'Music Class', 'Other'], {
    message: 'Event/Activity is required',
  }),
  otherEvent: z.string().optional(),
  reasonForAbsence: z.enum([
    'Monthly Leave Credits',
    'Personal Emergency',
    'Health/Medical Reason',
    'Family Concern',
    'Work Conflict',
    'School Conflict'
  ], {
    message: 'Reason for absence is required',
  }),
  otherReason: z.string().optional(),
  email: z.string().min(1, 'Email address is required').email('Invalid email address'),
}).refine((data) => {
  if (data.eventToMiss === 'Other' && (!data.otherEvent || data.otherEvent.trim() === '')) {
    return false;
  }
  return true;
}, {
  message: "Please specify the event/activity",
  path: ["otherEvent"],
});

type FormData = z.infer<typeof formSchema>;

export default function Submit() {
  const [leaveCredits, setLeaveCredits] = useState<number | null>(null);
  const [isFetchingCredits, setIsFetchingCredits] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      eventToMiss: 'Mass Service',
      reasonForAbsence: 'Monthly Leave Credits',
    },
  });

  const email = watch('email');

  useEffect(() => {
    const fetchCredits = async () => {
      if (!email || !z.string().email().safeParse(email).success) {
        setLeaveCredits(null);
        return;
      }

      setIsFetchingCredits(true);
      try {
        const response = await fetch(`/api/members/me?email=${encodeURIComponent(email)}`);
        if (response.ok) {
          const data = await response.json();
          setLeaveCredits(data.leaveCredits);
        } else {
          setLeaveCredits(null);
        }
      } catch (error) {
        console.error('Error fetching credits:', error);
        setLeaveCredits(null);
      } finally {
        setIsFetchingCredits(false);
      }
    };

    const timer = setTimeout(fetchCredits, 500);
    return () => clearTimeout(timer);
  }, [email]);

  const selectedEvent = watch('eventToMiss');
  const selectedReason = watch('reasonForAbsence');

  const onSubmit = async (data: FormData) => {
    try {
      // Prepare data for submission
      const submissionData = {
        fullName: data.fullName,
        voiceSection: data.voiceSection,
        email: data.email,
        dateOfAbsence: data.dateOfAbsence,
        eventToMiss: data.eventToMiss === 'Other' ? data.otherEvent : data.eventToMiss,
        reasonForAbsence: data.reasonForAbsence,
        createdAt: new Date(),
        status: 'Pending'
      };

      const result = await submitNotification(submissionData);
      
      if (result?.queued) {
        toast.info('Offline: Notification saved locally and will sync when connection returns.');
      } else {
        toast.success('Notification submitted successfully!');
      }
      
      // Update local credits if it was a credit usage
      if (leaveCredits !== null && data.reasonForAbsence === 'Monthly Leave Credits') {
        setLeaveCredits(leaveCredits - 1);
      }
      
      reset();
    } catch (error: any) {
      console.error('Submission error:', error);
      let errorMessage = 'Failed to submit notification. Please check your connection.';
      try {
        const parsed = JSON.parse(error.message);
        errorMessage = parsed.error || errorMessage;
      } catch (e) {
        errorMessage = error.message || errorMessage;
      }
      toast.error(errorMessage);
    }
  };


  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <Link 
        to="/" 
        className="inline-flex items-center gap-2 text-sm font-bold text-zinc-500 hover:text-primary transition-colors uppercase tracking-wider"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Home
      </Link>

      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900">Absence Notification</h1>
        <div className="flex flex-col gap-1">
          <p className="text-zinc-500 font-medium">Fill in the details below to report an upcoming absence.</p>
          {email && z.string().email().safeParse(email).success && (
            <p className="text-primary font-bold text-sm">
              Leave Credits Remaining: {isFetchingCredits ? '...' : (leaveCredits !== null ? leaveCredits : 'Not found')}
            </p>
          )}
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/80 backdrop-blur-sm border border-zinc-100 rounded-3xl p-8 shadow-sm"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          {/* MEMBER INFORMATION Section */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-primary border-b border-zinc-100 pb-2">MEMBER INFORMATION</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-zinc-700 flex items-center gap-2 uppercase tracking-wider text-[10px]">
                  <User className="w-4 h-4 text-primary" />
                  Full Name (Required)
                </label>
                <input
                  {...register('fullName')}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all text-zinc-900 placeholder-zinc-400 font-medium"
                  placeholder="John Doe"
                />
                {errors.fullName && <p className="text-xs font-bold text-red-500">{errors.fullName.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-zinc-700 flex items-center gap-2 uppercase tracking-wider text-[10px]">
                  <User className="w-4 h-4 text-primary" />
                  Voice/Section (Required)
                </label>
                <select
                  {...register('voiceSection')}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all appearance-none text-zinc-900 font-medium"
                >
                  <option value="">Select Section</option>
                  <option value="Soprano">Soprano</option>
                  <option value="Alto">Alto</option>
                  <option value="Tenor">Tenor</option>
                  <option value="Bass">Bass</option>
                </select>
                {errors.voiceSection && <p className="text-xs font-bold text-red-500">{errors.voiceSection.message}</p>}
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-bold text-zinc-700 flex items-center gap-2 uppercase tracking-wider text-[10px]">
                <Mail className="w-4 h-4 text-primary" />
                Email Address (Required)
              </label>
              <input
                {...register('email')}
                type="email"
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all text-zinc-900 placeholder-zinc-400 font-medium"
                placeholder="john@example.com"
              />
              {errors.email && <p className="text-xs font-bold text-red-500">{errors.email.message}</p>}
            </div>
          </div>

          {/* ABSENCE DETAILS Section */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-primary border-b border-zinc-100 pb-2">ABSENCE DETAILS</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Controller
                control={control}
                name="dateOfAbsence"
                render={({ field }) => (
                  <DatePicker
                    label="Date of Absence (Required)"
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.dateOfAbsence?.message}
                  />
                )}
              />

              <div className="space-y-2">
                <label className="text-sm font-bold text-zinc-700 flex items-center gap-2 uppercase tracking-wider text-[10px]">
                  <FileText className="w-4 h-4 text-primary" />
                  Event/Activity to be Missed (Required)
                </label>
                <select
                  {...register('eventToMiss')}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all appearance-none text-zinc-900 font-medium"
                >
                  <option value="Mass Service">Mass Service</option>
                  <option value="Rehearsal">Rehearsal</option>
                  <option value="Performance">Performance</option>
                  <option value="Music Class">Music Class</option>
                  <option value="Other">Other</option>
                </select>
                {errors.eventToMiss && <p className="text-xs font-bold text-red-500">{errors.eventToMiss.message}</p>}
              </div>
            </div>

            {selectedEvent === 'Other' && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="space-y-2"
              >
                <label className="text-sm font-bold text-zinc-700 flex items-center gap-2 uppercase tracking-wider text-[10px]">
                  <FileText className="w-4 h-4 text-primary" />
                  Specify Event/Activity (Required)
                </label>
                <input
                  {...register('otherEvent')}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all text-zinc-900 placeholder-zinc-400 font-medium"
                  placeholder="Please specify..."
                />
                {errors.otherEvent && <p className="text-xs font-bold text-red-500">{errors.otherEvent.message}</p>}
              </motion.div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-bold text-zinc-700 flex items-center gap-2 uppercase tracking-wider text-[10px]">
                <FileText className="w-4 h-4 text-primary" />
                Reason for Absence (Required)
              </label>
              <select
                {...register('reasonForAbsence')}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all appearance-none text-zinc-900 font-medium"
              >
                <option value="Monthly Leave Credits">Monthly Leave Credits</option>
                <option value="Personal Emergency">Personal Emergency</option>
                <option value="Health/Medical Reason">Health/Medical Reason</option>
                <option value="Family Concern">Family Concern</option>
                <option value="Work Conflict">Work Conflict</option>
                <option value="School Conflict">School Conflict</option>
              </select>
              {errors.reasonForAbsence && <p className="text-xs font-bold text-red-500">{errors.reasonForAbsence.message}</p>}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 bg-primary text-white font-bold rounded-2xl hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 group shadow-lg shadow-primary/20"
          >
            {isSubmitting ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                Submit Notification
                <Send className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
