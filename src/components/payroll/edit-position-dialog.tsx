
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
import { useToast } from '@/hooks/use-toast';
import { updatePosition } from '@/app/payroll/positions/actions';
import type { Position } from '@/lib/db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

const initialState = { message: '', errors: {} };

const departments = [
  "Administration",
  "Finance",
  "Human Resources",
  "IT",
  "Labour",
  "Management",
  "Operations",
  "Sales",
  "Marketing"
];

interface EditPositionDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  position: Position;
}

export function EditPositionDialog({ isOpen, setIsOpen, position }: EditPositionDialogProps) {
  const [state, dispatch] = useActionState(updatePosition, initialState);
  const { toast } = useToast();

  const isCustomDepartment = !departments.includes(position.department);
  const [departmentValue, setDepartmentValue] = React.useState(isCustomDepartment ? 'Custom' : position.department);
  const [customDepartment, setCustomDepartment] = React.useState(isCustomDepartment ? position.department : '');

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
    const isCustom = !departments.includes(position.department);
    setDepartmentValue(isCustom ? 'Custom' : position.department);
    setCustomDepartment(isCustom ? position.department : '');
  }, [position]);

  const finalDepartmentValue = departmentValue === 'Custom' ? customDepartment : departmentValue;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Position</DialogTitle>
          <DialogDescription>Update the position's information.</DialogDescription>
        </DialogHeader>
        <form action={dispatch} className="grid gap-4 py-4">
          <Input id="id" name="id" type="hidden" value={position.id} />
          <input type="hidden" name="department" value={finalDepartmentValue} />
          
           <div className="space-y-2">
            <Label htmlFor="title">Position Title</Label>
            <Input id="title" name="title" defaultValue={position.title} />
            {state.errors?.title && <p className="text-red-500 text-xs">{state.errors.title[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="department-select">Department</Label>
            <Select value={departmentValue} onValueChange={setDepartmentValue}>
                <SelectTrigger id="department-select">
                    <SelectValue placeholder="Select a department" />
                </SelectTrigger>
                <SelectContent>
                    {departments.map(dep => (
                        <SelectItem key={dep} value={dep}>{dep}</SelectItem>
                    ))}
                    <SelectItem value="Custom">Custom...</SelectItem>
                </SelectContent>
            </Select>
            {departmentValue === 'Custom' && (
                <Input
                    placeholder="Enter custom department"
                    value={customDepartment}
                    onChange={(e) => setCustomDepartment(e.target.value)}
                    className="mt-2"
                />
            )}
            {state.errors?.department && <p className="text-red-500 text-xs">{state.errors.department[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="section">Section</Label>
             <Select name="section" defaultValue={position.section}>
                <SelectTrigger>
                    <SelectValue placeholder="Select a section" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="Administration">Administration</SelectItem>
                    <SelectItem value="Labour">Labour</SelectItem>
                </SelectContent>
            </Select>
            {state.errors?.section && <p className="text-red-500 text-xs">{state.errors.section[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="baseSalary">Base Salary</Label>
            <Input id="baseSalary" name="baseSalary" type="number" step="0.01" defaultValue={position.baseSalary} />
            {state.errors?.baseSalary && <p className="text-red-500 text-xs">{state.errors.baseSalary[0]}</p>}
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
