
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, CalendarIcon } from 'lucide-react';
import { createManualSalesOrder, getNextSalesOrderId } from '@/app/sales/sales-orders/actions';
import { useToast } from '@/hooks/use-toast';
import { useModules } from '@/context/modules-context';
import type { SalesOrderItem, Product, Customer } from '@/lib/db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../ui/card';
import { Textarea } from '../ui/textarea';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, addDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';

const initialState = { message: '', errors: {}, salesOrderId: '' };

function SubmitButton() {
    return <Button type="submit">Create Sales Order</Button>;
}

interface CreateManualSalesOrderFormProps {
    customers: Customer[];
    products: Product[];
}

export function CreateManualSalesOrderForm({ customers, products }: CreateManualSalesOrderFormProps) {
    const [state, dispatch] = useActionState(createManualSalesOrder, initialState);
    const [nextId, setNextId] = React.useState('');
    const [items, setItems] = React.useState<SalesOrderItem[]>([]);
    const [totalCost, setTotalCost] = React.useState(0);
    const [orderDate, setOrderDate] = React.useState<Date | undefined>(new Date());
    const [completionDate, setCompletionDate] = React.useState<Date | undefined>();
    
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
    const router = useRouter();
    
    const finishedGoods = React.useMemo(() => products.filter(p => p.type === 'Finished Good'), [products]);

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    React.useEffect(() => {
        if (state.message) {
            if (state.errors && Object.keys(state.errors).length > 0) {
                toast({ variant: 'destructive', title: 'Error', description: state.message });
            } else if (state.message) {
                toast({ title: 'Success', description: state.message });
                if (state.salesOrderId) {
                    router.push(`/sales/sales-orders`);
                }
            }
        }
    }, [state, toast, router]);

    React.useEffect(() => {
        getNextSalesOrderId().then(setNextId);
    }, []);

    React.useEffect(() => {
        const newTotal = items.reduce((acc, item) => acc + (item.quantity * item.rate), 0);
        setTotalCost(newTotal);
    }, [items]);

    const handleAddItem = (item: SalesOrderItem) => {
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
            total: productQuantity * product.salesPrice,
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
            total: adhocQuantity * adhocRate,
        });
        setAdhocName('');
        setAdhocQuantity(1);
        setAdhocRate(0);
    };
    
    const handleRemoveItem = (itemId: string) => {
        setItems(items.filter(item => item.id !== itemId));
    };

    return (
        <form ref={formRef} action={dispatch}>
            <Card>
                <CardHeader>
                    <CardTitle>Create Manual Sales Order</CardTitle>
                    <CardDescription>Build a sales order by adding products or custom line items.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <input type="hidden" name="id" value={nextId} />
                    <input type="hidden" name="items" value={JSON.stringify(items)} />
                    <input type="hidden" name="totalCost" value={totalCost} />
                    <input type="hidden" name="orderDate" value={orderDate ? format(orderDate, 'yyyy-MM-dd') : ''} />
                    <input type="hidden" name="completionDate" value={completionDate ? format(completionDate, 'yyyy-MM-dd') : ''} />
                    
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="id-display">SO ID</Label>
                            <Input id="id-display" value={nextId} readOnly className="font-mono bg-muted" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="title">Title / Subject</Label>
                            <Input id="title" name="title" />
                            {state.errors?.title && <p className="text-red-500 text-xs">{state.errors.title[0]}</p>}
                        </div>
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                           <Label htmlFor="customerId">Customer</Label>
                           <Select name="customerId">
                               <SelectTrigger><SelectValue placeholder="Select a customer" /></SelectTrigger>
                               <SelectContent>{customers.map(c => <SelectItem key={c.id} value={c.id}>{c.displayName || c.name}</SelectItem>)}</SelectContent>
                           </Select>
                           {state.errors?.customerId && <p className="text-red-500 text-xs">{state.errors.customerId[0]}</p>}
                       </div>
                        <div className="space-y-2">
                           <Label>Order Date</Label>
                           <Popover>
                               <PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !orderDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{orderDate ? format(orderDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger>
                               <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={orderDate} onSelect={setOrderDate} initialFocus /></PopoverContent>
                           </Popover>
                       </div>
                        <div className="space-y-2">
                           <Label>Completion Date</Label>
                           <Popover>
                               <PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !completionDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{completionDate ? format(completionDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger>
                               <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={completionDate} onSelect={setCompletionDate} initialFocus /></PopoverContent>
                           </Popover>
                       </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Sales Order Items</Label>
                        <div className="rounded-md border p-2 space-y-2">
                            {items.map(item => (
                                <div key={item.id} className="flex items-center justify-between p-2 bg-muted/50 rounded-md">
                                    <span>{item.title}</span>
                                    <div className="flex items-center gap-4">
                                        <span>{item.quantity} x {formatCurrency(item.rate)} = {formatCurrency(item.quantity * item.rate)}</span>
                                        <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveItem(item.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                    </div>
                                </div>
                            ))}
                            {items.length === 0 && <p className="text-sm text-center text-muted-foreground p-4">No items added yet.</p>}
                        </div>
                    </div>

                    <Tabs defaultValue="product" className="rounded-md border p-4">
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
                    {state.errors?.items && <p className="text-red-500 text-xs text-center pt-2">{state.errors.items[0]}</p>}
                    
                    <div className="flex justify-end">
                        <div className="text-right space-y-1 p-4 rounded-md border w-64 bg-background">
                            <div className="flex justify-between font-bold text-lg"><span>Total:</span><span>{formatCurrency(totalCost)}</span></div>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="justify-end gap-2">
                     <Button variant="outline" asChild>
                        <Link href="/sales/sales-orders">Cancel</Link>
                    </Button>
                    <SubmitButton />
                </CardFooter>
            </Card>
        </form>
    );
}
