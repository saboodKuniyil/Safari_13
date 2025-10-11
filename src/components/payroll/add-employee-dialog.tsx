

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
import type { Position, WorkHoursSettings, Department } from '@/lib/db';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Textarea } from '../ui/textarea';
import { getDepartments } from '@/lib/db';

const initialState = { message: '', errors: [] };

interface AddEmployeeDialogProps {
  positions: Position[];
  workSchedules: WorkHoursSettings[];
}

export function AddEmployeeDialog({ positions, workSchedules }: AddEmployeeDialogProps) {
  const [state, dispatch] = useActionState(createEmployee, initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const [hireDate, setHireDate] = React.useState<Date>();
  const [dateOfBirth, setDateOfBirth] = React.useState<Date>();
  const [departments, setDepartments] = React.useState<Department[]>([]);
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
        getDepartments().then(setDepartments);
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
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Employee</DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
          <div className="grid grid-cols-2 gap-x-8 gap-y-4 py-4">
            <input type="hidden" name="hireDate" value={hireDate?.toISOString().split('T')[0] ?? ''} />
            <input type="hidden" name="dateOfBirth" value={dateOfBirth?.toISOString().split('T')[0] ?? ''} />
            
            <div className="space-y-1">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" />
              {findError('name') && <p className="text-red-500 text-xs">{findError('name')}</p>}
            </div>
            <div className="space-y-1">
              <Label>Date of joining</Label>
              <Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !hireDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{hireDate ? format(hireDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={hireDate} onSelect={setHireDate} initialFocus /></PopoverContent></Popover>
              {findError('hireDate') && <p className="text-red-500 text-xs">{findError('hireDate')}</p>}
            </div>
             <div className="space-y-1">
              <Label htmlFor="email">Email address</Label>
              <div className="relative">
                <Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input id="email" name="email" type="email" className="pl-9" />
              </div>
              {findError('email') && <p className="text-red-500 text-xs">{findError('email')}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="department">Department</Label>
              <Select name="department">
                  <SelectTrigger><SelectValue placeholder="-Select-" /></SelectTrigger>
                  <SelectContent>
                       {departments.map(dep => (
                          <SelectItem key={dep.name} value={dep.name}>{dep.name}</SelectItem>
                      ))}
                  </SelectContent>
              </Select>
               {findError('department') && <p className="text-red-500 text-xs">{findError('department')}</p>}
            </div>
            <div className="space-y-1">
              <Label htmlFor="phone">Mobile number</Label>
              <Input id="phone" name="phone" type="tel"/>
              {findError('phone') && <p className="text-red-500 text-xs">{findError('phone')}</p>}
            </div>
            <div className="space-y-1">
              {/* This field is empty in the design, so we can leave it or add another one */}
            </div>
             <div className="space-y-1">
              <Label>Date of birth</Label>
              <Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !dateOfBirth && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{dateOfBirth ? format(dateOfBirth, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateOfBirth} onSelect={setDateOfBirth} captionLayout="dropdown-buttons" fromYear={1960} toYear={new Date().getFullYear()} initialFocus /></PopoverContent></Popover>
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button type="reset" variant="outline">Reset</Button>
            <Button type="submit">Submit</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
