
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
import type { Product, SalesOrder, SalesOrderItem, Customer } from '@/lib/db';
import { useModules } from '@/context/modules-context';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { updateSalesOrder as updateDbSalesOrder, getCustomers } from '@/lib/db';
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from '../ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

const initialState = { message: '', errors: [] };

interface EditSalesOrderDialogProps {
    salesOrder: SalesOrder;
    products: Product[];
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
}

// Dummy action, since we handle submission manually
async function updateSalesOrderAction(prevState: any, formData: FormData): Promise<any> {
    return { message: 'This is a placeholder.' };
}

export function EditSalesOrderDialog({ salesOrder, products, isOpen, setIsOpen }: EditSalesOrderDialogProps) {
  const [state, dispatch] = useActionState(updateSalesOrderAction, initialState);
  const [orderDate, setOrderDate] = React.useState<Date | undefined>(parseISO(salesOrder.orderDate));
  const [completionDate, setCompletionDate] = React.useState<Date | undefined>(
    salesOrder.completionDate ? parseISO(salesOrder.completionDate) : undefined
  );
  const [items, setItems] = React.useState<SalesOrderItem[]>(salesOrder.items);
  const [title, setTitle] = React.useState(salesOrder.title);
  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = React.useState('');
  
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const { currency } = useModules();

  const totalCost = React.useMemo(() => items.reduce((sum, item) => sum + (item.quantity * item.rate), 0), [items]);

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);
  
  React.useEffect(() => {
    async function fetchCustomers() {
        if(isOpen) {
            const fetchedCustomers = await getCustomers();
            setCustomers(fetchedCustomers);
            const currentCustomer = fetchedCustomers.find(c => c.name === salesOrder.customer || c.displayName === salesOrder.customer);
            if(currentCustomer) {
                setSelectedCustomerId(currentCustomer.id);
            }
        }
    }
    fetchCustomers();
    setOrderDate(parseISO(salesOrder.orderDate));
    setCompletionDate(salesOrder.completionDate ? parseISO(salesOrder.completionDate) : undefined);
    setItems(salesOrder.items);
    setTitle(salesOrder.title);
  }, [salesOrder, isOpen]);

  const handleItemChange = (index: number, field: 'quantity' | 'rate', value: number) => {
    const newItems = [...items];
    const item = { ...newItems[index] };
    item[field] = value;
    item.total = item.quantity * item.rate;
    newItems[index] = item;
    setItems(newItems);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedCustomer = customers.find(c => c.id === selectedCustomerId);

    const updatedSalesOrder: SalesOrder = {
        ...salesOrder,
        title,
        customer: selectedCustomer?.displayName || selectedCustomer?.name || salesOrder.customer,
        orderDate: format(orderDate!, 'yyyy-MM-dd'),
        completionDate: completionDate ? format(completionDate, 'yyyy-MM-dd') : undefined,
        items,
        totalCost,
    };

    try {
        await updateDbSalesOrder(updatedSalesOrder);
        toast({ title: 'Success', description: 'Sales Order updated successfully.' });
        setIsOpen(false);
    } catch(error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to update Sales Order.' });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Edit Sales Order #{salesOrder.id}</DialogTitle>
          <DialogDescription>Update the details for this sales order.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} onSubmit={handleSubmit}>
            <ScrollArea className="h-[70vh] pr-4">
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>Customer</Label>
                        <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select a customer" />
                            </SelectTrigger>
                            <SelectContent>
                                {customers.map(c => (
                                    <SelectItem key={c.id} value={c.id}>
                                        {c.displayName || c.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2"><Label>Quotation #</Label><Input value={salesOrder.quotationId || 'N/A'} readOnly className="bg-muted" /></div>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="title">Title</Label>
                    <Input id="title" name="title" value={title} onChange={(e) => setTitle(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Order Date</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !orderDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{orderDate ? format(orderDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={orderDate} onSelect={setOrderDate} initialFocus /></PopoverContent></Popover></div>
                    <div className="space-y-2"><Label>Completion Date</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !completionDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{completionDate ? format(completionDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={completionDate} onSelect={setCompletionDate} initialFocus /></PopoverContent></Popover></div>
                </div>
                <div className="space-y-2">
                    <Label>Items</Label>
                    <div className="rounded-md border p-2">
                        <Table>
                            <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="w-32 text-right">Quantity</TableHead><TableHead className="w-40 text-right">Rate</TableHead><TableHead className="w-40 text-right">Total</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {items.map((item, index) => (
                                    <TableRow key={index}>
                                        <TableCell>{item.title}</TableCell>
                                        <TableCell><Input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', Number(e.target.value))} className="text-right"/></TableCell>
                                        <TableCell><Input type="number" step="0.01" value={item.rate} onChange={e => handleItemChange(index, 'rate', Number(e.target.value))} className="text-right"/></TableCell>
                                        <TableCell className="text-right font-medium">{formatCurrency(item.quantity * item.rate)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </div>
                <div className="flex justify-end pt-2"><div className="w-64 space-y-2"><div className="flex justify-between font-bold text-lg border-t pt-2"><span>Total Amount:</span><span>{formatCurrency(totalCost)}</span></div></div></div>
            </div>
            </ScrollArea>
            <DialogFooter>
                <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                <Button type="submit">Save Changes</Button>
            </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
