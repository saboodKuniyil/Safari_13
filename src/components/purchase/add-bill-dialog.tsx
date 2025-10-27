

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
import { CalendarIcon, PlusCircle, Plus, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import type { Vendor, Product, PurchaseOrder, BillItem, Account } from '@/lib/db';
import { useModules } from '@/context/modules-context';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, addDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { getNextBillId, createBillFromPO } from '@/app/purchase/bills/actions';
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from '../ui/table';

const initialState = { message: '', errors: [], billId: '' };

interface AddBillDialogProps {
    vendors: Vendor[];
    products: Product[];
    purchaseOrders: PurchaseOrder[];
    accounts: Account[];
}

export function AddBillDialog({ vendors, products, purchaseOrders, accounts }: AddBillDialogProps) {
  const [state, dispatch] = useActionState(createBillFromPO, initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const [nextId, setNextId] = React.useState('');
  const [billDate, setBillDate] = React.useState<Date | undefined>(new Date());
  const [dueDate, setDueDate] = React.useState<Date | undefined>(addDays(new Date(), 30));
  const [items, setItems] = React.useState<BillItem[]>([]);
  const [totalAmount, setTotalAmount] = React.useState(0);
  const [selectedPO, setSelectedPO] = React.useState<string | null>(null);
  
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const { currency } = useModules();

  const availablePurchaseOrders = React.useMemo(() => {
    return purchaseOrders.filter(po => po.status === 'approved' || po.status === 'ordered');
  }, [purchaseOrders]);
  
  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const resetForm = React.useCallback(() => {
    formRef.current?.reset();
    setBillDate(new Date());
    setDueDate(addDays(new Date(), 30));
    setItems([]);
    setSelectedPO(null);
  }, []);

  React.useEffect(() => {
    if (state.message) {
      if (state.errors && state.errors.length > 0) {
        const errorMessages = state.errors.map(e => e.message).join('\n');
        toast({ variant: 'destructive', title: 'Error', description: errorMessages });
      } else if (state.billId) {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
        resetForm();
      } else {
        toast({ variant: 'destructive', title: 'Error', description: state.message });
      }
    }
  }, [state, toast, resetForm]);


  React.useEffect(() => {
    if (isOpen) {
      getNextBillId().then(setNextId);
    }
  }, [isOpen]);
  
  React.useEffect(() => {
    const total = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    setTotalAmount(total);
  }, [items]);
  
  React.useEffect(() => {
    if (selectedPO) {
        const po = purchaseOrders.find(p => p.id === selectedPO);
        if(po) {
            const billItems: BillItem[] = po.items.map(item => {
                const product = products.find(p => p.id === item.productId);
                return {
                    productId: item.productId,
                    name: product?.name || 'Unknown Product',
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    unit: item.unit,
                }
            });
            setItems(billItems);
        }
    } else {
        setItems([]);
    }
  }, [selectedPO, purchaseOrders, products]);
  
  const findError = (field: string) => state.errors?.find(e => e.path.includes(field))?.message;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">
          <PlusCircle className="mr-2 h-4 w-4" />
          New from PO
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Create Bill from Purchase Order</DialogTitle>
          <DialogDescription>Select a PO to automatically populate bill details.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
            <input type="hidden" name="id" value={nextId} />
            <input type="hidden" name="billDate" value={billDate?.toISOString() ?? ''} />
            <input type="hidden" name="dueDate" value={dueDate?.toISOString() ?? ''} />
            <input type="hidden" name="items" value={JSON.stringify(items)} />
            <input type="hidden" name="totalAmount" value={totalAmount} />
            <input type="hidden" name="purchaseOrderId" value={selectedPO ?? ''} />
            <input type="hidden" name="vendorId" value={purchaseOrders.find(p => p.id === selectedPO)?.vendorId ?? ''} />

            <ScrollArea className="h-[70vh] pr-4">
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Bill #</Label><Input value={nextId} readOnly className="bg-muted" /></div>
                     <div className="space-y-2">
                        <Label>Link to Purchase Order</Label>
                        <Select onValueChange={setSelectedPO}>
                            <SelectTrigger><SelectValue placeholder="Select an approved PO" /></SelectTrigger>
                            <SelectContent>
                                {availablePurchaseOrders.map(p => <SelectItem key={p.id} value={p.id}>{p.id} ({vendors.find(v=>v.id===p.vendorId)?.name})</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Bill Date</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !billDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{billDate ? format(billDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={billDate} onSelect={setBillDate} initialFocus /></PopoverContent></Popover>{findError('billDate') && <p className="text-red-500 text-xs">{findError('billDate')}</p>}</div>
                    <div className="space-y-2"><Label>Due Date</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !dueDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{dueDate ? format(dueDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dueDate} onSelect={setDueDate} initialFocus /></PopoverContent></Popover>{findError('dueDate') && <p className="text-red-500 text-xs">{findError('dueDate')}</p>}</div>
                </div>
                <div className="space-y-2">
                    <Label>Items</Label>
                    <div className="rounded-md border p-2">
                        <Table>
                            <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="w-32 text-right">Quantity</TableHead><TableHead className="w-40 text-right">Unit Price</TableHead><TableHead className="w-40 text-right">Total</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {items.map((item, index) => (
                                    <TableRow key={index}>
                                        <TableCell>{item.name}</TableCell>
                                        <TableCell className="text-right">{item.quantity} {item.unit}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                                        <TableCell className="text-right font-medium">{formatCurrency(item.quantity * item.unitPrice)}</TableCell>
                                    </TableRow>
                                ))}
                                {items.length === 0 && <TableRow><TableCell colSpan={4} className="h-24 text-center">Select a PO to see items.</TableCell></TableRow>}
                            </TableBody>
                        </Table>
                    </div>
                </div>
                <div className="flex justify-end pt-2"><div className="w-64 space-y-2"><div className="flex justify-between font-bold text-lg border-t pt-2"><span>Total Amount:</span><span>{formatCurrency(totalAmount)}</span></div></div></div>
                <div className="space-y-2"><Label htmlFor="notes">Notes (Optional)</Label><Textarea id="notes" name="notes" placeholder="Add any notes for this bill..." /></div>
            </div>
            </ScrollArea>
            <DialogFooter className="mt-4">
                <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                <Button type="submit" disabled={!selectedPO}>Create Bill from PO</Button>
            </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
