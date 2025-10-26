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
import { Trash2, Plus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Quotation, QuotationItem, Product, Customer } from '@/lib/db';
import { Textarea } from '../ui/textarea';
import { ScrollArea } from '../ui/scroll-area';
import { useModules } from '@/context/modules-context';
import { updateQuotationAction } from '@/app/sales/quotations/actions';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

const initialState = { message: '', errors: {} };

interface EditQuotationDialogProps {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    quotation: Quotation;
    products: Product[];
    customers: Customer[];
}

export function EditQuotationDialog({ isOpen, setIsOpen, quotation, products, customers }: EditQuotationDialogProps) {
  const [state, dispatch] = useActionState(updateQuotationAction, initialState);
  const { toast } = useToast();
  const [items, setItems] = React.useState<QuotationItem[]>(quotation.items || []);
  const [title, setTitle] = React.useState(quotation.title);
  const [customerName, setCustomerName] = React.useState(quotation.customer);
  const [customerId, setCustomerId] = React.useState('');
  const { currency } = useModules();

   React.useEffect(() => {
    const currentCustomer = customers.find(c => c.name === quotation.customer || c.displayName === quotation.customer);
    if (currentCustomer) {
        setCustomerId(currentCustomer.id);
    }
  }, [quotation.customer, customers]);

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
    setItems(quotation.items || []);
    setTitle(quotation.title);
    setCustomerName(quotation.customer);
     const currentCustomer = customers.find(c => c.name === quotation.customer || c.displayName === quotation.customer);
    if (currentCustomer) {
      setCustomerId(currentCustomer.id);
    }
  }, [quotation, customers]);
  
   const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const handleItemChange = (index: number, field: keyof QuotationItem, value: string | number) => {
    const newItems = [...items];
    const updatedValue = typeof value === 'string' && (field === 'quantity' || field === 'rate') ? parseFloat(value) || 0 : value;
    (newItems[index] as any)[field] = updatedValue;
    newItems[index].total = newItems[index].quantity * newItems[index].rate;
    setItems(newItems);
  };

  const handleAddItem = () => {
    setItems([...items, { id: `new-${Date.now()}`, title: '', description: '', quantity: 1, rate: 0, total: 0 }]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };
  
  const totalCost = items.reduce((acc, item) => acc + item.total, 0);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Edit Quotation</DialogTitle>
          <DialogDescription>Update the details for quotation #{quotation.id}.</DialogDescription>
        </DialogHeader>
        <form action={dispatch} className="space-y-4">
            <input type="hidden" name="id" value={quotation.id} />
            <input type="hidden" name="items" value={JSON.stringify(items)} />
            <input type="hidden" name="customer" value={customerName} />

            <ScrollArea className="h-[70vh] pr-4">
                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="title">Title</Label>
                        <Input id="title" name="title" value={title} onChange={(e) => setTitle(e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="customer">Customer</Label>
                         <Select value={customerId} onValueChange={setCustomerId}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {customers.map(c => <SelectItem key={c.id} value={c.id}>{c.displayName || c.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Items</Label>
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader><TableRow><TableHead>Item</TableHead><TableHead className="w-24">Qty</TableHead><TableHead className="w-32">Rate</TableHead><TableHead className="w-32 text-right">Total</TableHead><TableHead className="w-12"></TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {items.map((item, index) => (
                                        <TableRow key={index}>
                                            <TableCell>
                                                <Input value={item.title} onChange={e => handleItemChange(index, 'title', e.target.value)} />
                                            </TableCell>
                                            <TableCell><Input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', Number(e.target.value))} /></TableCell>
                                            <TableCell><Input type="number" value={item.rate} onChange={e => handleItemChange(index, 'rate', Number(e.target.value))} /></TableCell>
                                            <TableCell className="text-right font-medium">{formatCurrency(item.total)}</TableCell>
                                            <TableCell><Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveItem(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                         <Button type="button" variant="outline" size="sm" onClick={handleAddItem}><Plus className="h-4 w-4 mr-2" /> Add Item</Button>
                    </div>

                    <div className="flex justify-end font-bold text-lg">
                        Total: {formatCurrency(totalCost)}
                    </div>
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
