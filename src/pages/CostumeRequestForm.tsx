import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Calendar, Mail, User, FileText, Send, ArrowLeft, MapPin, Tag, Scissors, CheckSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { submitCostumeRequest } from '../lib/firebase';
import DatePicker from '../components/DatePicker';

const formSchema = z.object({
  requestDate: z.string().min(1, 'Date of request is required'),
  fullName: z.string().min(1, 'Full name is required (Last Name, First Name)'),
  voiceSection: z.enum(['Soprano', 'Alto', 'Tenor', 'Bass', 'Conductor'], {
    message: 'Voice Section is required',
  }),
  email: z.string().min(1, 'Email address is required').email('Invalid email address'),
  
  eventName: z.string().min(1, 'Event name is required'),
  eventType: z.enum(['Concert', 'Mass Service', 'Performance/Gig', 'Others'], {
    message: 'Event type is required',
  }),
  eventTypeSpecify: z.string().optional(),
  eventDate: z.string().min(1, 'Event date is required'),
  venue: z.string().min(1, 'Venue/Location is required'),
  
  category: z.enum(['Uniform', 'Costume'], {
    message: 'Category is required',
  }),
  costumeNeeds: z.string().min(1, 'Please specify your costume needs'),
  preferredSize: z.enum(['XS', 'S', 'M', 'L', 'XL', 'Others'], {
    message: 'Preferred size is required',
  }),
  preferredSizeSpecify: z.string().optional(),
  
  accessories: z.boolean().default(false),
  footwear: z.boolean().default(false),
  additionalRequirementSpecify: z.string().min(1, 'Please specify the requirement details'),
}).refine((data) => {
  if (data.eventType === 'Others' && (!data.eventTypeSpecify || data.eventTypeSpecify.trim() === '')) {
    return false;
  }
  return true;
}, {
  message: "Please specify the event type",
  path: ["eventTypeSpecify"],
}).refine((data) => {
  if (data.preferredSize === 'Others' && (!data.preferredSizeSpecify || data.preferredSizeSpecify.trim() === '')) {
    return false;
  }
  return true;
}, {
  message: "Please specify your size",
  path: ["preferredSizeSpecify"],
});

type FormData = z.infer<typeof formSchema>;

