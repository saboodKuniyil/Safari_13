

'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, CalendarIcon, Search, Info, Settings, ChevronsUpDown, GripVertical, Check, X } from 'lucide-react';
import { createQuotationFromScratch, getNextQuotationId } from '@/app/sales/quotations/actions';
import { useToast } from '@/hooks/use-toast';
import { useModules } from '@/context/modules-context';
import type { QuotationItem } from './quotations-list';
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
import { Checkbox } from '../ui/checkbox';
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
    const [items, setItems] = React.useState<QuotationItem[]>([
        { id: `item-${Date.now()}`, title: '', description: '', quantity: 1, rate: 0, margin: 0, total: 0, imageUrl: '' },
    ]);
    const [subTotal, setSubTotal] = React.useState(0);
    const [roundOff, setRoundOff] = React.useState(0);
    const [totalCost, setTotalCost] = React.useState(0);
    const [quoteDate, setQuoteDate] = React.useState<Date | undefined>(new Date());
    const [expiryDate, setExpiryDate] = React.useState<Date | undefined>();
    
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
        } else if (state.message && state.quotationId) {
            toast({ title: 'Success', description: state.message });
            router.push(`/sales/quotations/${state.quotationId}`);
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
    
    const handleItemChange = (itemId: string, field: keyof QuotationItem, value: string | number) => {
        setItems(prevItems =>
            prevItems.map(item => {
                if (item.id === itemId) {
                    const updatedItem = { ...item, [field]: typeof value === 'string' && (field === 'quantity' || field === 'rate' || field === 'margin') ? parseFloat(value) || 0 : value };
                    const itemTotal = updatedItem.quantity * updatedItem.rate * (1 + (updatedItem.margin / 100));
                    return { ...updatedItem, total: itemTotal };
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
                        const margin = item.margin || 0;
                        const total = item.quantity * rate * (1 + (margin / 100));
                        return {
                            ...item,
                            title: product.name,
                            description: product.description || '',
                            rate,
                            imageUrl: product.imageUrl || '',
                            total,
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
            const newItems: QuotationItem[] = estimation.tasks.flatMap((task: EstimationTask) => 
                task.items.map((estItem: EstimationItem) => ({
                    id: estItem.id,
                    title: estItem.name,
                    description: estItem.notes || '',
                    quantity: estItem.quantity,
                    rate: estItem.cost,
                    imageUrl: estItem.imageUrl,
                    margin: 0,
                    total: estItem.quantity * estItem.cost
                }))
            );
            setItems(newItems);
        } else {
            setItems([ { id: `item-${Date.now()}`, title: '', description: '', quantity: 1, rate: 0, margin: 0, total: 0, imageUrl: '' } ]);
        }
    };

    const handleAddItem = () => {
        const newItem: QuotationItem = {
            id: `item-${Date.now()}`,
            title: '',
            description: '',
            quantity: 1,
            rate: 0,
            margin: 0,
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
                            <div className="space-y-1 lg:col-span-2">
                                <Label htmlFor="customer">Customer Name*</Label>
                                <div className="flex">
                                    <Select name="customer">
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select or add a customer" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {customers.map((customer) => (
                                                <SelectItem key={customer.id} value={customer.name}>
                                                    {customer.name}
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
                                <Label htmlFor="reference">Reference#</Label>
                                <Input id="reference" name="reference" />
                            </div>
                             <div className="space-y-1">
                                <Label>Quote Date*</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !quoteDate && 'text-muted-foreground')}>
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {quoteDate ? format(quoteDate, 'dd MMM yyyy') : <span>Pick a date</span>}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={quoteDate} onSelect={setQuoteDate} initialFocus /></PopoverContent>
                                </Popover>
                            </div>
                            <div className="space-y-1">
                                <Label>Expiry Date</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !expiryDate && 'text-muted-foreground')}>
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {expiryDate ? format(expiryDate, 'dd MMM yyyy') : <span>dd MMM yyyy</span>}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={expiryDate} onSelect={setExpiryDate} initialFocus /></PopoverContent>
                                </Popover>
                            </div>
                            <div className="space-y-1">
                                <Label>Salesperson</Label>
                                <Select name="salesperson">
                                    <SelectTrigger><SelectValue placeholder="Select or Add Salesperson" /></SelectTrigger>
                                    <SelectContent>
                                        {/* TODO: Populate with actual salespersons */}
                                        <SelectItem value="john_doe">John Doe</SelectItem>
                                    </SelectContent>
                                </Select>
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
                            <Label className="flex items-center" htmlFor="projectName">Subject <Info className="ml-1 h-3 w-3 text-muted-foreground" /></Label>
                            <Textarea id="subject" name="subject" placeholder="Let your customer know what this Quote is for" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Item Table</CardTitle>
                    </CardHeader>
                     <CardContent>
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-8"></TableHead>
                                        <TableHead className="w-2/5">ITEM DETAILS</TableHead>
                                        <TableHead className="w-[100px] text-right">QUANTITY</TableHead>
                                        <TableHead className="w-[120px] text-right">RATE</TableHead>
                                        <TableHead className="w-[120px] text-right">MARGIN %</TableHead>
                                        <TableHead className="w-[120px] text-right">TOTAL</TableHead>
                                        <TableHead className="w-[50px]"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {items.map(item => (
                                        <TableRow key={item.id}>
                                            <TableCell className="p-1 text-center"><GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" /></TableCell>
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
                                                    value={item.margin}
                                                    onChange={(e) => handleItemChange(item.id, 'margin', e.target.value)}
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
                     <Card>
                        <CardHeader>
                            <CardTitle>Customer Notes</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <Textarea placeholder="Looking forward for your business." rows={5} />
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle>Terms & Conditions</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <Textarea defaultValue={termsAndConditions} rows={5} />
                        </CardContent>
                    </Card>
                </div>
            </div>
             <CardFooter className="justify-start gap-2 pt-6">
                <Button type="submit">Save as Draft</Button>
                <Button variant="secondary">Save and Send</Button>
                <Button variant="ghost" asChild><Link href="/sales/quotations">Cancel</Link></Button>
            </CardFooter>
        </form>
    )
}
