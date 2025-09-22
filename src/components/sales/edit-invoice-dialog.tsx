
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
import type { Invoice, InvoiceItem } from '@/lib/db';
import { useModules } from '@/context/modules-context';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { updateInvoice } from '@/app/sales/invoices/actions';
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from '../ui/table';

const initialState = { message: '', errors: {} };

interface EditInvoiceDialogProps {
    invoice: Invoice;
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
}

export function EditInvoiceDialog({ invoice, isOpen, setIsOpen }: EditInvoiceDialogProps) {
  const [state, dispatch] = useActionState(updateInvoice, initialState);
  const [invoiceDate, setInvoiceDate] = React.useState<Date | undefined>(parseISO(invoice.invoiceDate));
  const [dueDate, setDueDate] = React.useState<Date | undefined>(parseISO(invoice.dueDate));
  const [items, setItems] = React.useState<InvoiceItem[]>(invoice.items);
  const [totalAmount, setTotalAmount] = React.useState(invoice.totalAmount);
  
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
      if (state.errors) {
        const errorMessages = state.errors;
        toast({ variant: 'destructive', title: 'Error', description: JSON.stringify(errorMessages) });
      } else {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
      }
    }
  }, [state, toast, setIsOpen]);
  
  React.useEffect(() => {
    setInvoiceDate(parseISO(invoice.invoiceDate));
    setDueDate(parseISO(invoice.dueDate));
    setItems(invoice.items);
  }, [invoice]);

  React.useEffect(() => {
    const total = items.reduce((sum, item) => sum + (item.quantity * item.rate), 0);
    setTotalAmount(total);
  }, [items]);
  
  const handleItemChange = (index: number, field: 'quantity' | 'rate', value: number) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Edit Invoice #{invoice.id}</DialogTitle>
          <DialogDescription>Update the details for this invoice.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={(formData) => {
             const updatedInvoice: Invoice = {
                ...invoice,
                invoiceDate: format(invoiceDate!, 'yyyy-MM-dd'),
                dueDate: format(dueDate!, 'yyyy-MM-dd'),
                items,
                totalAmount,
                title: formData.get('title') as string,
            };
            dispatch(updatedInvoice);
        }}>
            <ScrollArea className="h-[70vh] pr-4">
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Customer</Label><Input value={invoice.customer} readOnly className="bg-muted" /></div>
                    <div className="space-y-2"><Label>Title</Label><Input name="title" defaultValue={invoice.title} /></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Invoice Date</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !invoiceDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{invoiceDate ? format(invoiceDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={invoiceDate} onSelect={setInvoiceDate} initialFocus /></PopoverContent></Popover></div>
                    <div className="space-y-2"><Label>Due Date</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !dueDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{dueDate ? format(dueDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dueDate} onSelect={setDueDate} initialFocus /></PopoverContent></Popover></div>
                </div>
                <div className="space-y-2">
                    <Label>Items</Label>
                    <div className="rounded-md border p-2">
                        <Table>
                            <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="w-32 text-right">Quantity</TableHead><TableHead className="w-40 text-right">Rate</TableHead><TableHead className="w-40 text-right">Total</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {items.map((item, index) => (
                                    <TableRow key={index}>
                                        <TableCell>{item.name}</TableCell>
                                        <TableCell><Input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', Number(e.target.value))} className="text-right"/></TableCell>
                                        <TableCell><Input type="number" step="0.01" value={item.rate} onChange={e => handleItemChange(index, 'rate', Number(e.target.value))} className="text-right"/></TableCell>
                                        <TableCell className="text-right font-medium">{formatCurrency(item.quantity * item.rate)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </div>
                <div className="flex justify-end pt-2"><div className="w-64 space-y-2"><div className="flex justify-between font-bold text-lg border-t pt-2"><span>Total Amount:</span><span>{formatCurrency(totalAmount)}</span></div></div></div>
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