export default function CostumeRequestForm() {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      requestDate: new Date().toISOString().split('T')[0],
      voiceSection: 'Soprano',
      eventType: 'Concert',
      category: 'Uniform',
      preferredSize: 'M',
      accessories: false,
      footwear: false,
    },
  });

  const eventType = watch('eventType');
  const preferredSize = watch('preferredSize');

  const onSubmit = async (data: any) => {
    try {
      const result = await submitCostumeRequest(data as FormData);
      toast.success('Costume request submitted successfully! Check your email for confirmation.');
      reset();
    } catch (error: any) {
      console.error('Submission error:', error);
      toast.error(error.message || 'Failed to submit request. Please try again.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      <Link 
        to="/" 
        className="inline-flex items-center gap-2 text-sm font-bold text-zinc-500 hover:text-primary transition-colors uppercase tracking-wider"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Home
      </Link>

      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 text-primary rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
          <Scissors className="w-3 h-3" />
          Costume Committee
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900">Costume Assistance Request Form</h1>
        <p className="text-zinc-500 font-medium max-w-xl leading-relaxed">
          Please complete this form accurately for costume coordination. All submissions are subject to review and approval by the Costume Committee.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/80 backdrop-blur-sm border border-zinc-100 rounded-[2.5rem] p-8 lg:p-12 shadow-sm"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-12">
          {/* REQUEST INFORMATION */}
          <section className="space-y-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center">
                <User className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-zinc-900">Request Information</h2>
                <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Personal Details</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <Controller
                control={control}
                name="requestDate"
                render={({ field }) => (
                  <DatePicker
                    label="Date of Request"
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.requestDate?.message}
                  />
                )}
              />

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Name (Last Name, First Name)</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    {...register('fullName')}
                    className="w-full pl-12 pr-6 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium text-sm"
                    placeholder="e.g. Gullas, Jose"
                  />
                </div>
                {errors.fullName && <p className="text-xs font-bold text-red-500 ml-1">{errors.fullName.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Voice Section</label>
                <select
                  {...register('voiceSection')}
                  className="w-full px-6 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all appearance-none font-medium text-sm"
                >
                  <option value="Soprano">Soprano</option>
                  <option value="Alto">Alto</option>
                  <option value="Tenor">Tenor</option>
                  <option value="Bass">Bass</option>
                  <option value="Conductor">Conductor</option>
                </select>
                {errors.voiceSection && <p className="text-xs font-bold text-red-500 ml-1">{errors.voiceSection.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    {...register('email')}
                    type="email"
                    className="w-full pl-12 pr-6 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium text-sm"
                    placeholder="your@email.com"
                  />
                </div>
                {errors.email && <p className="text-xs font-bold text-red-500 ml-1">{errors.email.message}</p>}
              </div>
            </div>
          </section>

          {/* EVENT INFORMATION */}
          <section className="space-y-8">
            <div className="flex items-center gap-4 border-t border-zinc-50 pt-12">
              <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center">
                <Calendar className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-zinc-900">Event Information</h2>
                <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Performance Details</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2 md:col-span-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Event Name</label>
                <div className="relative">
                  <Tag className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    {...register('eventName')}
                    className="w-full pl-12 pr-6 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium text-sm"
                    placeholder="e.g. Annual Benefit Concert"
                  />
                </div>
                {errors.eventName && <p className="text-xs font-bold text-red-500 ml-1">{errors.eventName.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Type of Event</label>
                <select
                  {...register('eventType')}
                  className="w-full px-6 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all appearance-none font-medium text-sm"
                >
                  <option value="Concert">Concert</option>
                  <option value="Mass Service">Mass Service</option>
                  <option value="Performance/Gig">Performance/Gig</option>
                  <option value="Others">Others (Specify)</option>
                </select>
              </div>

              {eventType === 'Others' && (
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-2">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Specify Event Type</label>
                  <input
                    {...register('eventTypeSpecify')}
                    className="w-full px-6 py-4 bg-zinc-100 border border-primary/20 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium text-sm"
                    placeholder="Please specify..."
                  />
                  {errors.eventTypeSpecify && <p className="text-xs font-bold text-red-500 ml-1">{errors.eventTypeSpecify.message}</p>}
                </motion.div>
              )}

              <Controller
                control={control}
                name="eventDate"
                render={({ field }) => (
                  <DatePicker
                    label="Event Date"
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.eventDate?.message}
                  />
                )}
              />

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Venue/Location</label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    {...register('venue')}
                    className="w-full pl-12 pr-6 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium text-sm"
                    placeholder="e.g. Cathedral Basement"
                  />
                </div>
                {errors.venue && <p className="text-xs font-bold text-red-500 ml-1">{errors.venue.message}</p>}
              </div>
            </div>
          </section>

          {/* COSTUME/UNIFORM DETAILS */}
          <section className="space-y-8">
            <div className="flex items-center gap-4 border-t border-zinc-50 pt-12">
              <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center">
                <Scissors className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-zinc-900">Costume/Uniform Request Details</h2>
                <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Specific Requirements</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Category</label>
                <select
                  {...register('category')}
                  className="w-full px-6 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all appearance-none font-medium text-sm"
                >
                  <option value="Uniform">Uniform</option>
                  <option value="Costume">Costume</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Preferred Size</label>
                <select
                  {...register('preferredSize')}
                  className="w-full px-6 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all appearance-none font-medium text-sm"
                >
                  <option value="XS">XS</option>
                  <option value="S">S</option>
                  <option value="M">M</option>
                  <option value="L">L</option>
                  <option value="XL">XL</option>
                  <option value="Others">Others (Specify)</option>
                </select>
              </div>

              {preferredSize === 'Others' && (
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="space-y-2">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Specify Size</label>
                  <input
                    {...register('preferredSizeSpecify')}
                    className="w-full px-6 py-4 bg-zinc-100 border border-primary/20 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium text-sm"
                    placeholder="e.g. XXL, etc."
                  />
                  {errors.preferredSizeSpecify && <p className="text-xs font-bold text-red-500 ml-1">{errors.preferredSizeSpecify.message}</p>}
                </motion.div>
              )}

              <div className="space-y-2 md:col-span-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Specify your costume needs</label>
                <p className="text-[10px] text-zinc-500 italic mb-2">Refer to details of Costume Announcements</p>
                <textarea
                  {...register('costumeNeeds')}
                  rows={4}
                  className="w-full px-6 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium text-sm resize-none"
                  placeholder="e.g. Need the maroon rehearsal t-shirt, etc."
                />
                {errors.costumeNeeds && <p className="text-xs font-bold text-red-500 ml-1">{errors.costumeNeeds.message}</p>}
              </div>
            </div>
          </section>

          {/* ADDITIONAL REQUIREMENTS */}
          <section className="space-y-8">
            <div className="flex items-center gap-4 border-t border-zinc-50 pt-12">
              <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center">
                <CheckSquare className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-zinc-900">Additional Requirements</h2>
                <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Accessories & Logistics</p>
              </div>
            </div>

            <div className="space-y-6">
              <p className="text-[10px] text-zinc-500 italic">Refer once again to costume announcements details</p>
              
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-3 cursor-pointer group">
                  <div className="relative">
                    <input type="checkbox" {...register('accessories')} className="peer sr-only" />
                    <div className="w-6 h-6 bg-zinc-100 border-2 border-zinc-200 rounded-md peer-checked:bg-primary peer-checked:border-primary transition-all" />
                    <CheckSquare className="absolute inset-0 w-6 h-6 text-white scale-0 peer-checked:scale-75 transition-transform" />
                  </div>
                  <span className="text-sm font-bold text-zinc-600 group-hover:text-primary transition-colors">Accessories</span>
                </label>

                <label className="flex items-center gap-3 cursor-pointer group">
                  <div className="relative">
                    <input type="checkbox" {...register('footwear')} className="peer sr-only" />
                    <div className="w-6 h-6 bg-zinc-100 border-2 border-zinc-200 rounded-md peer-checked:bg-primary peer-checked:border-primary transition-all" />
                    <CheckSquare className="absolute inset-0 w-6 h-6 text-white scale-0 peer-checked:scale-75 transition-transform" />
                  </div>
                  <span className="text-sm font-bold text-zinc-600 group-hover:text-primary transition-colors">Footwear</span>
                </label>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-1">Specify Checked Additional Requirement</label>
                <input
                  {...register('additionalRequirementSpecify')}
                  className="w-full px-6 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all font-medium text-sm"
                  placeholder="e.g. Need the official choir brooch, etc."
                />
                {errors.additionalRequirementSpecify && <p className="text-xs font-bold text-red-500 ml-1">{errors.additionalRequirementSpecify.message}</p>}
              </div>
            </div>
          </section>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-5 bg-primary text-white font-bold rounded-[2rem] hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 group shadow-2xl shadow-primary/20"
          >
            {isSubmitting ? (
              <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                Submit Costume Request
                <Send className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
