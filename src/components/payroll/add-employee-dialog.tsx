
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
import { CalendarIcon, PlusCircle, Mail, Phone } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createEmployee, getNextEmployeeId } from '@/app/payroll/employees/actions';
import type { Department, Position, WorkHoursSettings } from '@/lib/db';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { getDepartments, getPositions, getWorkHoursPreferences } from '@/lib/db';
import { ScrollArea } from '../ui/scroll-area';
import { Textarea } from '../ui/textarea';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';

const initialState = { message: '', errors: [], employee: undefined };

interface AddEmployeeDialogProps {
  departments: Department[];
  positions: Position[];
  workSchedules: WorkHoursSettings[];
}

export function AddEmployeeDialog({ departments, positions, workSchedules }: AddEmployeeDialogProps) {
  const [state, dispatch] = useActionState(createEmployee, initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const [hireDate, setHireDate] = React.useState<Date>();
  const [dateOfBirth, setDateOfBirth] = React.useState<Date>();
  const [nextId, setNextId] = React.useState('');
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  
  const [selectedDepartment, setSelectedDepartment] = React.useState<string | undefined>();
  const filteredPositions = React.useMemo(() => {
    if (!selectedDepartment) return [];
    return positions.filter(p => p.department === selectedDepartment);
  }, [selectedDepartment, positions]);

  const resetForm = React.useCallback(() => {
    formRef.current?.reset();
    setHireDate(undefined);
    setDateOfBirth(undefined);
    setSelectedDepartment(undefined);
  }, []);

  React.useEffect(() => {
    if (!state.message) return;

    if (state.employee) {
      toast({ title: 'Success', description: state.message });
      setIsOpen(false);
    } else if (state.errors && state.errors.length > 0) {
      const errorMessages = state.errors.map(e => `${e.path.join('.')} - ${e.message}`).join('\n');
      toast({ variant: 'destructive', title: 'Error', description: errorMessages || state.message });
    } else if (state.message) {
      // Catch other non-success, non-error messages
      toast({ variant: 'destructive', title: 'Error', description: state.message });
    }
  }, [state, toast]);

  React.useEffect(() => {
    if (isOpen) {
      getNextEmployeeId().then(setNextId);
    } else {
      // Reset the form only when the dialog is closed.
      resetForm();
    }
  }, [isOpen, resetForm]);

  const findError = (field: string) => state.errors?.find(e => e.path.includes(field))?.message;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Employee
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Employee</DialogTitle>
          <DialogDescription>Fill in the details to create a new employee record.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
          <ScrollArea className="h-[60vh] pr-4">
            <div className="grid gap-4 py-4">
              <input type="hidden" name="id" value={nextId} />
              <input type="hidden" name="hireDate" value={hireDate?.toISOString().split('T')[0] ?? ''} />
              <input type="hidden" name="dateOfBirth" value={dateOfBirth?.toISOString().split('T')[0] ?? ''} />
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="name">Name*</Label>
                  <Input id="name" name="name" />
                  {findError('name') && <p className="text-red-500 text-xs">{findError('name')}</p>}
                </div>
                <div className="space-y-1">
                  <Label htmlFor="email">Email address</Label>
                  <div className="relative">
                    <Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input id="email" name="email" type="email" className="pl-9" />
                  </div>
                  {findError('email') && <p className="text-red-500 text-xs">{findError('email')}</p>}
                </div>
              </div>

               <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                    <Label htmlFor="phone">Mobile number</Label>
                    <div className="relative">
                        <Phone className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input id="phone" name="phone" type="tel" className="pl-9" />
                    </div>
                    {findError('phone') && <p className="text-red-500 text-xs">{findError('phone')}</p>}
                </div>
                <div className="space-y-1">
                    <Label>Gender</Label>
                    <Select name="gender">
                        <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="male">Male</SelectItem>
                            <SelectItem value="female">Female</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                    </Select>
                     {findError('gender') && <p className="text-red-500 text-xs">{findError('gender')}</p>}
                </div>
               </div>
                <div className="space-y-1">
                    <Label htmlFor="address">Address</Label>
                    <Textarea id="address" name="address" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1">
                        <Label>Date of joining</Label>
                        <Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !hireDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{hireDate ? format(hireDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={hireDate} onSelect={setHireDate} initialFocus /></PopoverContent></Popover>
                        {findError('hireDate') && <p className="text-red-500 text-xs">{findError('hireDate')}</p>}
                    </div>
                     <div className="space-y-1">
                        <Label>Date of birth</Label>
                        <Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !dateOfBirth && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{dateOfBirth ? format(dateOfBirth, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateOfBirth} onSelect={setDateOfBirth} captionLayout="dropdown-buttons" fromYear={1960} toYear={new Date().getFullYear()} initialFocus /></PopoverContent></Popover>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <Label htmlFor="department">Department</Label>
                        <Select name="department" onValueChange={setSelectedDepartment}>
                            <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                            <SelectContent>{departments.map(dep => (<SelectItem key={dep.name} value={dep.name}>{dep.name}</SelectItem>))}</SelectContent>
                        </Select>
                        {findError('department') && <p className="text-red-500 text-xs">{findError('department')}</p>}
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="positionId">Position*</Label>
                        <Select name="positionId" disabled={!selectedDepartment}>
                            <SelectTrigger><SelectValue placeholder="Select position" /></SelectTrigger>
                            <SelectContent>{filteredPositions.map(pos => (<SelectItem key={pos.id} value={pos.id}>{pos.title}</SelectItem>))}</SelectContent>
                        </Select>
                        {findError('positionId') && <p className="text-red-500 text-xs">{findError('positionId')}</p>}
                    </div>
                </div>

                <div className="space-y-1">
                    <Label htmlFor="workScheduleId">Work Schedule</Label>
                    <Select name="workScheduleId">
                        <SelectTrigger><SelectValue placeholder="Select schedule" /></SelectTrigger>
                        <SelectContent>{workSchedules.map(ws => (<SelectItem key={ws.id} value={ws.id}>{ws.name}</SelectItem>))}</SelectContent>
                    </Select>
                     {findError('workScheduleId') && <p className="text-red-500 text-xs">{findError('workScheduleId')}</p>}
                </div>
                
                 <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-1">
                        <Label htmlFor="baseSalary">Base Salary</Label>
                        <Input id="baseSalary" name="baseSalary" type="number" step="0.01" defaultValue="0" />
                        {findError('baseSalary') && <p className="text-red-500 text-xs">{findError('baseSalary')}</p>}
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="allowances">Allowances</Label>
                        <Input id="allowances" name="allowances" type="number" step="0.01" defaultValue="0" />
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="otherDeductions">Deductions</Label>
                        <Input id="otherDeductions" name="otherDeductions" type="number" step="0.01" defaultValue="0" />
                    </div>
                </div>
            </div>
          </ScrollArea>
          <DialogFooter className="mt-4">
            <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
            <Button type="submit">Create Employee</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
