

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
import { CalendarIcon, Mail, Phone } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { updateEmployee } from '@/app/payroll/employees/actions';
import type { Employee, Position, WorkHoursSettings, Department } from '@/lib/db';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { getDepartments } from '@/lib/db';
import { ScrollArea } from '../ui/scroll-area';
import { Textarea } from '../ui/textarea';

const initialState = { message: '', errors: [] };

interface EditEmployeeDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  employee: Employee;
  positions: Position[];
  workSchedules: WorkHoursSettings[];
  departments: Department[];
}

export function EditEmployeeDialog({ isOpen, setIsOpen, employee, positions, workSchedules, departments }: EditEmployeeDialogProps) {
  const [state, dispatch] = useActionState(updateEmployee, initialState);
  const [hireDate, setHireDate] = React.useState<Date | undefined>(
    employee.hireDate ? parseISO(employee.hireDate) : undefined
  );
   const [dateOfBirth, setDateOfBirth] = React.useState<Date | undefined>(
    employee.dateOfBirth ? parseISO(employee.dateOfBirth) : undefined
  );
  const { toast } = useToast();

  const [selectedDepartment, setSelectedDepartment] = React.useState<string | undefined>(
    positions.find(p => p.id === employee.positionId)?.department
  );
  
  const filteredPositions = React.useMemo(() => {
    if (!selectedDepartment) return [];
    return positions.filter(p => p.department === selectedDepartment);
  }, [selectedDepartment, positions]);
  
  React.useEffect(() => {
    if (state.message) {
      if (state.errors && state.errors.length > 0) {
        const errorMessages = state.errors.map(e => `${e.path.join('.')} - ${e.message}`).join('\n');
        toast({ variant: 'destructive', title: 'Error', description: errorMessages || state.message });
      } else if (state.employee) {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
      } else {
         toast({ title: 'Info', description: state.message });
      }
    }
  }, [state, toast, setIsOpen]);
  
  React.useEffect(() => {
    if (isOpen) {
        setHireDate(employee.hireDate ? parseISO(employee.hireDate) : undefined)
        setDateOfBirth(employee.dateOfBirth ? parseISO(employee.dateOfBirth) : undefined)
        setSelectedDepartment(positions.find(p => p.id === employee.positionId)?.department);
    }
  }, [employee, isOpen, positions]);
  
  const findError = (field: string) => state.errors?.find(e => e.path.includes(field))?.message;
  

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Employee</DialogTitle>
           <DialogDescription>Update the details for {employee.name}.</DialogDescription>
        </DialogHeader>
        <form action={dispatch}>
          <ScrollArea className="h-[60vh] pr-4">
             <div className="grid gap-4 py-4">
              <input type="hidden" name="id" value={employee.id} />
              <input type="hidden" name="hireDate" value={hireDate?.toISOString().split('T')[0] ?? ''} />
              <input type="hidden" name="dateOfBirth" value={dateOfBirth?.toISOString().split('T')[0] ?? ''} />
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="name">Name*</Label>
                  <Input id="name" name="name" defaultValue={employee.name} />
                  {findError('name') && <p className="text-red-500 text-xs">{findError('name')}</p>}
                </div>
                <div className="space-y-1">
                  <Label htmlFor="email">Email address</Label>
                  <div className="relative">
                    <Mail className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input id="email" name="email" type="email" defaultValue={employee.email} className="pl-9" />
                  </div>
                  {findError('email') && <p className="text-red-500 text-xs">{findError('email')}</p>}
                </div>
              </div>

               <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                    <Label htmlFor="phone">Mobile number*</Label>
                    <div className="relative">
                        <Phone className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input id="phone" name="phone" type="tel" defaultValue={employee.phone} className="pl-9" />
                    </div>
                    {findError('phone') && <p className="text-red-500 text-xs">{findError('phone')}</p>}
                </div>
                <div className="space-y-1">
                    <Label>Gender*</Label>
                    <Select name="gender" defaultValue={employee.gender}>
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
                    <Textarea id="address" name="address" defaultValue={employee.address} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                     <div className="space-y-1">
                        <Label>Date of joining*</Label>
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
                        <Label htmlFor="department">Department*</Label>
                        <Select name="department" defaultValue={selectedDepartment} onValueChange={setSelectedDepartment}>
                            <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                            <SelectContent>{departments.map(dep => (<SelectItem key={dep.name} value={dep.name}>{dep.name}</SelectItem>))}</SelectContent>
                        </Select>
                        {findError('department') && <p className="text-red-500 text-xs">{findError('department')}</p>}
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="positionId">Position*</Label>
                        <Select name="positionId" defaultValue={employee.positionId} disabled={!selectedDepartment}>
                            <SelectTrigger><SelectValue placeholder="Select position" /></SelectTrigger>
                            <SelectContent>{filteredPositions.map(pos => (<SelectItem key={pos.id} value={pos.id}>{pos.title}</SelectItem>))}</SelectContent>
                        </Select>
                        {findError('positionId') && <p className="text-red-500 text-xs">{findError('positionId')}</p>}
                    </div>
                </div>

                <div className="space-y-1">
                    <Label htmlFor="workScheduleId">Work Schedule*</Label>
                    <Select name="workScheduleId" defaultValue={employee.workScheduleId}>
                        <SelectTrigger><SelectValue placeholder="Select schedule" /></SelectTrigger>
                        <SelectContent>{workSchedules.map(ws => (<SelectItem key={ws.id} value={ws.id}>{ws.name}</SelectItem>))}</SelectContent>
                    </Select>
                     {findError('workScheduleId') && <p className="text-red-500 text-xs">{findError('workScheduleId')}</p>}
                </div>
                
                 <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-1">
                        <Label htmlFor="baseSalary">Base Salary*</Label>
                        <Input id="baseSalary" name="baseSalary" type="number" step="0.01" defaultValue={employee.baseSalary} />
                        {findError('baseSalary') && <p className="text-red-500 text-xs">{findError('baseSalary')}</p>}
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="allowances">Allowances*</Label>
                        <Input id="allowances" name="allowances" type="number" step="0.01" defaultValue={employee.allowances} />
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="otherDeductions">Deductions*</Label>
                        <Input id="otherDeductions" name="otherDeductions" type="number" step="0.01" defaultValue={employee.otherDeductions} />
                    </div>
                </div>
            </div>
          </ScrollArea>
          <DialogFooter className="mt-4">
            <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
            <Button type="submit">Save Changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
