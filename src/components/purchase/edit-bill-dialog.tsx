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
import { CalendarIcon, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import type { Vendor, Product, BillItem, Bill } from '@/lib/db';
import { useModules } from '@/context/modules-context';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { updateBill } from '@/app/purchase/bills/actions';
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from '../ui/table';

const initialState = { message: '', errors: [] };

interface EditBillDialogProps {
    bill: Bill;
    vendors: Vendor[];
    products: Product[];
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
}

export function EditBillDialog({ bill, vendors, products, isOpen, setIsOpen }: EditBillDialogProps) {
  const [state, dispatch] = useActionState(updateBill, initialState);
  const [billDate, setBillDate] = React.useState<Date | undefined>(parseISO(bill.billDate));
  const [dueDate, setDueDate] = React.useState<Date | undefined>(parseISO(bill.dueDate));
  const [items, setItems] = React.useState<BillItem[]>(bill.items);
  const [totalAmount, setTotalAmount] = React.useState(bill.totalAmount);
  
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const { currency } = useModules();
  
  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);
  
  React.useEffect(() => {
    if (state.message) {
      if (state.errors && state.errors.length > 0) {
        const errorMessages = state.errors.map(e => e.message).join('\n');
        toast({ variant: 'destructive', title: 'Error', description: errorMessages });
      } else {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
      }
    }
  }, [state, toast, setIsOpen]);
  
  React.useEffect(() => {
    setBillDate(parseISO(bill.billDate));
    setDueDate(parseISO(bill.dueDate));
    setItems(bill.items);
  }, [bill]);

  React.useEffect(() => {
    const total = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    setTotalAmount(total);
  }, [items]);
  
  const handleItemChange = (index: number, field: 'quantity' | 'unitPrice', value: number) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  }

  const findError = (field: string) => state.errors?.find(e => e.path.includes(field))?.message;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Edit Bill #{bill.id}</DialogTitle>
          <DialogDescription>Update the details for this bill.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
            <input type="hidden" name="id" value={bill.id} />
            <input type="hidden" name="billDate" value={billDate?.toISOString() ?? ''} />
            <input type="hidden" name="dueDate" value={dueDate?.toISOString() ?? ''} />
            <input type="hidden" name="items" value={JSON.stringify(items)} />
            <input type="hidden" name="totalAmount" value={totalAmount} />
            <input type="hidden" name="vendorId" value={bill.vendorId} />
            <input type="hidden" name="purchaseOrderId" value={bill.purchaseOrderId ?? ''} />

            <ScrollArea className="h-[70vh] pr-4">
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Vendor</Label><Input value={vendors.find(v => v.id === bill.vendorId)?.name} readOnly className="bg-muted" /></div>
                    <div className="space-y-2"><Label>PO #</Label><Input value={bill.purchaseOrderId || 'N/A'} readOnly className="bg-muted" /></div>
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
                                        <TableCell><Input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', Number(e.target.value))} className="text-right"/></TableCell>
                                        <TableCell><Input type="number" step="0.01" value={item.unitPrice} onChange={e => handleItemChange(index, 'unitPrice', Number(e.target.value))} className="text-right"/></TableCell>
                                        <TableCell className="text-right font-medium">{formatCurrency(item.quantity * item.unitPrice)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                     {findError('items') && <p className="text-red-500 text-xs">{findError('items')}</p>}
                </div>
                <div className="flex justify-end pt-2"><div className="w-64 space-y-2"><div className="flex justify-between font-bold text-lg border-t pt-2"><span>Total Amount:</span><span>{formatCurrency(totalAmount)}</span></div></div></div>
                <div className="space-y-2"><Label htmlFor="notes">Notes (Optional)</Label><Textarea id="notes" name="notes" defaultValue={bill.notes || ''} placeholder="Add any notes for this bill..." /></div>
            </div>
            </ScrollArea>
            <DialogFooter>
                <DialogClose asChild><Button variant="outline" type="button">Cancel</Button></DialogClose>
                <Button type="submit">Save Changes</Button>
            </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
