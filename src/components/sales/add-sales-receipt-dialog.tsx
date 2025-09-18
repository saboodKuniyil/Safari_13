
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
import { PlusCircle, Plus, Trash2, CalendarIcon } from 'lucide-react';
import { createSalesReceipt, getNextSalesReceiptId } from '@/app/sales/receipts/actions';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '../ui/scroll-area';
import { useModules } from '@/context/modules-context';
import type { Product, Customer } from '@/lib/db';
import type { SalesReceiptItem } from '@/lib/db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Textarea } from '../ui/textarea';

const initialState = { message: '', errors: {} };

interface AddSalesReceiptDialogProps {
    products: Product[];
    customers: Customer[];
}

export function AddSalesReceiptDialog({ products, customers }: AddSalesReceiptDialogProps) {
    const [state, dispatch] = useActionState(createSalesReceipt, initialState);
    const [isOpen, setIsOpen] = React.useState(false);
    const [nextId, setNextId] = React.useState('');
    const [items, setItems] = React.useState<SalesReceiptItem[]>([]);
    const [totalAmount, setTotalAmount] = React.useState(0);
    const [receiptDate, setReceiptDate] = React.useState<Date | undefined>(new Date());
    
    // State for adding a product item
    const [selectedProduct, setSelectedProduct] = React.useState<string>('');
    const [productQuantity, setProductQuantity] = React.useState(1);
    
    // State for adding an ad-hoc item
    const [adhocName, setAdhocName] = React.useState('');
    const [adhocQuantity, setAdhocQuantity] = React.useState(1);
    const [adhocRate, setAdhocRate] = React.useState(0);
    
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);
    const { currency } = useModules();

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    const resetForm = React.useCallback(() => {
        formRef.current?.reset();
        setItems([]);
        setReceiptDate(new Date());
    }, []);

    React.useEffect(() => {
        if (state.message) {
            if (state.errors && Object.keys(state.errors).length > 0) {
                toast({ variant: 'destructive', title: 'Error', description: state.message });
            } else {
                toast({ title: 'Success', description: state.message });
                setIsOpen(false);
                resetForm();
            }
        }
    }, [state, toast, resetForm]);

    React.useEffect(() => {
        if (isOpen) {
            getNextSalesReceiptId().then(setNextId);
        }
    }, [isOpen]);

    React.useEffect(() => {
        const newTotal = items.reduce((acc, item) => acc + (item.rate * item.quantity), 0);
        setTotalAmount(newTotal);
    }, [items]);

    const handleAddItem = (item: SalesReceiptItem) => {
        setItems(prev => [...prev, item]);
    };
    
    const handleAddProduct = () => {
        const product = products.find(p => p.id === selectedProduct);
        if (!product || !selectedProduct) return;
        
        handleAddItem({
            id: product.id,
            name: product.name,
            quantity: productQuantity,
            rate: product.salesPrice,
            type: 'product',
        });
        setSelectedProduct('');
        setProductQuantity(1);
    };

    const handleAddAdhocItem = () => {
        if (!adhocName || adhocQuantity <= 0 || adhocRate < 0) return;
        handleAddItem({
            id: `adhoc-${Date.now()}`,
            name: adhocName,
            quantity: adhocQuantity,
            rate: adhocRate,
            type: 'adhoc',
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
            <DialogTrigger asChild>
                <Button>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    New Sales Receipt
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Create New Sales Receipt</DialogTitle>
                    <DialogDescription>Record a sale where payment is received immediately.</DialogDescription>
                </DialogHeader>
                <form ref={formRef} action={dispatch}>
                    <input type="hidden" name="id" value={nextId} />
                    <input type="hidden" name="items" value={JSON.stringify(items)} />
                    <input type="hidden" name="totalAmount" value={totalAmount} />
                    <input type="hidden" name="receiptDate" value={receiptDate?.toISOString() ?? ''} />
                    <ScrollArea className="h-[70vh] pr-4">
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Receipt ID</Label>
                                    <Input value={nextId} readOnly className="font-mono bg-muted" />
                                </div>
                                 <div className="space-y-2">
                                    <Label>Date</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !receiptDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{receiptDate ? format(receiptDate, 'PPP') : <span>Pick a date</span>}</Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={receiptDate} onSelect={setReceiptDate} initialFocus /></PopoverContent>
                                    </Popover>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="customerId">Customer</Label>
                                    <Select name="customerId"><SelectTrigger><SelectValue placeholder="Select a customer" /></SelectTrigger><SelectContent>{customers.map((c) => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}</SelectContent></Select>
                                    {state.errors?.customerId && <p className="text-red-500 text-xs">{state.errors.customerId[0]}</p>}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="paymentMethod">Payment Method</Label>
                                    <Select name="paymentMethod"><SelectTrigger><SelectValue placeholder="Select a payment method" /></SelectTrigger><SelectContent><SelectItem value="Cash">Cash</SelectItem><SelectItem value="Credit Card">Credit Card</SelectItem><SelectItem value="Bank Transfer">Bank Transfer</SelectItem></SelectContent></Select>
                                    {state.errors?.paymentMethod && <p className="text-red-500 text-xs">{state.errors.paymentMethod[0]}</p>}
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Items</Label>
                                <div className="rounded-md border p-2 space-y-2">
                                    {items.map(item => (
                                        <div key={item.id} className="flex items-center justify-between p-2 bg-muted/50 rounded-md">
                                            <span>{item.name}</span>
                                            <div className="flex items-center gap-4">
                                                <span>{item.quantity} x {formatCurrency(item.rate)} = {formatCurrency(item.quantity * item.rate)}</span>
                                                <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveItem(item.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                            </div>
                                        </div>
                                    ))}
                                    {items.length === 0 && <p className="text-sm text-center text-muted-foreground p-4">No items added.</p>}
                                </div>
                            </div>

                             <Tabs defaultValue="product" className="rounded-md border p-4">
                                <TabsList className="grid w-full grid-cols-2">
                                    <TabsTrigger value="product">Add Product</TabsTrigger>
                                    <TabsTrigger value="adhoc">Add Ad-hoc Item</TabsTrigger>
                                </TabsList>
                                <TabsContent value="product" className="pt-4">
                                    <div className="flex items-end gap-2">
                                        <div className="flex-1 space-y-1"><Label>Product</Label><Select onValueChange={setSelectedProduct}><SelectTrigger><SelectValue placeholder="Select a product" /></SelectTrigger><SelectContent>{products.map(p => <SelectItem key={p.id} value={p.id}>{p.name} ({formatCurrency(p.salesPrice)})</SelectItem>)}</SelectContent></Select></div>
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
                            {state.errors?.items && <p className="text-red-500 text-xs text-center pt-2">{state.errors.items[0]}</p>}

                             <div className="space-y-2">
                                <Label>Notes</Label>
                                <Textarea name="notes" placeholder="Optional notes for the receipt..." />
                            </div>

                            <div className="flex justify-end">
                                <div className="text-right space-y-1 p-4 rounded-md border w-64 bg-background">
                                    <div className="flex justify-between font-bold text-lg"><span>Total:</span><span>{formatCurrency(totalAmount)}</span></div>
                                </div>
                            </div>
                        </div>
                    </ScrollArea>
                    <DialogFooter>
                        <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                        <Button type="submit">Create Receipt</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
