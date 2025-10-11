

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
import type { Employee, Position, WorkHoursSettings, Department } from '@/lib/db';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Textarea } from '../ui/textarea';
import { getDepartments } from '@/lib/db';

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
  const [departments, setDepartments] = React.useState<Department[]>([]);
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
    if (isOpen) {
        getDepartments().then(setDepartments);
    }
  }, [isOpen]);

  React.useEffect(() => {
    setHireDate(employee.hireDate ? parseISO(employee.hireDate) : undefined)
    setDateOfBirth(employee.dateOfBirth ? parseISO(employee.dateOfBirth) : undefined)
  }, [employee]);
  
  const findError = (field: string) => state.errors?.find(e => e.path.includes(field))?.message;
  
  const selectedPosition = positions.find(p => p.id === employee.positionId);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Employee</DialogTitle>
          <DialogDescription>Update the employee's information.</DialogDescription>
        </DialogHeader>
        <form action={dispatch}>
          <ScrollArea className="h-[70vh] p-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4 pr-4">
            <input type="hidden" name="id" value={employee.id} />
            <input type="hidden" name="hireDate" value={hireDate?.toISOString().split('T')[0] ?? ''} />
            <input type="hidden" name="dateOfBirth" value={dateOfBirth?.toISOString().split('T')[0] ?? ''} />
            <input type="hidden" name="gender" value={employee.gender} />
            <input type="hidden" name="address" value={employee.address} />
            <input type="hidden" name="workScheduleId" value={employee.workScheduleId} />
            <input type="hidden" name="baseSalary" value={employee.baseSalary} />
            <input type="hidden" name="allowances" value={employee.allowances} />
            <input type="hidden" name="otherDeductions" value={employee.otherDeductions} />
            <input type="hidden" name="positionId" value={employee.positionId} />


            <div className="space-y-1"><Label htmlFor="name">Name</Label><Input id="name" name="name" defaultValue={employee.name} />{findError('name') && <p className="text-red-500 text-xs">{findError('name')}</p>}</div>
            <div className="space-y-1"><Label>Date of joining</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !hireDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{hireDate ? format(hireDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={hireDate} onSelect={setHireDate} initialFocus /></PopoverContent></Popover>{findError('hireDate') && <p className="text-red-500 text-xs">{findError('hireDate')}</p>}</div>
            <div className="space-y-1"><Label htmlFor="email">Email address</Label><div className="relative"><Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input id="email" name="email" type="email" defaultValue={employee.email} className="pl-9" /></div>{findError('email') && <p className="text-red-500 text-xs">{findError('email')}</p>}</div>
            <div className="space-y-1"><Label htmlFor="department">Department</Label><Select name="department" defaultValue={selectedPosition?.department}><SelectTrigger><SelectValue placeholder="-Select-" /></SelectTrigger><SelectContent>{departments.map(dep => (<SelectItem key={dep.name} value={dep.name}>{dep.name}</SelectItem>))}</SelectContent></Select>{findError('department') && <p className="text-red-500 text-xs">{findError('department')}</p>}</div>
            <div className="space-y-1"><Label htmlFor="phone">Mobile number</Label><Input id="phone" name="phone" type="tel" defaultValue={employee.phone} />{findError('phone') && <p className="text-red-500 text-xs">{findError('phone')}</p>}</div>
            <div></div>
            <div className="space-y-1"><Label>Date of birth</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !dateOfBirth && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{dateOfBirth ? format(dateOfBirth, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateOfBirth} onSelect={setDateOfBirth} captionLayout="dropdown-buttons" fromYear={1960} toYear={new Date().getFullYear()} initialFocus /></PopoverContent></Popover></div>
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
