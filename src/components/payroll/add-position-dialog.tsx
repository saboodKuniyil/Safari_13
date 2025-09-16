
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
import { PlusCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createPosition, getNextPositionId } from '@/app/payroll/positions/actions';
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

export function AddPositionDialog() {
  const [state, dispatch] = useActionState(createPosition, initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const [nextId, setNextId] = React.useState('');
  const [departmentValue, setDepartmentValue] = React.useState('');
  const [customDepartment, setCustomDepartment] = React.useState('');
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
        setDepartmentValue('');
        setCustomDepartment('');
      }
    }
  }, [state, toast]);

  React.useEffect(() => {
    if (isOpen) {
      getNextPositionId().then(setNextId);
    }
  }, [isOpen]);

  const finalDepartmentValue = departmentValue === 'Custom' ? customDepartment : departmentValue;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Position
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Position</DialogTitle>
          <DialogDescription>Fill in the details for the new job position.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch} className="grid gap-4 py-4">
          <Input id="id" name="id" type="hidden" value={nextId} />
          <input type="hidden" name="department" value={finalDepartmentValue} />
          
          <div className="space-y-2">
            <Label htmlFor="title">Position Title</Label>
            <Input id="title" name="title" />
            {state.errors?.title && <p className="text-red-500 text-xs">{state.errors.title[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="department-select">Department</Label>
            <Select onValueChange={setDepartmentValue}>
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
            <Select name="section">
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
            <Input id="baseSalary" name="baseSalary" type="number" step="0.01" />
            {state.errors?.baseSalary && <p className="text-red-500 text-xs">{state.errors.baseSalary[0]}</p>}
          </div>

          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button type="submit">Create Position</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
