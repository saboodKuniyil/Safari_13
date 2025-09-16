

'use client';

import * as React from 'react';
import { useActionState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CalendarIcon, PlusCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createEmployee, getNextEmployeeId } from '@/app/payroll/employees/actions';
import type { Position, WorkHoursSettings } from '@/lib/db';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';

const initialState = { message: '', errors: {} };

interface AddEmployeeDialogProps {
  positions: Position[];
  workSchedules: WorkHoursSettings[];
}

export function AddEmployeeDialog({ positions, workSchedules }: AddEmployeeDialogProps) {
  const [state, dispatch] = useActionState(createEmployee, initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const [nextId, setNextId] = React.useState('');
  const [hireDate, setHireDate] = React.useState<Date>();
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => {
    if (state.message) {
      if (state.errors && Object.keys(state.errors).length > 0) {
        toast({ variant: 'destructive', title: 'Error', description: state.message });
      } else {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
        formRef.current?.reset();
        setHireDate(undefined);
      }
    }
  }, [state, toast]);

  React.useEffect(() => {
    if (isOpen) {
      getNextEmployeeId().then(setNextId);
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Employee
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Employee</DialogTitle>
          <DialogDescription>Fill in the details for the new employee.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
        <ScrollArea className="h-[60vh] p-1">
          <div className="grid gap-4 py-4 pr-4">
            <Input id="id" name="id" type="hidden" value={nextId} />
            
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" name="name" />
              {state.errors?.name && <p className="text-red-500 text-xs">{state.errors.name[0]}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" type="tel" />
              {state.errors?.phone && <p className="text-red-500 text-xs">{state.errors.phone[0]}</p>}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="positionId">Position</Label>
              <Select name="positionId">
                <SelectTrigger>
                  <SelectValue placeholder="Select a position" />
                </SelectTrigger>
                <SelectContent>
                  {positions.map(pos => (
                      <SelectItem key={pos.id} value={pos.id}>{pos.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {state.errors?.positionId && <p className="text-red-500 text-xs">{state.errors.positionId[0]}</p>}
            </div>

             <div className="space-y-2">
              <Label htmlFor="workScheduleId">Work Schedule</Label>
              <Select name="workScheduleId">
                <SelectTrigger>
                  <SelectValue placeholder="Select a schedule" />
                </SelectTrigger>
                <SelectContent>
                  {workSchedules.map(schedule => (
                      <SelectItem key={schedule.id} value={schedule.id}>{schedule.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {state.errors?.workScheduleId && <p className="text-red-500 text-xs">{state.errors.workScheduleId[0]}</p>}
            </div>

            <div className="space-y-2">
              <Label>Hire Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={'outline'}
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !hireDate && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {hireDate ? format(hireDate, 'PPP') : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={hireDate}
                    onSelect={setHireDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <input type="hidden" name="hireDate" value={hireDate?.toISOString().split('T')[0] ?? ''} />
              {state.errors?.hireDate && <p className="text-red-500 text-xs">{state.errors.hireDate[0]}</p>}
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                  <Label htmlFor="baseSalary">Base Salary</Label>
                  <Input id="baseSalary" name="baseSalary" type="number" step="0.01" defaultValue="0" />
                  {state.errors?.baseSalary && <p className="text-red-500 text-xs">{state.errors.baseSalary[0]}</p>}
              </div>
              <div className="space-y-2">
                  <Label htmlFor="allowances">Allowances</Label>
                  <Input id="allowances" name="allowances" type="number" step="0.01" defaultValue="0" />
                  {state.errors?.allowances && <p className="text-red-500 text-xs">{state.errors.allowances[0]}</p>}
              </div>
              <div className="space-y-2">
                  <Label htmlFor="otherDeductions">Deductions</Label>
                  <Input id="otherDeductions" name="otherDeductions" type="number" step="0.01" defaultValue="0" />
                  {state.errors?.otherDeductions && <p className="text-red-500 text-xs">{state.errors.otherDeductions[0]}</p>}
              </div>
            </div>

          </div>
          </ScrollArea>
          <DialogFooter className="mt-4">
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button type="submit">Create Employee</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
