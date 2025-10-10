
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
import { CalendarIcon, Trash2, Plus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import type { Vendor, Product, BillItem, Bill, Invoice, InvoiceItem } from '@/lib/db';
import { useModules } from '@/context/modules-context';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { updateInvoice } from '@/app/sales/invoices/actions';
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from '../ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';

const initialState = { message: '', errors: {} };

interface EditInvoiceDialogProps {
    invoice: Invoice;
    products: Product[];
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
}

export function EditInvoiceDialog({ invoice, products, isOpen, setIsOpen }: EditInvoiceDialogProps) {
  const [state, dispatch] = useActionState(updateInvoice, initialState);
  const [invoiceDate, setInvoiceDate] = React.useState<Date | undefined>(parseISO(invoice.invoiceDate));
  const [dueDate, setDueDate] = React.useState<Date | undefined>(parseISO(invoice.dueDate));
  const [items, setItems] = React.useState<InvoiceItem[]>(invoice.items);
  const [totalAmount, setTotalAmount] = React.useState(invoice.totalAmount);
  
  const [selectedProduct, setSelectedProduct] = React.useState('');
  const [productQuantity, setProductQuantity] = React.useState(1);
  const [adhocName, setAdhocName] = React.useState('');
  const [adhocQuantity, setAdhocQuantity] = React.useState(1);
  const [adhocRate, setAdhocRate] = React.useState(0);
  
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const { currency } = useModules();
  
  const finishedGoods = React.useMemo(() => products.filter(p => p.type === 'Finished Good'), [products]);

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
  }, [invoice, isOpen]);

  React.useEffect(() => {
    const total = items.reduce((sum, item) => sum + (item.quantity * item.rate), 0);
    setTotalAmount(total);
  }, [items]);
  
  const handleItemChange = (index: number, field: 'quantity' | 'rate', value: number) => {
    const newItems = [...items];
    const item = { ...newItems[index] };
    item[field] = value;
    item.total = item.quantity * item.rate;
    newItems[index] = item;
    setItems(newItems);
  }

  const handleAddItem = (item: InvoiceItem) => {
    setItems(prev => [...prev, item]);
  };
  
  const handleAddProduct = () => {
    const product = products.find(p => p.id === selectedProduct);
    if (!product || !selectedProduct) return;
    
    handleAddItem({
        id: product.id,
        name: product.name,
        title: product.name,
        quantity: productQuantity,
        rate: product.salesPrice,
        type: 'product',
        total: productQuantity * product.salesPrice
    });
    setSelectedProduct('');
    setProductQuantity(1);
  };

  const handleAddAdhocItem = () => {
    if (!adhocName || adhocQuantity <= 0 || adhocRate < 0) return;
    handleAddItem({
        id: `adhoc-${Date.now()}`,
        name: adhocName,
        title: adhocName,
        quantity: adhocQuantity,
        rate: adhocRate,
        type: 'adhoc',
        total: adhocQuantity * adhocRate
    });
    setAdhocName('');
    setAdhocQuantity(1);
    setAdhocRate(0);
  };
  
  const handleRemoveItem = (itemId: string) => {
    setItems(items.filter(item => item.id !== itemId));
  };


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Edit Invoice #{invoice.id}</DialogTitle>
          <DialogDescription>Update the details for this invoice.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
            <input type="hidden" name="id" value={invoice.id} />
            <input type="hidden" name="title" value={invoice.title} />
            <input type="hidden" name="invoiceDate" value={invoiceDate?.toISOString() ?? ''} />
            <input type="hidden" name="dueDate" value={dueDate?.toISOString() ?? ''} />
            <input type="hidden" name="items" value={items.length > 0 ? JSON.stringify(items) : ''} />
            <input type="hidden" name="totalAmount" value={totalAmount} />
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
                            <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="w-32 text-right">Quantity</TableHead><TableHead className="w-40 text-right">Rate</TableHead><TableHead className="w-40 text-right">Total</TableHead><TableHead className="w-12"></TableHead></TableRow></TableHeader>
                            <TableBody>
                                {items.map((item, index) => (
                                    <TableRow key={item.id}>
                                        <TableCell>
                                            <p className="font-medium">{item.title || item.name}</p>
                                            <p className="text-xs text-muted-foreground">{item.description}</p>
                                        </TableCell>
                                        <TableCell><Input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', Number(e.target.value))} className="text-right"/></TableCell>
                                        <TableCell><Input type="number" step="0.01" value={item.rate} onChange={e => handleItemChange(index, 'rate', Number(e.target.value))} className="text-right"/></TableCell>
                                        <TableCell className="text-right font-medium">{formatCurrency(item.quantity * item.rate)}</TableCell>
                                        <TableCell><Button variant="ghost" size="icon" type="button" onClick={() => handleRemoveItem(item.id)}><Trash2 className="h-4 w-4 text-destructive"/></Button></TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                     <Tabs defaultValue="product" className="rounded-md border p-4 mt-2">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="product">Add Product</TabsTrigger>
                            <TabsTrigger value="adhoc">Add Ad-hoc Item</TabsTrigger>
                        </TabsList>
                        <TabsContent value="product" className="pt-4">
                            <div className="flex items-end gap-2">
                                <div className="flex-1 space-y-1"><Label>Product</Label><Select onValueChange={setSelectedProduct}><SelectTrigger><SelectValue placeholder="Select a product" /></SelectTrigger><SelectContent>{finishedGoods.map(p => <SelectItem key={p.id} value={p.id}>{p.name} ({formatCurrency(p.salesPrice)})</SelectItem>)}</SelectContent></Select></div>
                                <div className="space-y-1"><Label>Quantity</Label><Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} className="w-24" min="1" /></div>
                                <Button type="button" onClick={handleAddProduct}><Plus className="h-4 w-4 mr-2" />Add</Button>
                            </div>
                        </TabsContent>
                        <TabsContent value="adhoc" className="pt-4 space-y-2">
                            <div className="flex items-end gap-2">
                                <div className="flex-1 space-y-1"><Label>Item Name</Label><Input value={adhocName} onChange={e => setAdhocName(e.target.value)} /></div>
                                <div className="space-y-1"><Label>Quantity</Label><Input type="number" value={adhocQuantity} onChange={e => setAdhocQuantity(Number(e.target.value))} className="w-24" min="1" /></div>
                                <div className="space-y-1"><Label>Rate</Label><Input type="number" value={adhocRate} onChange={e => setAdhocRate(Number(e.target.value))} className="w-28" /></div>
                            </div>
                            <div className="flex justify-end">
                                <Button type="button" onClick={handleAddAdhocItem}><Plus className="h-4 w-4 mr-2" />Add</Button>
                            </div>
                        </TabsContent>
                    </Tabs>
                </div>
                <div className="flex justify-end pt-2"><div className="w-64 space-y-2"><div className="flex justify-between font-bold text-lg border-t pt-2"><span>Total Amount:</span><span>{formatCurrency(totalAmount)}</span></div></div></div>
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
