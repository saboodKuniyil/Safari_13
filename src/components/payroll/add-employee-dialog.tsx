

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
import { CalendarIcon, PlusCircle, Mail, Phone, Home } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createEmployee, getNextEmployeeId } from '@/app/payroll/employees/actions';
import type { Position, WorkHoursSettings } from '@/lib/db';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Textarea } from '../ui/textarea';

const initialState = { message: '', errors: [] };

interface AddEmployeeDialogProps {
  positions: Position[];
  workSchedules: WorkHoursSettings[];
}

export function AddEmployeeDialog({ positions, workSchedules }: AddEmployeeDialogProps) {
  const [state, dispatch] = useActionState(createEmployee, initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const [nextId, setNextId] = React.useState('');
  const [hireDate, setHireDate] = React.useState<Date>();
  const [dateOfBirth, setDateOfBirth] = React.useState<Date>();
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => {
    if (state.message) {
      if (state.errors && state.errors.length > 0) {
        const errorMessages = state.errors.map(e => e.message).join('\n');
        toast({ variant: 'destructive', title: 'Error', description: errorMessages });
      } else {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
        formRef.current?.reset();
        setHireDate(undefined);
        setDateOfBirth(undefined);
      }
    }
  }, [state, toast]);

  React.useEffect(() => {
    if (isOpen) {
      getNextEmployeeId().then(setNextId);
    }
  }, [isOpen]);
  
  const findError = (field: string) => state.errors?.find(e => e.path.includes(field))?.message;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Employee
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Employee Registration</DialogTitle>
          <DialogDescription>Fill in the details for the new employee.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
        <ScrollArea className="h-[70vh] p-1">
          <div className="grid gap-4 py-4 pr-4">
            <input type="hidden" name="id" value={nextId} />
            <input type="hidden" name="hireDate" value={hireDate?.toISOString().split('T')[0] ?? ''} />
            <input type="hidden" name="dateOfBirth" value={dateOfBirth?.toISOString().split('T')[0] ?? ''} />

            <div className="space-y-2"><Label>Employee ID</Label><Input value={nextId} readOnly className="bg-muted" /></div>
            <div className="space-y-2"><Label htmlFor="name">Full Name</Label><Input id="name" name="name" />{findError('name') && <p className="text-red-500 text-xs">{findError('name')}</p>}</div>
            
            <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2"><Label htmlFor="email">Email</Label><div className="relative"><Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input id="email" name="email" type="email" className="pl-9" /></div>{findError('email') && <p className="text-red-500 text-xs">{findError('email')}</p>}</div>
                 <div className="space-y-2"><Label htmlFor="phone">Phone</Label><div className="relative"><Phone className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input id="phone" name="phone" type="tel" className="pl-9"/></div>{findError('phone') && <p className="text-red-500 text-xs">{findError('phone')}</p>}</div>
            </div>

             <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <Label>Gender</Label>
                    <RadioGroup name="gender" className="flex items-center space-x-2 pt-2">
                        <div className="flex items-center space-x-2"><RadioGroupItem value="male" id="male" /><Label htmlFor="male" className="font-normal">Male</Label></div>
                        <div className="flex items-center space-x-2"><RadioGroupItem value="female" id="female" /><Label htmlFor="female" className="font-normal">Female</Label></div>
                        <div className="flex items-center space-x-2"><RadioGroupItem value="other" id="other" /><Label htmlFor="other" className="font-normal">Other</Label></div>
                    </RadioGroup>
                 </div>
                  <div className="space-y-2">
                    <Label>Date of Birth</Label>
                    <Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !dateOfBirth && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{dateOfBirth ? format(dateOfBirth, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateOfBirth} onSelect={setDateOfBirth} captionLayout="dropdown-buttons" fromYear={1960} toYear={new Date().getFullYear()} initialFocus /></PopoverContent></Popover>
                  </div>
            </div>
             <div className="space-y-2"><Label htmlFor="address">Address</Label><div className="relative"><Home className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Textarea id="address" name="address" className="pl-9" /></div></div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label htmlFor="positionId">Position</Label><Select name="positionId"><SelectTrigger><SelectValue placeholder="Select a position" /></SelectTrigger><SelectContent>{positions.map(pos => (<SelectItem key={pos.id} value={pos.id}>{pos.title}</SelectItem>))}</SelectContent></Select>{findError('positionId') && <p className="text-red-500 text-xs">{findError('positionId')}</p>}</div>
              <div className="space-y-2"><Label>Hire Date</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !hireDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{hireDate ? format(hireDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={hireDate} onSelect={setHireDate} initialFocus /></PopoverContent></Popover>{findError('hireDate') && <p className="text-red-500 text-xs">{findError('hireDate')}</p>}</div>
            </div>
            
             <div className="space-y-2"><Label htmlFor="workScheduleId">Work Schedule</Label><Select name="workScheduleId"><SelectTrigger><SelectValue placeholder="Select a schedule" /></SelectTrigger><SelectContent>{workSchedules.map(schedule => (<SelectItem key={schedule.id} value={schedule.id}>{schedule.name}</SelectItem>))}</SelectContent></Select>{findError('workScheduleId') && <p className="text-red-500 text-xs">{findError('workScheduleId')}</p>}</div>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2"><Label htmlFor="baseSalary">Base Salary</Label><Input id="baseSalary" name="baseSalary" type="number" step="0.01" defaultValue="0" />{findError('baseSalary') && <p className="text-red-500 text-xs">{findError('baseSalary')}</p>}</div>
              <div className="space-y-2"><Label htmlFor="allowances">Allowances</Label><Input id="allowances" name="allowances" type="number" step="0.01" defaultValue="0" />{findError('allowances') && <p className="text-red-500 text-xs">{findError('allowances')}</p>}</div>
              <div className="space-y-2"><Label htmlFor="otherDeductions">Deductions</Label><Input id="otherDeductions" name="otherDeductions" type="number" step="0.01" defaultValue="0" />{findError('otherDeductions') && <p className="text-red-500 text-xs">{findError('otherDeductions')}</p>}</div>
            </div>

          </div>
          </ScrollArea>
          <DialogFooter className="mt-4">
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button type="submit">Register Employee</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
