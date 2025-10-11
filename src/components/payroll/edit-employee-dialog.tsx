

'use client';

import * as React from 'react';
import { useActionState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
import { CalendarIcon, Mail, Phone, Home } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { updateEmployee } from '@/app/payroll/employees/actions';
import type { Employee, Position, WorkHoursSettings } from '@/lib/db';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Textarea } from '../ui/textarea';

const initialState = { message: '', errors: [] };

interface EditEmployeeDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  employee: Employee;
  positions: Position[];
  workSchedules: WorkHoursSettings[];
}

export function EditEmployeeDialog({ isOpen, setIsOpen, employee, positions, workSchedules }: EditEmployeeDialogProps) {
  const [state, dispatch] = useActionState(updateEmployee, initialState);
  const [hireDate, setHireDate] = React.useState<Date | undefined>(
    employee.hireDate ? parseISO(employee.hireDate) : undefined
  );
   const [dateOfBirth, setDateOfBirth] = React.useState<Date | undefined>(
    employee.dateOfBirth ? parseISO(employee.dateOfBirth) : undefined
  );
  const { toast } = useToast();
  
  React.useEffect(() => {
    if (state.message) {
      if (state.errors && state.errors.length > 0) {
        const errorMessages = state.errors.map(e => e.message).join('\n');
        toast({ variant: 'destructive', title: 'Error', description: errorMessages });
      } else {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
      }
    }
  }, [state, toast, setIsOpen]);

  React.useEffect(() => {
    setHireDate(employee.hireDate ? parseISO(employee.hireDate) : undefined)
    setDateOfBirth(employee.dateOfBirth ? parseISO(employee.dateOfBirth) : undefined)
  }, [employee]);
  
  const findError = (field: string) => state.errors?.find(e => e.path.includes(field))?.message;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Employee</DialogTitle>
          <DialogDescription>Update the employee's information.</DialogDescription>
        </DialogHeader>
        <form action={dispatch}>
          <ScrollArea className="h-[70vh] p-1">
          <div className="grid gap-4 py-4 pr-4">
            <input type="hidden" name="id" value={employee.id} />
            <input type="hidden" name="hireDate" value={hireDate?.toISOString().split('T')[0] ?? ''} />
            <input type="hidden" name="dateOfBirth" value={dateOfBirth?.toISOString().split('T')[0] ?? ''} />
            
            <div className="space-y-2"><Label>Employee ID</Label><Input value={employee.id} readOnly className="bg-muted" /></div>
            <div className="space-y-2"><Label htmlFor="name">Full Name</Label><Input id="name" name="name" defaultValue={employee.name} />{findError('name') && <p className="text-red-500 text-xs">{findError('name')}</p>}</div>
            
            <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2"><Label htmlFor="email">Email</Label><div className="relative"><Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input id="email" name="email" type="email" className="pl-9" defaultValue={employee.email}/></div>{findError('email') && <p className="text-red-500 text-xs">{findError('email')}</p>}</div>
                 <div className="space-y-2"><Label htmlFor="phone">Phone</Label><div className="relative"><Phone className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input id="phone" name="phone" type="tel" className="pl-9" defaultValue={employee.phone}/></div>{findError('phone') && <p className="text-red-500 text-xs">{findError('phone')}</p>}</div>
            </div>

             <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <Label>Gender</Label>
                    <RadioGroup name="gender" className="flex items-center space-x-2 pt-2" defaultValue={employee.gender}>
                        <div className="flex items-center space-x-2"><RadioGroupItem value="male" id="male-edit" /><Label htmlFor="male-edit" className="font-normal">Male</Label></div>
                        <div className="flex items-center space-x-2"><RadioGroupItem value="female" id="female-edit" /><Label htmlFor="female-edit" className="font-normal">Female</Label></div>
                        <div className="flex items-center space-x-2"><RadioGroupItem value="other" id="other-edit" /><Label htmlFor="other-edit" className="font-normal">Other</Label></div>
                    </RadioGroup>
                 </div>
                  <div className="space-y-2">
                    <Label>Date of Birth</Label>
                    <Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !dateOfBirth && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{dateOfBirth ? format(dateOfBirth, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateOfBirth} onSelect={setDateOfBirth} captionLayout="dropdown-buttons" fromYear={1960} toYear={new Date().getFullYear()} initialFocus /></PopoverContent></Popover>
                  </div>
            </div>
             <div className="space-y-2"><Label htmlFor="address">Address</Label><div className="relative"><Home className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Textarea id="address" name="address" className="pl-9" defaultValue={employee.address} /></div></div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label htmlFor="positionId">Position</Label><Select name="positionId" defaultValue={employee.positionId}><SelectTrigger><SelectValue placeholder="Select a position" /></SelectTrigger><SelectContent>{positions.map(pos => (<SelectItem key={pos.id} value={pos.id}>{pos.title}</SelectItem>))}</SelectContent></Select>{findError('positionId') && <p className="text-red-500 text-xs">{findError('positionId')}</p>}</div>
              <div className="space-y-2"><Label>Hire Date</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !hireDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{hireDate ? format(hireDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={hireDate} onSelect={setHireDate} initialFocus /></PopoverContent></Popover>{findError('hireDate') && <p className="text-red-500 text-xs">{findError('hireDate')}</p>}</div>
            </div>
            
            <div className="space-y-2"><Label htmlFor="workScheduleId">Work Schedule</Label><Select name="workScheduleId" defaultValue={employee.workScheduleId}><SelectTrigger><SelectValue placeholder="Select a schedule" /></SelectTrigger><SelectContent>{workSchedules.map(schedule => (<SelectItem key={schedule.id} value={schedule.id}>{schedule.name}</SelectItem>))}</SelectContent></Select>{findError('workScheduleId') && <p className="text-red-500 text-xs">{findError('workScheduleId')}</p>}</div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2"><Label htmlFor="baseSalary">Base Salary</Label><Input id="baseSalary" name="baseSalary" type="number" step="0.01" defaultValue={employee.baseSalary} />{findError('baseSalary') && <p className="text-red-500 text-xs">{findError('baseSalary')}</p>}</div>
              <div className="space-y-2"><Label htmlFor="allowances">Allowances</Label><Input id="allowances" name="allowances" type="number" step="0.01" defaultValue={employee.allowances} />{findError('allowances') && <p className="text-red-500 text-xs">{findError('allowances')}</p>}</div>
              <div className="space-y-2"><Label htmlFor="otherDeductions">Deductions</Label><Input id="otherDeductions" name="otherDeductions" type="number" step="0.01" defaultValue={employee.otherDeductions} />{findError('otherDeductions') && <p className="text-red-500 text-xs">{findError('otherDeductions')}</p>}</div>
            </div>
          </div>
          </ScrollArea>

          <DialogFooter className="mt-4">
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button type="submit">Save Changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
