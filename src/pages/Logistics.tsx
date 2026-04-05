import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { Package, Hash, Layers, AlertTriangle, Send, ArrowLeft, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { submitLogistics } from '../lib/firebase';

const formSchema = z.object({
  itemName: z.string().min(1, 'Item name is required'),
  serialNumber: z.string().optional().default(''),
  quantity: z.number().min(1, 'Quantity must be at least 1'),
  isDamaged: z.boolean().default(false),
  itemDescription: z.string().optional().default(''),
});

export default function Logistics() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      itemName: '',
      serialNumber: '',
      quantity: 1,
      isDamaged: false,
      itemDescription: '',
    },
  });

  const onSubmit = async (data: any) => {
    try {
      await submitLogistics({
        ...data,
        submittedAt: new Date(),
      });
      
      toast.success('Item successfully submitted to Logistics Hub.');
      reset();
    } catch (error: any) {
      console.error('Submission error:', error);
      toast.error('Failed to submit item. Please check your connection.');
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
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900">Logistics Hub</h1>
        <p className="text-zinc-500 font-medium">Track and submit logistics items for inventory management.</p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/80 backdrop-blur-sm border border-zinc-100 rounded-3xl p-8 shadow-sm"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-primary border-b border-zinc-100 pb-2 uppercase tracking-tight">Item Details</h2>
            
            <div className="space-y-2">
              <label className="text-sm font-bold text-zinc-700 flex items-center gap-2 uppercase tracking-wider text-[10px]">
                <Package className="w-4 h-4 text-primary" />
                Item Name (Required)
              </label>
              <input
                {...register('itemName')}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all text-zinc-900 placeholder-zinc-400 font-medium"
                placeholder="e.g. Wireless Microphone"
              />
              {errors.itemName && <p className="text-xs font-bold text-red-500">{errors.itemName.message}</p>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-zinc-700 flex items-center gap-2 uppercase tracking-wider text-[10px]">
                  <Hash className="w-4 h-4 text-primary" />
                  Serial No. (Optional)
                </label>
                <input
                  {...register('serialNumber')}
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all text-zinc-900 placeholder-zinc-400 font-medium"
                  placeholder="SN-123456"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-zinc-700 flex items-center gap-2 uppercase tracking-wider text-[10px]">
                  <Layers className="w-4 h-4 text-primary" />
                  Quantity (Required)
                </label>
                <input
                  {...register('quantity', { valueAsNumber: true })}
                  type="number"
                  min="1"
                  className="w-full px-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all text-zinc-900 font-medium"
                />
                {errors.quantity && <p className="text-xs font-bold text-red-500">{errors.quantity.message}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-zinc-700 flex items-center gap-2 uppercase tracking-wider text-[10px]">
                <MessageSquare className="w-4 h-4 text-primary" />
                Item Description (Optional)
              </label>
              <textarea
                {...register('itemDescription')}
                rows={4}
                className="w-full px-4 py-3 bg-zinc-50 border border-zinc-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/10 focus:border-primary transition-all text-zinc-900 placeholder-zinc-400 font-medium resize-none"
                placeholder="Provide more details about the item..."
              />
            </div>

            <div className="flex items-center gap-3 p-4 bg-zinc-50 rounded-2xl border border-zinc-100">
              <input
                {...register('isDamaged')}
                type="checkbox"
                id="isDamaged"
                className="w-5 h-5 rounded border-zinc-300 text-primary focus:ring-primary transition-all cursor-pointer"
              />
              <label htmlFor="isDamaged" className="text-sm font-bold text-zinc-700 cursor-pointer flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Is this item damaged?
              </label>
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
                Submit Item
                <Send className="w-4 h-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
