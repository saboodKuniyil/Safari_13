
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, CalendarIcon, ChevronsUpDown, GripVertical, Check, X, Search, Settings } from 'lucide-react';
import { createEstimation, getNextEstimationId } from '@/app/sales/estimations/actions';
import { useToast } from '@/hooks/use-toast';
import { useModules } from '@/context/modules-context';
import type { Product, Customer, EstimationItem, ProductCategory, EstimationTask, Estimation, Employee, Position, Unit, UnitOfMeasure } from '@/lib/db';
import { getProducts as fetchProducts, getProductCategories, getUnits as fetchUnits } from '@/lib/db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../ui/card';
import { Textarea } from '../ui/textarea';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Skeleton } from '../ui/skeleton';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';

const initialState = { message: '', errors: {}, estimationId: '' };

interface CreateEstimationFormProps {
    customers: Customer[];
    estimations: Estimation[];
    employees: Employee[];
    positions: Position[];
}

function TaskItem({
    task,
    updateTask,
    removeTask,
    allProducts,
    productCategories,
    allUoms,
    formatCurrency,
}: {
    task: EstimationTask;
    updateTask: (taskId: string, updatedTask: Partial<EstimationTask>) => void;
    removeTask: (id: string) => void;
    allProducts: Product[];
    productCategories: ProductCategory[];
    allUoms: UnitOfMeasure[];
    formatCurrency: (amount: number) => string;
}) {
    const [selectedProduct, setSelectedProduct] = React.useState('');
    const [productQuantity, setProductQuantity] = React.useState(1);
    const [productUnit, setProductUnit] = React.useState('');
    const [availableUnits, setAvailableUnits] = React.useState<Unit[]>([]);
    const [productRate, setProductRate] = React.useState(0);

    const [expenseName, setExpenseName] = React.useState('');
    const [expenseCost, setExpenseCost] = React.useState<number | ''>('');
    const [miscCategory, setMiscCategory] = React.useState('');
    const [miscCost, setMiscCost] = React.useState<number | ''>('');

    const materialProducts = React.useMemo(() => allProducts.filter(p => p.type === 'Raw Material' || p.type === 'Finished Good'), [allProducts]);
    const serviceProducts = React.useMemo(() => allProducts.filter(p => p.type === 'Service'), [allProducts]);
    const consumableCategories = React.useMemo(() => {
        return productCategories.filter(c => c.productType === 'Consumables');
    }, [productCategories]);
    
    const getUnitFamily = React.useCallback((baseUnitName: string): Unit[] => {
        if (!baseUnitName || allUoms.length === 0) return [];
        const uomGroup = allUoms.find(uom => uom.baseUnit === baseUnitName);
        return uomGroup ? uomGroup.units : [];
    }, [allUoms]);

    const getTimeUnitFamily = React.useCallback((): Unit[] => {
        const timeUom = allUoms.find(uom => uom.name === 'Time');
        return timeUom ? timeUom.units : [];
    }, [allUoms]);


    const getConversionFactor = React.useCallback((unitName: string, baseUnitName: string): number => {
        if (unitName === baseUnitName) return 1;
        const uomGroup = allUoms.find(uom => uom.baseUnit === baseUnitName);
        if (!uomGroup) return 1;
        const unit = uomGroup.units.find((u: Unit) => u.name === unitName);
        return unit?.factor || 1;
    }, [allUoms]);
    
    React.useEffect(() => {
        const product = allProducts.find(p => p.id === selectedProduct);
        if (product) {
             if (product.type === 'Service') {
                setAvailableUnits(getTimeUnitFamily());
                setProductUnit('hr'); // Default to hour for services
            } else {
                setAvailableUnits(getUnitFamily(product.unit));
                setProductUnit(product.unit);
            }
        } else {
            setProductUnit('');
            setAvailableUnits([]);
        }
    }, [selectedProduct, allProducts, getUnitFamily, getTimeUnitFamily]);
    
    React.useEffect(() => {
        const product = allProducts.find(p => p.id === selectedProduct);
        if (!product || !productUnit) {
            setProductRate(0);
            return;
        }
        
        const pricePerBaseUnit = product.type === 'Service' ? product.salesPrice : product.purchasePrice;
        let baseUnit = product.unit;
        if (product.type === 'Service') {
            const timeUom = allUoms.find(uom => uom.name === 'Time');
            baseUnit = timeUom?.baseUnit || 'hr';
        }
        const conversionFactor = getConversionFactor(productUnit, baseUnit);
        
        setProductRate(pricePerBaseUnit * conversionFactor);
    }, [selectedProduct, productUnit, allProducts, allUoms, getConversionFactor]);

    const handleItemsChange = (newItems: EstimationItem[]) => {
        updateTask(task.id, { items: newItems });
    };

    const handleAddBudgetItem = () => {
        const product = allProducts.find(p => p.id === selectedProduct);
        if (!product) return;

        const newItems = [...task.items, {
            id: `${product.id}-${Date.now()}`,
            name: product.name,
            quantity: productQuantity,
            cost: productRate,
            type: product.type === 'Service' ? 'labor' : 'product',
            description: '',
        }];
        handleItemsChange(newItems);
        setSelectedProduct('');
        setProductQuantity(1);
    };

    const handleAddOtherExpense = () => {
        if(expenseName.trim() && typeof expenseCost === 'number' && expenseCost > 0) {
            const newItems = [...task.items, {
                id: `expense-${Date.now()}`,
                name: expenseName,
                quantity: 1,
                cost: expenseCost,
                type: 'expense'
            }];
            handleItemsChange(newItems);
            setExpenseName('');
            setExpenseCost('');
        }
    };

    const handleAddMiscItem = () => {
        if(miscCategory.trim() && typeof miscCost === 'number' && miscCost > 0) {
            const newItems = [...task.items, {
                id: `misc-cat-${miscCategory.toLowerCase().replace(/\s/g, '-')}-${Date.now()}`,
                name: `Consumables: ${miscCategory}`,
                quantity: 1,
                cost: miscCost,
                type: 'consumable'
            }];
            handleItemsChange(newItems);
            setMiscCategory('');
            setMiscCost('');
        }
    };
    
    const handleRemoveItem = (itemId: string) => {
        const newItems = task.items.filter(item => item.id !== itemId);
        handleItemsChange(newItems);
    };

    const handleItemFieldChange = (itemId: string, field: 'description' | 'quantity' | 'cost', value: string | number) => {
        const newItems = task.items.map(item => {
            if (item.id === itemId) {
                return { ...item, [field]: value };
            }
            return item;
        });
        handleItemsChange(newItems);
    };
    
    
    const itemsSubtotal = task.items.reduce((acc, item) => acc + item.cost * item.quantity, 0);
    const taskTotal = itemsSubtotal * (task.quantity || 1);

    return (
        <AccordionItem value={task.id}>
            <div className="flex items-center">
                <AccordionTrigger className="flex-1">
                    <div className="flex items-center gap-2 flex-1">
                        <ChevronsUpDown className="h-4 w-4" />
                        <Input value={task.title} onChange={(e) => updateTask(task.id, { title: e.target.value })} className="font-semibold text-lg border-none shadow-none focus-visible:ring-0 p-0 h-auto" onClick={(e) => e.stopPropagation()} />
                         <div className="flex items-center gap-1 text-sm font-normal w-24">
                            <Label htmlFor={`task-qty-${task.id}`} className="sr-only">Qty</Label>
                            <Input
                                id={`task-qty-${task.id}`}
                                type="number"
                                value={task.quantity}
                                onChange={(e) => updateTask(task.id, { quantity: Number(e.target.value) })}
                                className="h-7 w-full text-center"
                                onClick={(e) => e.stopPropagation()}
                            />
                        </div>
                    </div>
                     <div className="flex items-center gap-2">
                        <span className="font-semibold text-lg mr-4">{formatCurrency(taskTotal)}</span>
                    </div>
                </AccordionTrigger>
                <Button variant="ghost" size="icon" onClick={() => removeTask(task.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </div>
            <AccordionContent className="pl-8 pr-2">
                <div className="space-y-2 mb-4">
                    <Label htmlFor={`task-desc-${task.id}`}>Task Description</Label>
                    <Textarea 
                        id={`task-desc-${task.id}`}
                        placeholder="Add a description for this scope of work..."
                        value={task.description || ''}
                        onChange={(e) => updateTask(task.id, { description: e.target.value })}
                    />
                </div>
                 <div className="space-y-2 mt-4">
                    {task.items.map(item => (
                        <Card key={item.id} className="p-2">
                            <div className="flex items-start justify-between text-sm">
                                <div className="flex-1 pr-4">
                                    <p className="font-semibold">{item.name} <span className="text-muted-foreground text-xs">({item.type})</span></p>
                                    <Textarea
                                        placeholder="Add description..."
                                        value={item.description || ''}
                                        onChange={(e) => handleItemFieldChange(item.id, 'description', e.target.value)}
                                        className="text-xs mt-1 h-16"
                                    />
                                </div>
                                <div className="flex items-start gap-2">
                                     <div className="w-20">
                                         <Label className="text-xs font-normal">Qty</Label>
                                        <Input type="number" value={item.quantity} onChange={(e) => handleItemFieldChange(item.id, 'quantity', Number(e.target.value))} className="h-8 text-right" />
                                     </div>
                                      <div className="w-24">
                                         <Label className="text-xs font-normal">Rate</Label>
                                        <Input type="number" value={item.cost} onChange={(e) => handleItemFieldChange(item.id, 'cost', Number(e.target.value))} className="h-8 text-right" />
                                      </div>
                                    <div className="w-28 text-right">
                                        <Label className="text-xs font-normal">Total</Label>
                                        <p className="font-medium h-8 flex items-center justify-end">{formatCurrency(item.quantity * item.cost)}</p>
                                    </div>
                                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8 mt-4" onClick={() => handleRemoveItem(item.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>

                <Tabs defaultValue="materials" className="w-full pt-4">
                    <TabsList className="grid w-full grid-cols-4">
                        <TabsTrigger value="materials">Materials</TabsTrigger>
                        <TabsTrigger value="consumables">Consumables</TabsTrigger>
                        <TabsTrigger value="services">Services</TabsTrigger>
                        <TabsTrigger value="sales_expenses">Sales Expenses</TabsTrigger>
                    </TabsList>
                    <TabsContent value="materials" className="pt-4">
                        <div className="grid grid-cols-[1fr_auto_auto_auto_auto_auto] items-end gap-2">
                            <div className="space-y-1">
                                <Label className="text-xs">Product</Label>
                                <Select onValueChange={setSelectedProduct} value={selectedProduct}>
                                    <SelectTrigger><SelectValue placeholder="Select a material" /></SelectTrigger>
                                    <SelectContent>{materialProducts.map(p => <SelectItem key={p.id} value={p.id}>{p.name} ({p.id})</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">Qty</Label>
                                <Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} className="w-20" min="1" />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">Unit</Label>
                                <Select value={productUnit} onValueChange={setProductUnit} disabled={!availableUnits || availableUnits.length === 0}><SelectTrigger className="w-24"><SelectValue placeholder="Unit" /></SelectTrigger><SelectContent>{availableUnits.map(unit => (<SelectItem key={unit.id} value={unit.name}>{unit.abbreviation}</SelectItem>))}</SelectContent></Select>
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">Rate</Label>
                                <Input readOnly value={formatCurrency(productRate)} className="w-24 bg-muted text-right" />
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">Subtotal</Label>
                                <Input value={formatCurrency(productQuantity * productRate)} readOnly className="font-semibold bg-muted text-right w-32" />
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
                                        {consumableCategories.map(c => <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>)}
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
                    <TabsContent value="services" className="pt-4">
                        <div className="flex items-end gap-2">
                            <div className="flex-1 space-y-1">
                                <Label className="text-xs">Service / Labor</Label>
                                <Select onValueChange={setSelectedProduct} value={selectedProduct}>
                                    <SelectTrigger><SelectValue placeholder="Select a service" /></SelectTrigger>
                                    <SelectContent>{serviceProducts.map(p => <SelectItem key={p.id} value={p.id}>{p.name} ({p.id})</SelectItem>)}</SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">Qty</Label>
                                <Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} className="w-20" min="1" />
                            </div>
                             <div className="space-y-1">
                                <Label className="text-xs">Unit</Label>
                                <Select value={productUnit} onValueChange={setProductUnit} disabled={!availableUnits || availableUnits.length === 0}><SelectTrigger className="w-24"><SelectValue placeholder="Unit" /></SelectTrigger><SelectContent>{availableUnits.map(unit => (<SelectItem key={unit.id} value={unit.name}>{unit.abbreviation}</SelectItem>))}</SelectContent></Select>
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">Rate</Label>
                                <Input readOnly value={formatCurrency(productRate)} className="w-24 bg-muted text-right" />
                            </div>
                            <Button type="button" onClick={handleAddBudgetItem} size="icon"><Plus className="h-4 w-4" /></Button>
                        </div>
                    </TabsContent>
                    <TabsContent value="sales_expenses" className="pt-4 space-y-2">
                        <div className="flex items-end gap-2">
                            <div className="flex-1 space-y-1"><Label htmlFor="expense-name">Expense Name</Label><Input id="expense-name" value={expenseName} onChange={e => setExpenseName(e.target.value)} placeholder="e.g. Permit Fees"/></div>
                            <div className="space-y-1"><Label htmlFor="expense-cost">Amount</Label><Input id="expense-cost" type="number" value={expenseCost} onChange={e => setExpenseCost(parseFloat(e.target.value) || '')} placeholder="e.g. 250.00" /></div>
                            <Button type="button" onClick={handleAddOtherExpense} size="icon"><Plus className="h-4 w-4" /></Button>
                        </div>
                    </TabsContent>
                </Tabs>
            </AccordionContent>
        </AccordionItem>
    )
}

export function CreateEstimationForm({ customers, estimations, employees, positions }: CreateEstimationFormProps) {
    const [state, dispatch] = useActionState(createEstimation, initialState);
    const [nextId, setNextId] = React.useState('');
    
    const [tasks, setTasks] = React.useState<EstimationTask[]>([{id: `task-${Date.now()}`, title: 'Task_001', description: '', items: [], quantity: 1}]);
    
    const [subTotal, setSubTotal] = React.useState(0);
    const [roundOff, setRoundOff] = React.useState(0);
    const [totalCost, setTotalCost] = React.useState(0);
    const [estimationDate, setEstimationDate] = React.useState<Date | undefined>(new Date());
    const [expiryDate, setExpiryDate] = React.useState<Date | undefined>();
    const [selectedCustomerId, setSelectedCustomerId] = React.useState('');
    
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);
    const { currency, appSettings } = useModules();
    const router = useRouter();

    const [allProducts, setAllProducts] = React.useState<Product[]>([]);
    const [productCategories, setProductCategories] = React.useState<ProductCategory[]>([]);
    const [allUoms, setAllUoms] = React.useState<UnitOfMeasure[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);

    const salesEmployees = React.useMemo(() => {
        const salesDepartment = "Sales";
        const salesPositions = positions.filter(p => p.department === salesDepartment).map(p => p.id);
        return employees.filter(e => salesPositions.includes(e.positionId));
    }, [employees, positions]);

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);
    
    React.useEffect(() => {
        async function fetchData() {
            setIsLoading(true);
            const [fetchedProducts, fetchedCategories, fetchedUoms] = await Promise.all([
                fetchProducts(),
                getProductCategories(),
                fetchUnits(),
            ]);
            setAllProducts(fetchedProducts);
            setProductCategories(fetchedCategories);
            setAllUoms(fetchedUoms);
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
        const newSubTotal = tasks.reduce((taskAcc, task) => {
            const itemsTotal = task.items.reduce((itemAcc, item) => itemAcc + item.cost * item.quantity, 0);
            const taskSubTotal = itemsTotal * (task.quantity || 1);
            return taskAcc + taskSubTotal;
        }, 0);
        setSubTotal(newSubTotal);
        setTotalCost(newSubTotal + roundOff);
    }, [tasks, roundOff]);

    const handleUpdateTask = (taskId: string, updatedTask: Partial<EstimationTask>) => {
        setTasks(currentTasks => currentTasks.map(task => 
            task.id === taskId ? {...task, ...updatedTask } : task
        ));
    };

    const handleAddTask = () => {
        const nextTaskNumber = tasks.length + 1;
        setTasks(currentTasks => [
            ...currentTasks,
            { id: `task-${Date.now()}`, title: `Task_${String(nextTaskNumber).padStart(3, '0')}`, description: '', items: [], quantity: 1 }
        ]);
    };

    const handleRemoveTask = (taskId: string) => {
        setTasks(currentTasks => currentTasks.filter(task => task.id !== taskId));
    };

    const termsAndConditions = appSettings?.quotationSettings?.termsAndConditions || "Default terms and conditions.";

    return (
        <form ref={formRef} action={(formData) => {
            formData.set('tasks', JSON.stringify(tasks));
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
                                <Label htmlFor="customerId">Customer Name*</Label>
                                <Select name="customerId" value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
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
                                {state.errors?.customerId && <p className="text-red-500 text-xs">{state.errors.customerId[0]}</p>}
                            </div>
                        </div>

                         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                            <div className="space-y-1">
                                <Label htmlFor="id-display">Estimation#*</Label>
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
                                <Select name="salesperson">
                                    <SelectTrigger><SelectValue placeholder="Select Salesperson" /></SelectTrigger>
                                    <SelectContent>
                                        {salesEmployees.map(emp => (
                                            <SelectItem key={emp.id} value={emp.name}>{emp.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                         </div>
                        <div className="space-y-1">
                            <Label htmlFor="estimationName">Estimation Name</Label>
                            <Input id="estimationName" name="estimationName" placeholder="Let your customer know what this Estimation is for" />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle>Estimation Breakdown</CardTitle></CardHeader>
                     <CardContent>
                        {isLoading ? (
                            <Skeleton className="h-48 w-full" />
                        ) : (
                            <Accordion type="multiple" className="w-full space-y-2" defaultValue={tasks.map(t => t.id)}>
                                {tasks.map((task) => (
                                    <TaskItem
                                        key={task.id}
                                        task={task}
                                        updateTask={handleUpdateTask}
                                        removeTask={handleRemoveTask}
                                        allProducts={allProducts}
                                        productCategories={productCategories}
                                        allUoms={allUoms}
                                        formatCurrency={formatCurrency}
                                    />
                                ))}
                            </Accordion>
                        )}
                        <Button type="button" variant="outline" onClick={handleAddTask} className="mt-4"><Plus className="h-4 w-4 mr-2"/>Add Task/Scope</Button>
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
                     <Card><CardHeader><CardTitle>Terms & Conditions</CardTitle></CardHeader><CardContent><Textarea name="termsAndConditions" defaultValue={termsAndConditions} rows={5} /></CardContent></Card>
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
