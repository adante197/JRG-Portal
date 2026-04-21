import { useState, useRef, useEffect } from 'react';
import { DayPicker } from 'react-day-picker';
import { format, parse } from 'date-fns';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface DatePickerProps {
  value?: string;
  onChange: (date: string) => void;
  error?: string;
  label?: string;
}

export default function DatePicker({ value, onChange, error, label }: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedDate = value ? parse(value, 'yyyy-MM-dd', new Date()) : undefined;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (date: Date | undefined) => {
    if (date) {
      onChange(format(date, 'yyyy-MM-dd'));
      setIsOpen(false);
    }
  };

  return (
    <div className="space-y-2 relative" ref={containerRef}>
      {label && (
        <label className="text-sm font-bold text-zinc-700 flex items-center gap-2 uppercase tracking-wider text-[10px]">
          <CalendarIcon className="w-4 h-4 text-primary" />
          {label}
        </label>
      )}
      
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "w-full px-4 py-3 bg-zinc-50 border rounded-xl flex items-center justify-between transition-all text-zinc-900 font-medium",
          isOpen ? "border-primary ring-2 ring-primary/10" : "border-zinc-100",
          error ? "border-red-500" : ""
        )}
      >
        <span className={cn(!value && "text-zinc-400")}>
          {value ? format(selectedDate!, 'PPP') : 'Select a date'}
        </span>
        <CalendarIcon className="w-4 h-4 text-zinc-400" />
      </button>

      {error && <p className="text-xs font-bold text-red-500">{error}</p>}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute z-50 mt-2 p-4 bg-white border border-zinc-100 rounded-2xl shadow-xl"
          >
            <DayPicker
              mode="single"
              selected={selectedDate}
              onSelect={handleSelect}
              showOutsideDays
              className="p-0"
              classNames={{
                months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                month: "space-y-4",
                caption: "flex justify-center pt-1 relative items-center",
                caption_label: "text-sm font-bold text-zinc-900",
                nav: "space-x-1 flex items-center",
                nav_button: cn(
                  "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 transition-opacity"
                ),
                nav_button_previous: "absolute left-1",
                nav_button_next: "absolute right-1",
                table: "w-full border-collapse space-y-1",
                head_row: "flex",
                head_cell: "text-zinc-500 rounded-md w-9 font-bold text-[10px] uppercase",
                row: "flex w-full mt-2",
                cell: "h-9 w-9 text-center text-sm p-0 relative [&:has([aria-selected].day-range-end)]:rounded-r-md [&:has([aria-selected].day-outside)]:bg-zinc-100/50 [&:has([aria-selected])]:bg-zinc-100 first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                day: cn(
                  "h-9 w-9 p-0 font-medium aria-selected:opacity-100 hover:bg-zinc-100 rounded-lg transition-colors"
                ),
                day_selected:
                  "bg-primary text-white hover:bg-primary hover:text-white focus:bg-primary focus:text-white",
                day_today: "bg-zinc-100 text-zinc-900",
                day_outside: "text-zinc-500 opacity-50",
                day_disabled: "text-zinc-500 opacity-50",
                day_range_middle: "aria-selected:bg-zinc-100 aria-selected:text-zinc-900",
                day_hidden: "invisible",
              }}
              components={{
                Chevron: ({ orientation }) => {
                  if (orientation === 'left') return <ChevronLeft className="h-4 w-4" />;
                  return <ChevronRight className="h-4 w-4" />;
                },
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
