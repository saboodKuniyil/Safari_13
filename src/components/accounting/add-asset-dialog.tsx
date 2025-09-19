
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
import { CalendarIcon, PlusCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { getNextAssetId, createAsset } from '@/app/accounting/assets/actions';
import type { Account, Vendor } from '@/lib/db';

const initialState = { message: '', errors: [] };

interface AddAssetDialogProps {
    accounts: Account[];
    vendors: Vendor[];
}

export function AddAssetDialog({ accounts, vendors }: AddAssetDialogProps) {
  const [state, dispatch] = useActionState(createAsset, initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const [nextId, setNextId] = React.useState('');
  const [purchaseDate, setPurchaseDate] = React.useState<Date | undefined>(new Date());

  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);

  const fixedAssetAccounts = React.useMemo(() => 
    accounts.filter(a => a.type === 'Fixed Assets' && !a.name.includes('Accumulated Depreciation')), 
    [accounts]
  );
  
  React.useEffect(() => {
    if (state.message) {
      if (state.errors && state.errors.length > 0) {
        const errorMessages = state.errors.map(e => e.message).join('\n');
        toast({ variant: 'destructive', title: 'Error', description: errorMessages });
      } else {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
        formRef.current?.reset();
        setPurchaseDate(new Date());
      }
    }
  }, [state, toast]);

  React.useEffect(() => {
    if (isOpen) {
      getNextAssetId().then(setNextId);
    }
  }, [isOpen]);

  const findError = (field: string) => state.errors?.find(e => e.path.includes(field))?.message;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Asset
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Register New Fixed Asset</DialogTitle>
          <DialogDescription>Fill in the details to add a new asset to the register.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
            <input type="hidden" name="id" value={nextId} />
            <input type="hidden" name="purchaseDate" value={purchaseDate?.toISOString() ?? ''} />
            <input type="hidden" name="depreciationMethod" value="straight-line" />
            
            <ScrollArea className="h-[60vh] p-1">
                <div className="grid gap-4 py-4 pr-4">
                    <div className="space-y-2">
                        <Label>Asset ID</Label>
                        <Input value={nextId} readOnly className="bg-muted" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="name">Asset Name</Label>
                        <Input id="name" name="name" />
                        {findError('name') && <p className="text-red-500 text-xs">{findError('name')}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label>Purchase Date</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !purchaseDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{purchaseDate ? format(purchaseDate, 'PPP') : <span>Pick a date</span>}</Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={purchaseDate} onSelect={setPurchaseDate} initialFocus /></PopoverContent>
                        </Popover>
                        {findError('purchaseDate') && <p className="text-red-500 text-xs">{findError('purchaseDate')}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="purchaseCost">Purchase Cost</Label>
                        <Input id="purchaseCost" name="purchaseCost" type="number" step="0.01" />
                        {findError('purchaseCost') && <p className="text-red-500 text-xs">{findError('purchaseCost')}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="assetAccountId">Asset Account</Label>
                        <Select name="assetAccountId">
                            <SelectTrigger><SelectValue placeholder="Select an account" /></SelectTrigger>
                            <SelectContent>
                                {fixedAssetAccounts.map(acc => <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>)}
                            </SelectContent>
                        </Select>
                        {findError('assetAccountId') && <p className="text-red-500 text-xs">{findError('assetAccountId')}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="usefulLife">Useful Life (Years)</Label>
                        <Input id="usefulLife" name="usefulLife" type="number" step="1" />
                        {findError('usefulLife') && <p className="text-red-500 text-xs">{findError('usefulLife')}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="salvageValue">Salvage Value</Label>
                        <Input id="salvageValue" name="salvageValue" type="number" step="0.01" defaultValue="0" />
                        {findError('salvageValue') && <p className="text-red-500 text-xs">{findError('salvageValue')}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="vendorId">Vendor (Optional)</Label>
                        <Select name="vendorId">
                            <SelectTrigger><SelectValue placeholder="Select a vendor" /></SelectTrigger>
                            <SelectContent>
                                {vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </ScrollArea>
            <DialogFooter className="mt-4">
                <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                <Button type="submit">Add Asset</Button>
            </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
