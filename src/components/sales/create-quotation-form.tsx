
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, CalendarIcon, ChevronsUpDown, GripVertical, Check, X, Search, Settings } from 'lucide-react';
import { createQuotationFromScratch, getNextQuotationId } from '@/app/sales/quotations/actions';
import { useToast } from '@/hooks/use-toast';
import { useModules } from '@/context/modules-context';
import type { QuotationItem } from '@/lib/db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../ui/card';
import { Textarea } from '../ui/textarea';
import Link from 'next/link';
import { Customer, Project, Product, Estimation, EstimationItem, EstimationTask } from '@/lib/db';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { useRouter } from 'next/navigation';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import Image from 'next/image';

const initialState = { message: '', errors: {}, quotationId: '' };

interface CreateQuotationFormProps {
    customers: Customer[];
    products: Product[];
    projects: Project[];
    estimations: Estimation[];
}

export function CreateQuotationForm({ customers, products, projects, estimations }: CreateQuotationFormProps) {
    const [state, dispatch] = useActionState(createQuotationFromScratch, initialState);
    const [nextId, setNextId] = React.useState('');
    const [items, setItems] = React.useState<Omit<QuotationItem, 'margin'>[]>([
        { id: `item-${Date.now()}`, title: '', description: '', quantity: 1, rate: 0, total: 0, imageUrl: '' },
    ]);
    const [subTotal, setSubTotal] = React.useState(0);
    const [roundOff, setRoundOff] = React.useState(0);
    const [totalCost, setTotalCost] = React.useState(0);
    const [quoteDate, setQuoteDate] = React.useState<Date | undefined>(new Date());
    const [expiryDate, setExpiryDate] = React.useState<Date | undefined>();
    const [selectedCustomerId, setSelectedCustomerId] = React.useState('');
    
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);
    const { currency, appSettings } = useModules();
    const router = useRouter();
    
    const finishedGoods = React.useMemo(() => products.filter(p => p.type === 'Finished Good'), [products]);

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    React.useEffect(() => {
        if (state.message && state.errors && Object.keys(state.errors).length > 0) {
            toast({ variant: 'destructive', title: 'Error', description: state.message });
        } else if (state.message) {
            toast({ title: 'Success', description: state.message });
            if (state.quotationId) {
                router.push(`/sales/quotations/${state.quotationId}`);
            }
        }
    }, [state, toast, router]);

    React.useEffect(() => {
        getNextQuotationId().then(setNextId);
    }, []);

    React.useEffect(() => {
        const newSubTotal = items.reduce((acc, item) => acc + item.total, 0);
        setSubTotal(newSubTotal);
        setTotalCost(newSubTotal + roundOff);
    }, [items, roundOff]);
    
    const handleItemChange = (itemId: string, field: keyof Omit<QuotationItem, 'margin'>, value: string | number) => {
        setItems(prevItems =>
            prevItems.map(item => {
                if (item.id === itemId) {
                    const updatedValue = typeof value === 'string' && (field === 'quantity' || field === 'rate' || field === 'marginPercent' || field === 'marginAmount') ? parseFloat(value) || 0 : value;
                    const updatedItem = { ...item, [field]: updatedValue };
                    
                    const product = finishedGoods.find(p => p.id === item.id);
                    const cost = product?.salesPrice || (field === 'rate' ? updatedItem.rate : item.rate);
                    
                    if (field === 'marginPercent') {
                        const newMarginAmount = cost * (updatedItem.marginPercent! / 100);
                        updatedItem.marginAmount = parseFloat(newMarginAmount.toFixed(2));
                    } else if (field === 'marginAmount') {
                         if (cost > 0) {
                            const newMarginPercent = (updatedItem.marginAmount! / cost) * 100;
                            updatedItem.marginPercent = parseFloat(newMarginPercent.toFixed(2));
                        } else {
                            updatedItem.marginPercent = 0;
                        }
                    }
                    
                    updatedItem.rate = cost + (updatedItem.marginAmount || 0);
                    updatedItem.total = updatedItem.quantity * updatedItem.rate;
                    
                    return updatedItem;
                }
                return item;
            })
        );
    };

    const handleProductSelect = (itemId: string, productId: string) => {
        const product = finishedGoods.find(p => p.id === productId);
        if (product) {
            setItems(prevItems =>
                prevItems.map(item => {
                    if (item.id === itemId) {
                        const rate = product.salesPrice;
                        const total = item.quantity * rate;
                        return {
                            ...item,
                            id: product.id,
                            title: product.name,
                            description: product.description || '',
                            rate,
                            imageUrl: product.imageUrl || '',
                            total,
                            marginAmount: 0,
                            marginPercent: 0,
                        };
                    }
                    return item;
                })
            );
        }
    }
    
    const handleEstimationSelect = (estimationId: string) => {
        const estimation = estimations.find(e => e.id === estimationId);
        if (estimation) {
            const customer = customers.find(c => c.id === estimation.customerId);
            if (customer) {
                setSelectedCustomerId(customer.id);
            }
            const newItems: Omit<QuotationItem, 'margin'>[] = estimation.tasks.flatMap((task: EstimationTask) => {
                const taskTotal = (task.items.reduce((acc, item) => acc + item.cost * item.quantity, 0) * task.quantity) + (task.marginAmount || 0);
                return {
                    id: task.id,
                    title: task.title,
                    description: task.description || '',
                    quantity: task.quantity,
                    rate: task.quantity > 0 ? taskTotal / task.quantity : 0,
                    imageUrl: '',
                    total: taskTotal
                }
            });
            setItems(newItems);
        } else {
            setItems([ { id: `item-${Date.now()}`, title: '', description: '', quantity: 1, rate: 0, total: 0, imageUrl: '' } ]);
        }
    };

    const handleAddItem = () => {
        const newItem: Omit<QuotationItem, 'margin'> = {
            id: `item-${Date.now()}`,
            title: '',
            description: '',
            quantity: 1,
            rate: 0,
            total: 0,
            imageUrl: '',
        };
        setItems(prev => [...prev, newItem]);
    };
    
    const handleRemoveItem = (itemId: string) => {
        if (items.length > 1) {
            setItems(items.filter(item => item.id !== itemId));
        }
    };
    
    const termsAndConditions = appSettings?.quotationSettings?.termsAndConditions || "1. Payment in 50% advance 40% in progress and 10% in delivery\n2. Variation should be calculated and charged accordingly\n3. Delivery of goods as per approved schedule by both party\n4. All Material included in quotation are as per approval of customer";

    return (
        <form ref={formRef} action={dispatch}>
            <div className="space-y-4">
                <h1 className="text-2xl font-bold font-headline">New Quote</h1>
                <Card>
                    <CardContent className="p-6 space-y-6">
                        <input type="hidden" name="id" value={nextId} />
                        <input type="hidden" name="items" value={JSON.stringify(items)} />
                        <input type="hidden" name="totalCost" value={totalCost} />
                        <input type="hidden" name="createdDate" value={quoteDate ? format(quoteDate, 'yyyy-MM-dd') : ''} />
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                            <div className="lg:col-span-2">
                                <Label htmlFor="customer">Customer Name*</Label>
                                <div className="flex">
                                    <Select name="customer" value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select or add a customer" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {customers.map((customer) => (
                                                <SelectItem key={customer.id} value={customer.id}>
                                                    {customer.displayName || customer.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                     <Button variant="outline" className="ml-2">
                                        <Search className="h-4 w-4" />
                                    </Button>
                                </div>
                                {state.errors?.customer && <p className="text-red-500 text-xs">{state.errors.customer[0]}</p>}
                            </div>
                             <div className="space-y-1 lg:col-span-2">
                                <Label htmlFor="estimation">From Estimation (Optional)</Label>
                                <Select onValueChange={handleEstimationSelect}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select an estimation to populate items" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">None</SelectItem>
                                        {estimations.map((est) => (
                                            <SelectItem key={est.id} value={est.id}>
                                                {est.title} ({est.id})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                            <div className="space-y-1">
                                <Label htmlFor="id-display">Quote#*</Label>
                                <div className="flex">
                                <Input id="id-display" value={nextId} readOnly className="font-mono bg-muted" />
                                 <Button variant="outline" className="ml-2">
                                        <Settings className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                             <div className="space-y-1">
                                <Label>Quote Date*</Label>
                                <Popover>
                                    <PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !quoteDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{quoteDate ? format(quoteDate, 'dd MMM yyyy') : <span>Pick a date</span>}</Button></PopoverTrigger>
                                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={quoteDate} onSelect={setQuoteDate} initialFocus /></PopoverContent>
                                </Popover>
                            </div>
                            <div className="space-y-1">
                                <Label>Expiry Date</Label>
                                <Popover>
                                    <PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !expiryDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{expiryDate ? format(expiryDate, 'dd MMM yyyy') : <span>dd MMM yyyy</span>}</Button></PopoverTrigger>
                                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={expiryDate} onSelect={setExpiryDate} initialFocus /></PopoverContent>
                                </Popover>
                            </div>
                             <div className="space-y-1">
                                <Label>Salesperson</Label>
                                <Select name="salesperson"><SelectTrigger><SelectValue placeholder="Select Salesperson" /></SelectTrigger><SelectContent><SelectItem value="john_doe">John Doe</SelectItem></SelectContent></Select>
                            </div>
                             <div className="space-y-1">
                                <Label>Project Name</Label>
                                <Select name="projectName">
                                    <SelectTrigger><SelectValue placeholder="Select a project" /></SelectTrigger>
                                    <SelectContent>
                                         {projects.map((project) => (
                                            <SelectItem key={project.id} value={project.title}>
                                                {project.title}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                         </div>
                        <div className="space-y-1">
                            <Label htmlFor="projectName">Subject</Label>
                            <Textarea id="subject" name="subject" placeholder="Let your customer know what this Quote is for" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle>Item Table</CardTitle></CardHeader>
                     <CardContent>
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-2/5 p-3">ITEM DETAILS</TableHead>
                                        <TableHead className="w-[100px] text-right p-3">QUANTITY</TableHead>
                                        <TableHead className="w-[120px] text-right p-3">RATE</TableHead>
                                        <TableHead className="w-[120px] text-right p-3">MARGIN %</TableHead>
                                        <TableHead className="w-[120px] text-right p-3">MARGIN AMT</TableHead>
                                        <TableHead className="w-[120px] text-right p-3">TOTAL</TableHead>
                                        <TableHead className="w-[50px]"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {items.map(item => (
                                        <TableRow key={item.id}>
                                            <TableCell className="p-2 align-top space-y-1">
                                                <Select onValueChange={(productId) => handleProductSelect(item.id, productId)}>
                                                    <SelectTrigger className="h-8">
                                                        <SelectValue placeholder="Type or click to select an item" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {finishedGoods.map(product => (
                                                            <SelectItem key={product.id} value={product.id}>
                                                                {product.name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <Textarea 
                                                    placeholder="Description"
                                                    value={item.description}
                                                    onChange={(e) => handleItemChange(item.id, 'description', e.target.value)}
                                                    className="h-16"
                                                />
                                            </TableCell>
                                            <TableCell className="p-2 align-top text-right">
                                                <Input
                                                    type="number"
                                                    value={item.quantity}
                                                    onChange={(e) => handleItemChange(item.id, 'quantity', e.target.value)}
                                                    className="text-right h-8"
                                                />
                                            </TableCell>
                                            <TableCell className="p-2 align-top text-right">
                                                <Input
                                                    type="number"
                                                    step="0.01"
                                                    value={item.rate}
                                                    onChange={(e) => handleItemChange(item.id, 'rate', e.target.value)}
                                                    className="text-right h-8"
                                                />
                                            </TableCell>
                                            <TableCell className="p-2 align-top text-right">
                                                <Input
                                                    type="number"
                                                    step="0.01"
                                                    value={item.marginPercent}
                                                    onChange={(e) => handleItemChange(item.id, 'marginPercent', e.target.value)}
                                                    className="text-right h-8"
                                                />
                                            </TableCell>
                                            <TableCell className="p-2 align-top text-right">
                                                <Input
                                                    type="number"
                                                    step="0.01"
                                                    value={item.marginAmount}
                                                    onChange={(e) => handleItemChange(item.id, 'marginAmount', e.target.value)}
                                                    className="text-right h-8"
                                                />
                                            </TableCell>
                                            <TableCell className="p-2 align-top text-right font-medium">
                                                {formatCurrency(item.total)}
                                            </TableCell>
                                            <TableCell className="p-2 align-top text-right">
                                                <Button variant="ghost" size="icon" type="button" onClick={() => handleRemoveItem(item.id)}>
                                                    <X className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                         {state.errors?.items && <p className="text-red-500 text-xs text-center pt-2">{state.errors.items[0]}</p>}
                        <div className="flex justify-between mt-4">
                            <div>
                                <Button type="button" variant="outline" onClick={handleAddItem}><Plus className="h-4 w-4 mr-2"/>Add New Row</Button>
                            </div>
                            <div className="w-80 text-sm space-y-2">
                                <div className="flex justify-between items-center"><span className="text-muted-foreground">Sub Total</span><span>{formatCurrency(subTotal)}</span></div>
                                <div className="flex justify-between items-center"><span className="text-muted-foreground">Round Off</span><Input className="h-7 w-24 text-right" type="number" value={roundOff} onChange={e => setRoundOff(Number(e.target.value))} /></div>
                                <div className="flex justify-between items-center font-bold text-base border-t pt-2 mt-2"><span >Total (AED)</span><span>{formatCurrency(totalCost)}</span></div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-2 gap-4">
                     <Card><CardHeader><CardTitle>Customer Notes</CardTitle></CardHeader><CardContent><Textarea name="customerNotes" placeholder="Looking forward for your business." rows={5} /></CardContent></Card>
                     <Card><CardHeader><CardTitle>Terms & Conditions</CardTitle></CardHeader><CardContent><Textarea name="termsAndConditions" defaultValue={termsAndConditions} rows={5} /></CardContent></Card>
                </div>
            </div>
             <CardFooter className="justify-start gap-2 pt-6">
                <Button type="submit">Save and Send</Button>
                <Button variant="secondary" type="submit">Save as Draft</Button>
                <Button variant="ghost" asChild><Link href="/sales/quotations">Cancel</Link></Button>
            </CardFooter>
        </form>
    )
}
