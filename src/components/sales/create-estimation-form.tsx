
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
import type { EstimationItem, Product, Customer, Project, BudgetItem, ProductCategory } from '@/lib/db';
import { getProducts as fetchProducts, getProductCategories } from '@/lib/db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../ui/card';
import { Textarea } from '../ui/textarea';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, addDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Skeleton } from '../ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

const initialState = { message: '', errors: {}, estimationId: '' };

interface CreateEstimationFormProps {
    customers: Customer[];
    products: Product[];
    projects: Project[];
}

export function CreateEstimationForm({ customers, projects }: CreateEstimationFormProps) {
    const [state, dispatch] = useActionState(createEstimation, initialState);
    const [nextId, setNextId] = React.useState('');
    const [budgetItems, setBudgetItems] = React.useState<BudgetItem[]>([]);
    const [subTotal, setSubTotal] = React.useState(0);
    const [roundOff, setRoundOff] = React.useState(0);
    const [totalCost, setTotalCost] = React.useState(0);
    const [estimationDate, setEstimationDate] = React.useState<Date | undefined>(new Date());
    const [expiryDate, setExpiryDate] = React.useState<Date | undefined>();
    
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);
    const { currency, appSettings } = useModules();
    const router = useRouter();

    const [allProducts, setAllProducts] = React.useState<Product[]>([]);
    const [productCategories, setProductCategories] = React.useState<ProductCategory[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [selectedProduct, setSelectedProduct] = React.useState('');
    const [productQuantity, setProductQuantity] = React.useState(1);
    const [expenseName, setExpenseName] = React.useState('');
    const [expenseCost, setExpenseCost] = React.useState<number | ''>('');
    const [miscCategory, setMiscCategory] = React.useState('');
    const [miscCost, setMiscCost] = React.useState<number | ''>('');
    
    const materialProducts = React.useMemo(() => allProducts.filter(p => p.type === 'Raw Material' || p.type === 'Finished Good'), [allProducts]);
    const serviceProducts = React.useMemo(() => allProducts.filter(p => p.type === 'Service'), [allProducts]);
    const miscSubcategories = React.useMemo(() => {
        const miscCat = productCategories.find(c => c.productType === 'Miscellaneous Product');
        return miscCat ? miscCat.subcategories : [];
    }, [productCategories]);


    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);
    
    React.useEffect(() => {
        async function fetchData() {
            setIsLoading(true);
            const [fetchedProducts, fetchedCategories] = await Promise.all([
                fetchProducts(),
                getProductCategories(),
            ]);
            setAllProducts(fetchedProducts);
            setProductCategories(fetchedCategories);
            setIsLoading(false);
        }
        fetchData();
    }, []);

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
        const newSubTotal = budgetItems.reduce((acc, item) => acc + item.cost * item.quantity, 0);
        setSubTotal(newSubTotal);
        setTotalCost(newSubTotal + roundOff);
    }, [budgetItems, roundOff]);

    const handleAddBudgetItem = () => {
        const product = allProducts.find(p => p.id === selectedProduct);
        if (!product) return;

        const cost = product.type === 'Finished Good' ? product.salesPrice : product.purchasePrice;
        setBudgetItems(prevItems => [...prevItems, {
            id: `${product.id}-${Date.now()}`, // Ensure unique ID for each line item
            name: product.name,
            quantity: productQuantity,
            cost: cost,
            type: product.type === 'Service' ? 'labor' : 'product'
        }]);
        setSelectedProduct('');
        setProductQuantity(1);
    };
    
    const handleRemoveBudgetItem = (itemId: string) => {
        setBudgetItems(budgetItems.filter(item => item.id !== itemId));
    };

    const handleAddOtherExpense = () => {
        if(expenseName.trim() && typeof expenseCost === 'number' && expenseCost > 0) {
            setBudgetItems([...budgetItems, {
                id: `expense-${Date.now()}`,
                name: expenseName,
                quantity: 1,
                cost: expenseCost,
                type: 'expense'
            }]);
            setExpenseName('');
            setExpenseCost('');
        }
    };

    const handleAddMiscItem = () => {
        if(miscCategory.trim() && typeof miscCost === 'number' && miscCost > 0) {
            setBudgetItems([...budgetItems, {
                id: `misc-${miscCategory}-${Date.now()}`,
                name: `Consumables: ${miscCategory}`,
                quantity: 1,
                cost: miscCost,
                type: 'expense'
            }]);
            setMiscCategory('');
            setMiscCost('');
        }
    };

    const termsAndConditions = appSettings?.quotationSettings?.termsAndConditions || "Default terms and conditions.";

    return (
        <form ref={formRef} action={(formData) => {
            formData.set('budgetItems', JSON.stringify(budgetItems));
            dispatch(formData);
        }}>
            <div className="space-y-4">
                <h1 className="text-2xl font-bold font-headline">New Estimation</h1>
                <Card>
                    <CardContent className="p-6 space-y-6">
                        <input type="hidden" name="id" value={nextId} />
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
                    <CardHeader><CardTitle>Items</CardTitle></CardHeader>
                     <CardContent>
                        {isLoading ? (
                            <Skeleton className="h-48 w-full" />
                        ) : (
                            <Tabs defaultValue="materials" className="w-full pt-4">
                                <TabsList className="grid w-full grid-cols-4">
                                    <TabsTrigger value="materials">Materials</TabsTrigger>
                                    <TabsTrigger value="labor">Labor</TabsTrigger>
                                    <TabsTrigger value="consumables">Consumables</TabsTrigger>
                                    <TabsTrigger value="expenses">Other Expenses</TabsTrigger>
                                </TabsList>
                                <TabsContent value="materials" className="pt-4">
                                    <div className="flex items-end gap-2">
                                        <div className="flex-1 space-y-1">
                                            <Label htmlFor="budget-item-select">Product</Label>
                                            <Select onValueChange={setSelectedProduct} value={selectedProduct}>
                                                <SelectTrigger><SelectValue placeholder="Select a material" /></SelectTrigger>
                                                <SelectContent>
                                                    {materialProducts.map(p => <SelectItem key={p.id} value={p.id}>{p.name} ({p.id})</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-1">
                                            <Label>Price</Label>
                                            <Input readOnly value={formatCurrency(allProducts.find(p => p.id === selectedProduct)?.purchasePrice || 0)} className="w-24 bg-muted" />
                                        </div>
                                        <div className="space-y-1">
                                            <Label>Qty</Label>
                                            <Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} className="w-20" min="1" />
                                        </div>
                                        <Button type="button" onClick={handleAddBudgetItem} size="icon"><Plus className="h-4 w-4" /></Button>
                                    </div>
                                </TabsContent>
                                <TabsContent value="labor" className="pt-4">
                                     <div className="flex items-end gap-2">
                                        <div className="flex-1 space-y-1">
                                            <Label htmlFor="budget-item-select">Service / Labor</Label>
                                            <Select onValueChange={setSelectedProduct} value={selectedProduct}>
                                                <SelectTrigger><SelectValue placeholder="Select a service" /></SelectTrigger>
                                                <SelectContent>
                                                    {serviceProducts.map(p => <SelectItem key={p.id} value={p.id}>{p.name} ({p.id})</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-1">
                                            <Label>Rate/hr</Label>
                                            <Input readOnly value={formatCurrency(allProducts.find(p => p.id === selectedProduct)?.purchasePrice || 0)} className="w-24 bg-muted" />
                                        </div>
                                        <div className="space-y-1">
                                            <Label>Hours</Label>
                                            <Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} className="w-20" min="1" />
                                        </div>
                                        <Button type="button" onClick={handleAddBudgetItem} size="icon"><Plus className="h-4 w-4" /></Button>
                                    </div>
                                </TabsContent>
                                <TabsContent value="consumables" className="pt-4 space-y-2">
                                <div className="flex items-end gap-2">
                                  <div className="flex-1 space-y-1">
                                    <Label htmlFor="misc-category">Category</Label>
                                    <Select onValueChange={setMiscCategory} value={miscCategory}>
                                        <SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger>
                                        <SelectContent>
                                            {miscSubcategories.map(s => <SelectItem key={s.name} value={s.name}>{s.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="space-y-1">
                                    <Label htmlFor="misc-cost">Budgeted Amount</Label>
                                    <Input id="misc-cost" type="number" value={miscCost} onChange={e => setMiscCost(parseFloat(e.target.value) || '')} placeholder="e.g. 100.00" />
                                  </div>
                                  <Button type="button" onClick={handleAddMiscItem} size="icon"><Plus className="h-4 w-4" /></Button>
                                </div>
                            </TabsContent>
                           <TabsContent value="expenses" className="pt-4 space-y-2">
                                <div className="flex items-end gap-2">
                                  <div className="flex-1 space-y-1">
                                    <Label htmlFor="expense-name">Expense Name</Label>
                                    <Input id="expense-name" value={expenseName} onChange={e => setExpenseName(e.target.value)} placeholder="e.g. Permit Fees"/>
                                  </div>
                                  <div className="space-y-1">
                                    <Label htmlFor="expense-cost">Amount</Label>
                                    <Input id="expense-cost" type="number" value={expenseCost} onChange={e => setExpenseCost(parseFloat(e.target.value) || '')} placeholder="e.g. 250.00" />
                                  </div>
                                  <Button type="button" onClick={handleAddOtherExpense} size="icon"><Plus className="h-4 w-4" /></Button>
                                </div>
                            </TabsContent>
                            </Tabs>
                        )}
                        <div className="space-y-2 mt-4">
                            {budgetItems.map(item => (
                                <div key={item.id} className="flex items-center justify-between text-sm p-2 border rounded-md">
                                    <span>{item.name} <span className="text-muted-foreground text-xs">({item.type})</span></span>
                                    <div className="flex items-center gap-4">
                                        <span>{item.quantity} x {formatCurrency(item.cost)}</span>
                                        <span className="font-medium">{formatCurrency(item.quantity * item.cost)}</span>
                                        <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveBudgetItem(item.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                         {state.errors?.items && <p className="text-red-500 text-xs text-center pt-2">{state.errors.items[0]}</p>}
                        <div className="flex justify-end mt-4">
                           <div className="w-80 text-sm space-y-2">
                                <div className="flex justify-between items-center"><span className="text-muted-foreground">Sub Total</span><span>{formatCurrency(subTotal)}</span></div>
                                <div className="flex justify-between items-center"><span className="text-muted-foreground">Round Off</span><Input className="h-7 w-24 text-right" type="number" value={roundOff} onChange={e => setRoundOff(Number(e.target.value))} /></div>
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
