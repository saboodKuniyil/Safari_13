'use client';

import * as React from 'react';
import { format, parseISO } from 'date-fns';
import { Calendar as CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useToast } from '@/hooks/use-toast';
import { updateProjectDates } from '@/app/project-management/projects/actions';
import type { Project } from './projects-list';

interface EditableDateCellProps {
    project: Project;
    field: 'startDate' | 'endDate';
}

const formatDateUTC = (dateString: string | undefined) => {
    if (!dateString) return 'Not set';
    try {
        // Fix: Split the date string to handle both 'YYYY-MM-DD' and ISO strings correctly.
        // This ensures the date is treated as a UTC date, not local time.
        const [year, month, day] = dateString.split('T')[0].split('-').map(Number);
        const date = new Date(Date.UTC(year, month - 1, day));
        return format(date, 'MMM dd, yyyy');
    } catch (error) {
        console.error("Invalid date string for formatting:", dateString, error);
        return "Invalid Date";
    }
};


export function EditableDateCell({ project, field }: EditableDateCellProps) {
  const initialDateString = project[field];
  // The parseISO is fine for the calendar component, but not for initial display.
  const initialDate = initialDateString ? parseISO(initialDateString) : undefined;

  const [date, setDate] = React.useState<Date | undefined>(initialDate);
  const [isOpen, setIsOpen] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const { toast } = useToast();

  React.useEffect(() => {
    const newInitialDate = initialDateString ? parseISO(initialDateString) : undefined;
    setDate(newInitialDate);
  }, [initialDateString]);

  const handleDateSelect = (selectedDate: Date | undefined) => {
    if (selectedDate) {
      const formattedDate = format(selectedDate, 'yyyy-MM-dd');
      setDate(selectedDate);
      
      startTransition(async () => {
        const result = await updateProjectDates(project.id, field, formattedDate);
        if (result.success) {
          toast({
            title: 'Success',
            description: `Project ${field.replace('Date', '')} date updated.`,
          });
        } else {
          toast({
            variant: 'destructive',
            title: 'Error',
            description: result.message,
          });
          setDate(initialDate);
        }
        setIsOpen(false);
      });
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={'ghost'}
          className={cn(
            'w-full justify-start text-left font-normal px-2',
            !date && 'text-muted-foreground'
          )}
        >
          {formatDateUTC(project[field])}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar
          mode="single"
          selected={date}
          onSelect={handleDateSelect}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}
