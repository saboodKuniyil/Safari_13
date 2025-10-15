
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
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import type { Account } from '@/lib/db';
import { updateAccount } from '@/app/accounting/chart-of-accounts/actions';

const initialState = { message: '', errors: {} };

const accountTypes = [
    'Fixed Assets', 
    'Current Assets', 
    'Bank',
    'Cash',
    'Inventory',
    'Long term liabilities', 
    'Current Liability', 
    'Equity', 
    'Income', 
    'Indirect income', 
    'Expense', 
    'Cost of Goods Sold'
];

interface EditAccountDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  account: Account;
}

export function EditAccountDialog({ isOpen, setIsOpen, account }: EditAccountDialogProps) {
  const [state, dispatch] = useActionState(updateAccount, initialState);
  const { toast } = useToast();
  const [selectedType, setSelectedType] = React.useState(account.type);
  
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
    setSelectedType(account.type);
  }, [account]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Account</DialogTitle>
          <DialogDescription>Update the details for this account.</DialogDescription>
        </DialogHeader>
        <form action={dispatch} className="grid gap-4 py-4">
          <Input id="id" name="id" type="hidden" value={account.id} />
          
          <div className="space-y-2">
            <Label htmlFor="type">Account Type</Label>
            <Select name="type" defaultValue={account.type} onValueChange={setSelectedType}>
              <SelectTrigger>
                <SelectValue placeholder="Select an account type" />
              </SelectTrigger>
              <SelectContent>
                {accountTypes.map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {state.errors?.type && <p className="text-red-500 text-xs">{state.errors.type[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Account Name</Label>
            <Input id="name" name="name" defaultValue={account.name} />
            {state.errors?.name && <p className="text-red-500 text-xs">{state.errors.name[0]}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="id-display">Account Code</Label>
            <Input id="id-display" value={account.id} readOnly className="bg-muted" />
          </div>

          {selectedType === 'Bank' && (
            <>
              <div className="space-y-2">
                <Label htmlFor="bankName">Bank Name</Label>
                <Input id="bankName" name="bankName" defaultValue={account.bankName} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="accountNumber">Account Number</Label>
                <Input id="accountNumber" name="accountNumber" defaultValue={account.accountNumber} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="iban">IBAN</Label>
                <Input id="iban" name="iban" defaultValue={account.iban} />
              </div>
            </>
          )}

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" defaultValue={account.description} />
          </div>

          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
            <Button type="submit">Save Changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
