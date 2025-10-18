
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
import { CalendarIcon, Plus, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import type { Vendor, Product, PurchaseOrderItem, PurchaseOrder } from '@/lib/db';
import { useModules } from '@/context/modules-context';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { updatePurchaseOrder } from '@/app/purchase/orders/actions';
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from '../ui/table';

const initialState = { message: '', errors: [] };

interface EditPurchaseOrderDialogProps {
    orderToEdit: PurchaseOrder;
    vendors: Vendor[];
    products: Product[];
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
}

export function EditPurchaseOrderDialog({ orderToEdit, vendors, products, isOpen, setIsOpen }: EditPurchaseOrderDialogProps) {
  const [state, dispatch] = useActionState(updatePurchaseOrder, initialState);
  const [orderDate, setOrderDate] = React.useState<Date | undefined>(parseISO(orderToEdit.orderDate));
  const [expectedDeliveryDate, setExpectedDeliveryDate] = React.useState<Date | undefined>(parseISO(orderToEdit.expectedDeliveryDate));
  const [items, setItems] = React.useState<PurchaseOrderItem[]>(orderToEdit.items);
  const [totalAmount, setTotalAmount] = React.useState(orderToEdit.totalAmount);
  
  const [selectedProduct, setSelectedProduct] = React.useState('');
  const [productQuantity, setProductQuantity] = React.useState(1);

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
    setItems(orderToEdit.items);
    setOrderDate(parseISO(orderToEdit.orderDate));
    setExpectedDeliveryDate(parseISO(orderToEdit.expectedDeliveryDate));
  }, [orderToEdit, isOpen]);

  React.useEffect(() => {
    const total = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    setTotalAmount(total);
  }, [items]);
  
  const handleAddProduct = () => {
    const product = products.find(p => p.id === selectedProduct);
    if (!product || productQuantity <= 0) return;
    
    const existingItemIndex = items.findIndex(item => item.productId === product.id);
    if (existingItemIndex > -1) {
        const newItems = [...items];
        newItems[existingItemIndex].quantity += productQuantity;
        setItems(newItems);
    } else {
        const newItem: PurchaseOrderItem = {
            productId: product.id,
            name: product.name,
            quantity: productQuantity,
            unitPrice: product.purchasePrice,
            unit: product.unit,
        };
        setItems([...items, newItem]);
    }
    
    setSelectedProduct('');
    setProductQuantity(1);
  };
  
  const handleRemoveItem = (productId: string) => {
    setItems(items.filter(item => item.productId !== productId));
  };
  
  const handleItemChange = (index: number, field: 'quantity' | 'unitPrice', value: number) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const findError = (field: string) => state.errors?.find(e => e.path.includes(field))?.message;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Edit Purchase Order #{orderToEdit.id}</DialogTitle>
          <DialogDescription>Update the details for this purchase order.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
            <input type="hidden" name="id" value={orderToEdit.id} />
            <input type="hidden" name="vendorId" value={orderToEdit.vendorId} />
            <input type="hidden" name="status" value={orderToEdit.status} />
            <input type="hidden" name="orderDate" value={orderDate?.toISOString() ?? ''} />
            <input type="hidden" name="expectedDeliveryDate" value={expectedDeliveryDate?.toISOString() ?? ''} />
            <input type="hidden" name="items" value={JSON.stringify(items)} />
            <input type="hidden" name="totalAmount" value={totalAmount} />
            
            <ScrollArea className="h-[70vh] pr-4">
            <div className="grid gap-4 py-4">
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Vendor</Label><Input value={vendors.find(v => v.id === orderToEdit.vendorId)?.name} readOnly className="bg-muted" /></div>
                    <div className="space-y-2"><Label>PO Number</Label><Input value={orderToEdit.id} readOnly className="bg-muted" /></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Order Date</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !orderDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{orderDate ? format(orderDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={orderDate} onSelect={setOrderDate} initialFocus /></PopoverContent></Popover></div>
                    <div className="space-y-2"><Label>Expected Delivery</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !expectedDeliveryDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{expectedDeliveryDate ? format(expectedDeliveryDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={expectedDeliveryDate} onSelect={setExpectedDeliveryDate} initialFocus /></PopoverContent></Popover></div>
                </div>
                <div className="space-y-2">
                    <Label>Items</Label>
                    <div className="rounded-md border p-2">
                        <Table>
                            <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="w-32 text-right">Quantity</TableHead><TableHead className="w-40 text-right">Unit Price</TableHead><TableHead className="w-40 text-right">Total</TableHead><TableHead className="w-12"></TableHead></TableRow></TableHeader>
                            <TableBody>
                                {items.map((item, index) => (
                                    <TableRow key={index}><TableCell>{item.name}</TableCell><TableCell><Input type="number" value={item.quantity} onChange={(e) => handleItemChange(index, 'quantity', Number(e.target.value))} className="text-right"/></TableCell><TableCell><Input type="number" step="0.01" value={item.unitPrice} onChange={(e) => handleItemChange(index, 'unitPrice', Number(e.target.value))} className="text-right"/></TableCell><TableCell className="text-right font-medium">{formatCurrency(item.quantity * item.unitPrice)}</TableCell><TableCell><Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveItem(item.productId)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell></TableRow>
                                ))}
                                <TableRow>
                                    <TableCell colSpan={2}>
                                         <Select onValueChange={setSelectedProduct} value={selectedProduct}><SelectTrigger><SelectValue placeholder="Select a product to add..."/></SelectTrigger><SelectContent>{products.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select>
                                    </TableCell>
                                    <TableCell>
                                        <Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} min="1" />
                                    </TableCell>
                                    <TableCell colSpan={2} className="text-right">
                                        <Button type="button" onClick={handleAddProduct} size="sm"><Plus className="h-4 w-4 mr-2"/>Add Item</Button>
                                    </TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    </div>
                </div>
                <div className="flex justify-end pt-2"><div className="w-64 space-y-2"><div className="flex justify-between font-bold text-lg border-t pt-2"><span>Total Amount:</span><span>{formatCurrency(totalAmount)}</span></div></div></div>
                <div className="space-y-2"><Label htmlFor="notes">Notes (Optional)</Label><Textarea id="notes" name="notes" defaultValue={orderToEdit.notes || ''} placeholder="Add any notes for this purchase order..." /></div>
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
