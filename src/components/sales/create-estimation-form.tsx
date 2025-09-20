
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, CalendarIcon, Search, Info, Settings } from 'lucide-react';
import { createEstimation, getNextEstimationId } from '@/app/sales/estimations/actions';
import { useToast } from '@/hooks/use-toast';
import { useModules } from '@/context/modules-context';
import type { EstimationItem, Product, Customer, Project } from '@/lib/db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../ui/card';
import { Textarea } from '../ui/textarea';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, addDays } from 'date-fns';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

const initialState = { message: '', errors: {}, estimationId: '' };

interface CreateEstimationFormProps {
    customers: Customer[];
    products: Product[];
    projects: Project[];
}

export function CreateEstimationForm({ customers, products, projects }: CreateEstimationFormProps) {
    const [state, dispatch] = useActionState(createEstimation, initialState);
    const [nextId, setNextId] = React.useState('');
    const [items, setItems] = React.useState<EstimationItem[]>([
        { id: `item-${Date.now()}`, title: '', description: '', quantity: 1, rate: 0, total: 0, imageUrl: '' },
    ]);
    const [subTotal, setSubTotal] = React.useState(0);
    const [roundOff, setRoundOff] = React.useState(0);
    const [totalCost, setTotalCost] = React.useState(0);
    const [estimationDate, setEstimationDate] = React.useState<Date | undefined>(new Date());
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
        } else if (state.message && state.estimationId) {
            toast({ title: 'Success', description: state.message });
            router.push(`/sales/estimations/${state.estimationId}`);
        }
    }, [state, toast, router]);

    React.useEffect(() => {
        getNextEstimationId().then(setNextId);
    }, []);

    React.useEffect(() => {
        const newSubTotal = items.reduce((acc, item) => acc + item.total, 0);
        setSubTotal(newSubTotal);
        setTotalCost(newSubTotal + roundOff);
    }, [items, roundOff]);
    
    const handleItemChange = (itemId: string, field: keyof EstimationItem, value: string | number) => {
        setItems(prevItems =>
            prevItems.map(item => {
                if (item.id === itemId) {
                    const updatedItem = { ...item, [field]: typeof value === 'string' && (field === 'quantity' || field === 'rate') ? parseFloat(value) || 0 : value };
                    const itemTotal = updatedItem.quantity * updatedItem.rate;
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
                        const total = item.quantity * rate;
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

    const handleAddItem = () => {
        const newItem: EstimationItem = {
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
    
    const termsAndConditions = appSettings?.quotationSettings?.termsAndConditions || "Default terms and conditions.";

    return (
        <form ref={formRef} action={dispatch}>
            <div className="space-y-4">
                <h1 className="text-2xl font-bold font-headline">New Estimation</h1>
                <Card>
                    <CardContent className="p-6 space-y-6">
                        <input type="hidden" name="id" value={nextId} />
                        <input type="hidden" name="items" value={JSON.stringify(items)} />
                        <input type="hidden" name="totalCost" value={totalCost} />
                        <input type="hidden" name="subTotal" value={subTotal} />
                        <input type="hidden" name="roundOff" value={roundOff} />
                        <input type="hidden" name="estimationDate" value={estimationDate ? format(estimationDate, 'yyyy-MM-dd') : ''} />
                        <input type="hidden" name="expiryDate" value={expiryDate ? format(expiryDate, 'yyyy-MM-dd') : ''} />
                        <input type="hidden" name="termsAndConditions" value={termsAndConditions} />

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                            <div className="lg:col-span-2">
                                <Label htmlFor="customer">Customer Name*</Label>
                                <Select name="customer">
                                    <SelectTrigger><SelectValue placeholder="Select a customer" /></SelectTrigger>
                                    <SelectContent>
                                        {customers.map((customer) => (
                                            <SelectItem key={customer.id} value={customer.id}>
                                                {customer.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {state.errors?.customerId && <p className="text-red-500 text-xs">{state.errors.customerId[0]}</p>}
                            </div>
                        </div>

                         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                            <div className="space-y-1">
                                <Label htmlFor="id-display">Estimation#*</Label>
                                <Input id="id-display" value={nextId} readOnly className="font-mono bg-muted" />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="reference">Reference#</Label>
                                <Input id="reference" name="reference" />
                            </div>
                             <div className="space-y-1">
                                <Label>Estimation Date*</Label>
                                <Popover>
                                    <PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !estimationDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{estimationDate ? format(estimationDate, 'dd MMM yyyy') : <span>Pick a date</span>}</Button></PopoverTrigger>
                                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={estimationDate} onSelect={setEstimationDate} initialFocus /></PopoverContent>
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
                                <Select name="projectName"><SelectTrigger><SelectValue placeholder="Select a project" /></SelectTrigger><SelectContent>{projects.map((project) => (<SelectItem key={project.id} value={project.title}>{project.title}</SelectItem>))}</SelectContent></Select>
                            </div>
                         </div>
                        <div className="space-y-1">
                            <Label htmlFor="subject">Subject</Label>
                            <Textarea id="subject" name="subject" placeholder="Let your customer know what this Estimation is for" />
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
                                        <TableHead className="w-2/5">ITEM DETAILS</TableHead>
                                        <TableHead className="w-[100px] text-right">QUANTITY</TableHead>
                                        <TableHead className="w-[120px] text-right">RATE</TableHead>
                                        <TableHead className="w-[120px] text-right">TOTAL</TableHead>
                                        <TableHead className="w-[50px]"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {items.map(item => (
                                        <TableRow key={item.id}>
                                            <TableCell className="p-2 align-top space-y-1">
                                                <Select onValueChange={(productId) => handleProductSelect(item.id, productId)}><SelectTrigger className="h-8"><SelectValue placeholder="Type or click to select an item" /></SelectTrigger><SelectContent>{finishedGoods.map(product => (<SelectItem key={product.id} value={product.id}>{product.name}</SelectItem>))}</SelectContent></Select>
                                                <Textarea placeholder="Description" value={item.description} onChange={(e) => handleItemChange(item.id, 'description', e.target.value)} className="h-16"/>
                                            </TableCell>
                                            <TableCell className="p-2 align-top text-right"><Input type="number" value={item.quantity} onChange={(e) => handleItemChange(item.id, 'quantity', e.target.value)} className="text-right h-8"/></TableCell>
                                            <TableCell className="p-2 align-top text-right"><Input type="number" step="0.01" value={item.rate} onChange={(e) => handleItemChange(item.id, 'rate', e.target.value)} className="text-right h-8"/></TableCell>
                                            <TableCell className="p-2 align-top text-right font-medium">{formatCurrency(item.total)}</TableCell>
                                            <TableCell className="p-2 align-top text-right"><Button variant="ghost" size="icon" type="button" onClick={() => handleRemoveItem(item.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                         {state.errors?.items && <p className="text-red-500 text-xs text-center pt-2">{state.errors.items[0]}</p>}
                        <div className="flex justify-between mt-4">
                            <div><Button type="button" variant="outline" onClick={handleAddItem}><Plus className="h-4 w-4 mr-2"/>Add New Row</Button></div>
                            <div className="w-80 text-sm space-y-2">
                                <div className="flex justify-between items-center"><span className="text-muted-foreground">Sub Total</span><span>{formatCurrency(subTotal)}</span></div>
                                <div className="flex justify-between items-center"><span className="text-muted-foreground">Round Off</span><Input className="h-7 w-24 text-right" type="number" step="0.01" value={roundOff} onChange={e => setRoundOff(Number(e.target.value))} /></div>
                                <div className="flex justify-between items-center font-bold text-base border-t pt-2 mt-2"><span >Total</span><span>{formatCurrency(totalCost)}</span></div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-2 gap-4">
                     <Card><CardHeader><CardTitle>Customer Notes</CardTitle></CardHeader><CardContent><Textarea name="customerNotes" placeholder="Looking forward for your business." rows={5} /></CardContent></Card>
                     <Card><CardHeader><CardTitle>Terms & Conditions</CardTitle></CardHeader><CardContent><Textarea defaultValue={termsAndConditions} rows={5} /></CardContent></Card>
                </div>
            </div>
             <CardFooter className="justify-start gap-2 pt-6">
                <Button type="submit">Save and Send</Button>
                <Button variant="secondary" type="submit">Save as Draft</Button>
                <Button variant="ghost" asChild><Link href="/sales/estimations">Cancel</Link></Button>
            </CardFooter>
        </form>
    )
}
