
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
import { updatePosition } from '@/app/settings/preferences/human-resources/actions';
import type { Position, Department } from '@/lib/db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { getDepartments } from '@/lib/db';

const initialState = { message: '', errors: {} };

interface EditPositionDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  position: Position;
}

export function EditPositionDialog({ isOpen, setIsOpen, position }: EditPositionDialogProps) {
  const [state, dispatch] = useActionState(updatePosition, initialState);
  const { toast } = useToast();
  const [departments, setDepartments] = React.useState<Department[]>([]);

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
    if (isOpen) {
        getDepartments().then(setDepartments);
    }
  }, [isOpen]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Position</DialogTitle>
          <DialogDescription>Update the position's information.</DialogDescription>
        </DialogHeader>
        <form action={dispatch} className="grid gap-4 py-4">
          <input type="hidden" name="id" value={position.id} />
          
           <div className="space-y-2">
            <Label htmlFor="title">Position Title</Label>
            <Input id="title" name="title" defaultValue={position.title} />
            {state.errors?.title && <p className="text-red-500 text-xs">{state.errors.title[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="department">Department</Label>
            <Select name="department" defaultValue={position.department}>
                <SelectTrigger>
                    <SelectValue placeholder="Select a department" />
                </SelectTrigger>
                <SelectContent>
                    {departments.map(dep => (
                        <SelectItem key={dep.name} value={dep.name}>{dep.name}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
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
