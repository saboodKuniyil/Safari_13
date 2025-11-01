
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
import type { Product, Customer, EstimationItem, ProductCategory, EstimationTask, Estimation, Employee, Position, Unit, UnitOfMeasure, Project } from '@/lib/db';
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

const initialState = { message: '', errors: {}, quotationId: '' };

interface CreateQuotationFormProps {
    customers: Customer[];
    products: Product[];
    projects: Project[];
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
    const [subTotal, setSubTotal] = React.useState(0);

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

    React.useEffect(() => {
        setSubTotal(productQuantity * productRate);
    }, [productQuantity, productRate]);

    const handleItemsChange = (newItems: EstimationItem[]) => {
        updateTask(task.id, { items: newItems });
    };

    const handleAddBudgetItem = () => {
        const product = allProducts.find(p => p.id === selectedProduct);
        if (!product) return;

        const newItems = [...task.items, {
            id: `${'${product.id}'}-${Date.now()}`,
            name: product.name,
            quantity: productQuantity,
            cost: productRate,
            type: product.type === 'Service' ? 'labor' : 'product',
            productId: product.id,
            unit: productUnit,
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

    const handleItemFieldChange = (itemId: string, field: 'quantity' | 'cost', value: string | number) => {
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
                <div className="space-y-2 mt-4">
                    <div className="grid grid-cols-[1fr_80px_80px_80px_80px_40px] gap-x-2 px-2 text-xs text-muted-foreground font-medium border-b pb-2">
                        <span>Item Details</span>
                        <span className="text-center">Qty</span>
                        <span className="text-center">Unit</span>
                        <span className="text-center">Rate</span>
                        <span className="text-center">Total</span>
                        <span></span>
                    </div>
                    {task.items.map(item => (
                         <div key={item.id} className="grid grid-cols-[1fr_80px_80px_80px_80px_40px] gap-x-2 items-center py-1">
                            <p className="font-semibold text-sm">{item.name} <span className="text-muted-foreground text-xs">({item.type})</span></p>
                            <Input type="number" value={item.quantity} onChange={(e) => handleItemFieldChange(item.id, 'quantity', Number(e.target.value))} className="h-8 text-center" />
                            <span className="text-center text-sm">{item.unit || 'N/A'}</span>
                            <Input type="number" value={item.cost} onChange={(e) => handleItemFieldChange(item.id, 'cost', Number(e.target.value))} className="h-8 text-center" />
                            <p className="font-medium h-8 flex items-center justify-center text-sm pr-2">{formatCurrency(item.quantity * item.cost)}</p>
                            <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleRemoveItem(item.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </div>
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
                                <Input value={formatCurrency(subTotal)} readOnly className="font-semibold bg-muted text-right w-32" />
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
                        <div className="grid grid-cols-[1fr_auto_auto_auto_auto] items-end gap-2">
                            <div className="space-y-1">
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

export function CreateQuotationForm({ customers, products, projects, estimations, employees, positions }: CreateQuotationFormProps) {
    const [state, dispatch] = useActionState(createQuotationFromScratch, initialState);
    const [nextId, setNextId] = React.useState('');
    const [items, setItems] = React.useState<EstimationItem[]>([]);
    const [totalCost, setTotalCost] = React.useState(0);
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);
    const { currency } = useModules();
    const router = useRouter();

    React.useEffect(() => {
        if (state.message) {
            if (state.errors && Object.keys(state.errors).length > 0) {
                toast({ variant: 'destructive', title: 'Error', description: state.message });
            } else if (state.message) {
                toast({ title: 'Success', description: state.message, variant: 'success' });
                if (state.quotationId) {
                    router.push(`/sales/quotations`);
                }
            }
        }
    }, [state, toast, router]);

    React.useEffect(() => {
        getNextQuotationId().then(setNextId);
    }, []);

    React.useEffect(() => {
        const newTotal = items.reduce((acc, item) => acc + (item.quantity * item.cost), 0);
        setTotalCost(newTotal);
    }, [items]);

    const handleAddItem = (item: EstimationItem) => {
        setItems(prev => [...prev, item]);
    };
    
    const handleRemoveItem = (itemId: string) => {
        setItems(items.filter(item => item.id !== itemId));
    };

    return (
        <form ref={formRef} action={dispatch}>
            <Card>
                <CardHeader>
                    <CardTitle>Create Quotation from Scratch</CardTitle>
                    <CardDescription>Build a quotation by adding products or custom line items.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <input type="hidden" name="id" value={nextId} />
                    <input type="hidden" name="items" value={JSON.stringify(items)} />
                    <input type="hidden" name="totalCost" value={totalCost} />
                    
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="projectName">Project Name</Label>
                            <Input id="projectName" name="projectName" />
                        </div>
                         <div className="space-y-2">
                           <Label htmlFor="customer">Customer</Label>
                           <Select name="customer">
                               <SelectTrigger><SelectValue placeholder="Select a customer" /></SelectTrigger>
                               <SelectContent>{customers.map(c => <SelectItem key={c.id} value={c.id}>{c.displayName || c.name}</SelectItem>)}</SelectContent>
                           </Select>
                       </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Quotation Items</Label>
                        <div className="rounded-md border p-2 space-y-2">
                            {items.map((item, index) => (
                                <div key={index} className="flex items-center justify-between p-2 bg-muted/50 rounded-md">
                                    <span>{item.name}</span>
                                    <div className="flex items-center gap-4">
                                        <span>{item.quantity} x {formatCurrency(item.cost)} = {formatCurrency(item.quantity * item.cost)}</span>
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
                            {/* ... Product adding UI ... */}
                        </TabsContent>
                        <TabsContent value="adhoc" className="pt-4 space-y-2">
                             {/* ... Ad-hoc adding UI ... */}
                        </TabsContent>
                    </Tabs>
                    
                    <div className="flex justify-end">
                        <div className="text-right space-y-1 p-4 rounded-md border w-64 bg-background">
                            <div className="flex justify-between font-bold text-lg"><span>Total:</span><span>{formatCurrency(totalCost)}</span></div>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="justify-end gap-2">
                     <Button variant="outline" asChild>
                        <Link href="/sales/quotations">Cancel</Link>
                    </Button>
                    <Button type="submit">Save Quotation</Button>
                </CardFooter>
            </Card>
        </form>
    );
}
