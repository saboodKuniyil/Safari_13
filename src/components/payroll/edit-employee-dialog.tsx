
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
import { CalendarIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { updateEmployee } from '@/app/payroll/employees/actions';
import type { Employee, Position } from '@/lib/db';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

const initialState = { message: '', errors: {} };

interface EditEmployeeDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  employee: Employee;
  positions: Position[];
}

export function EditEmployeeDialog({ isOpen, setIsOpen, employee, positions }: EditEmployeeDialogProps) {
  const [state, dispatch] = useActionState(updateEmployee, initialState);
  const [hireDate, setHireDate] = React.useState<Date | undefined>(
    employee.hireDate ? parseISO(employee.hireDate) : undefined
  );
  const { toast } = useToast();
  
  React.useEffect(() => {
    if (state.message) {
      if (state.errors && Object.keys(state.errors).length > 0) {
        toast({ variant: 'destructive', title: 'Error', description: state.message });
      } else {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
      }
    }
  }, [state, toast, setIsOpen]);

  React.useEffect(() => {
    setHireDate(employee.hireDate ? parseISO(employee.hireDate) : undefined)
  }, [employee]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Employee</DialogTitle>
          <DialogDescription>Update the employee's information.</DialogDescription>
        </DialogHeader>
        <form action={dispatch} className="grid gap-4 py-4">
          <Input id="id" name="id" type="hidden" value={employee.id} />
          
          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input id="name" name="name" defaultValue={employee.name} />
            {state.errors?.name && <p className="text-red-500 text-xs">{state.errors.name[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" defaultValue={employee.email} />
            {state.errors?.email && <p className="text-red-500 text-xs">{state.errors.email[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" name="phone" type="tel" defaultValue={employee.phone} />
            {state.errors?.phone && <p className="text-red-500 text-xs">{state.errors.phone[0]}</p>}
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="positionId">Position</Label>
            <Select name="positionId" defaultValue={employee.positionId}>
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


          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button type="submit">Save Changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
