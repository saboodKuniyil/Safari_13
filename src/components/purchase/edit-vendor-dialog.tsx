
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
import { updateVendorAction } from '@/app/purchase/vendors/actions';
import { useToast } from '@/hooks/use-toast';
import type { Vendor } from '@/lib/db';
import { Textarea } from '../ui/textarea';
import { ScrollArea } from '../ui/scroll-area';

const initialState = { message: '', errors: {} };

interface EditVendorDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  vendor: Vendor;
}

export function EditVendorDialog({ isOpen, setIsOpen, vendor }: EditVendorDialogProps) {
  const [state, dispatch] = useActionState(updateVendorAction, initialState);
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

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit Vendor</DialogTitle>
          <DialogDescription>Update the vendor's details.</DialogDescription>
        </DialogHeader>
        <form action={dispatch}>
          <ScrollArea className="h-[60vh] pr-4">
            <div className="grid gap-4 py-4">
              <Input id="id" name="id" type="hidden" value={vendor.id} />
               <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input id="companyName" name="companyName" defaultValue={vendor.companyName} />
                  {state.errors?.companyName && <p className="text-red-500 text-xs">{state.errors.companyName[0]}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name">Contact Person</Label>
                  <Input id="name" name="name" defaultValue={vendor.name} />
                  {state.errors?.name && <p className="text-red-500 text-xs">{state.errors.name[0]}</p>}
                </div>
              </div>

               <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" defaultValue={vendor.email} />
                  {state.errors?.email && <p className="text-red-500 text-xs">{state.errors.email[0]}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" name="phone" type="tel" defaultValue={vendor.phone} />
                  {state.errors?.phone && <p className="text-red-500 text-xs">{state.errors.phone[0]}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="salesPerson">Sales Person</Label>
                <Input id="salesPerson" name="salesPerson" defaultValue={vendor.salesPerson} />
                {state.errors?.salesPerson && <p className="text-red-500 text-xs">{state.errors.salesPerson[0]}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Textarea id="address" name="address" defaultValue={vendor.address} />
                {state.errors?.address && <p className="text-red-500 text-xs">{state.errors.address[0]}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="trnNumber">TRN Number</Label>
                  <Input id="trnNumber" name="trnNumber" defaultValue={vendor.trnNumber} />
                  {state.errors?.trnNumber && <p className="text-red-500 text-xs">{state.errors.trnNumber[0]}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select name="status" defaultValue={vendor.status}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                  {state.errors?.status && <p className="text-red-500 text-xs">{state.errors.status[0]}</p>}
                </div>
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
