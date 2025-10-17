
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Trash2, CalendarIcon, PlusCircle } from 'lucide-react';
import { createManualBill, getNextBillId } from '@/app/purchase/bills/actions';
import { useToast } from '@/hooks/use-toast';
import { useModules } from '@/context/modules-context';
import type { BillItem, Product, Vendor, Unit } from '@/lib/db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../ui/card';
import { Textarea } from '../ui/textarea';
import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { useRouter } from 'next/navigation';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, addDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { AddVendorDialog } from './add-vendor-dialog';
import { AddProductDialog } from '../products/add-product-dialog';

const initialState = { message: '', errors: [], billId: '' };

function SubmitButton() {
    return <Button type="submit">Create Bill</Button>;
}

interface CreateManualBillFormProps {
    vendors: Vendor[];
    products: Product[];
    units: Unit[];
    onVendorCreated?: () => void;
    onProductCreated?: () => void;
}

export function CreateManualBillForm({ vendors, products, units, onVendorCreated, onProductCreated }: CreateManualBillFormProps) {
    const [state, dispatch] = useActionState(createManualBill, initialState);
    const [nextId, setNextId] = React.useState('');
    const [items, setItems] = React.useState<BillItem[]>([]);
    const [totalAmount, setTotalAmount] = React.useState(0);
    const [billDate, setBillDate] = React.useState<Date | undefined>(new Date());
    const [dueDate, setDueDate] = React.useState<Date | undefined>(addDays(new Date(), 30));
    
    // State for adding a product item
    const [selectedProduct, setSelectedProduct] = React.useState<string>('');
    const [productQuantity, setProductQuantity] = React.useState(1);
    const [productUnit, setProductUnit] = React.useState('');
    const [availableUnits, setAvailableUnits] = React.useState<Unit[]>([]);
    
    // State for adding an ad-hoc item
    const [adhocName, setAdhocName] = React.useState('');
    const [adhocQuantity, setAdhocQuantity] = React.useState(1);
    const [adhocRate, setAdhocRate] = React.useState(0);
    const [adhocUnit, setAdhocUnit] = React.useState('');

    const [isAddProductOpen, setIsAddProductOpen] = React.useState(false);
    
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);
    const { currency } = useModules();
    const router = useRouter();

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    React.useEffect(() => {
        if (state.message) {
            if (state.errors && state.errors.length > 0) {
                toast({ variant: 'destructive', title: 'Error', description: state.message });
            } else if (state.message) {
                toast({ title: 'Success', description: state.message });
                if (state.billId) {
                    router.push(`/purchase/bills`);
                }
            }
        }
    }, [state, toast, router]);

    React.useEffect(() => {
        getNextBillId().then(setNextId);
    }, []);

    React.useEffect(() => {
        const newTotal = items.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
        setTotalAmount(newTotal);
    }, [items]);

    React.useEffect(() => {
        const product = products.find(p => p.id === selectedProduct);
        if (product) {
            setProductUnit(product.unit);
            const baseUnit = units.find(u => u.name === product.unit && u.isBaseUnit);
            if (baseUnit) {
                const relatedUnits = [baseUnit, ...units.filter(u => u.parentUnit === baseUnit.name)];
                setAvailableUnits(relatedUnits);
            } else {
                 const parentUnitName = units.find(u => u.name === product.unit)?.parentUnit;
                 if(parentUnitName){
                    const base = units.find(u => u.name === parentUnitName);
                    if(base){
                        const related = [base, ...units.filter(u => u.parentUnit === base.name)];
                        setAvailableUnits(related);
                    } else {
                         setAvailableUnits(units.filter(u => u.name === product.unit));
                    }
                 } else {
                    setAvailableUnits(units.filter(u => u.name === product.unit));
                 }
            }
        } else {
            setProductUnit('');
            setAvailableUnits([]);
        }
    }, [selectedProduct, products, units]);

    const handleAddProduct = () => {
        const product = products.find(p => p.id === selectedProduct);
        if (!product || productQuantity <= 0) return;

        const selectedUnitInfo = units.find(u => u.name === productUnit);
        if (!selectedUnitInfo) return;

        let finalUnitPrice = product.purchasePrice;
        let finalUnit = product.unit;

        // If a different unit is selected, calculate the price for that unit
        if (productUnit !== product.unit) {
            const productBaseUnit = units.find(u => u.name === product.unit);
            
            if (selectedUnitInfo.isBaseUnit && productBaseUnit && !productBaseUnit.isBaseUnit && productBaseUnit.conversionFactor) {
                // Converting from child to parent
                finalUnitPrice = product.purchasePrice * productBaseUnit.conversionFactor;
                finalUnit = selectedUnitInfo.name;
            } else if (!selectedUnitInfo.isBaseUnit && selectedUnitInfo.conversionFactor) {
                // Converting from parent to child, or child to other child (via parent)
                let priceInBaseUnit = product.purchasePrice;
                if(productBaseUnit && !productBaseUnit.isBaseUnit && productBaseUnit.conversionFactor){
                    // selected product is already a child, convert its price to base price
                    priceInBaseUnit = product.purchasePrice * productBaseUnit.conversionFactor;
                }
                finalUnitPrice = priceInBaseUnit / selectedUnitInfo.conversionFactor;
                finalUnit = selectedUnitInfo.name;
            }
        }
        
        const existingItemIndex = items.findIndex(i => i.productId === product.id && i.unit === finalUnit);

        let newItems = [...items];

        if (existingItemIndex > -1) {
            newItems[existingItemIndex].quantity += productQuantity;
        } else {
            newItems.push({
                productId: product.id,
                name: product.name,
                quantity: productQuantity,
                unitPrice: finalUnitPrice,
                unit: finalUnit,
            });
        }
    
        setItems(newItems);
        setSelectedProduct('');
        setProductQuantity(1);
        setProductUnit('');
    };


    const handleAddAdhocItem = () => {
        if (!adhocName || adhocQuantity <= 0 || adhocRate < 0) return;
        const newItem: BillItem = {
            productId: `adhoc-${Date.now()}`,
            name: adhocName,
            quantity: adhocQuantity,
            unitPrice: adhocRate,
            unit: adhocUnit || 'unit',
        };
        setItems(prevItems => [...prevItems, newItem]);
        setAdhocName('');
        setAdhocQuantity(1);
        setAdhocRate(0);
        setAdhocUnit('');
    };
    
    const handleRemoveItem = (productId: string, unit: string) => {
        setItems(items.filter(item => !(item.productId === productId && item.unit === unit)));
    };

    return (
        <>
        <form ref={formRef} action={dispatch}>
            <Card>
                <CardHeader>
                    <CardTitle>Create Manual Bill</CardTitle>
                    <CardDescription>Record a bill received from a vendor without a Purchase Order.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <input type="hidden" name="id" value={nextId} />
                    <input type="hidden" name="items" value={JSON.stringify(items)} />
                    <input type="hidden" name="totalAmount" value={totalAmount} />
                    <input type="hidden" name="billDate" value={billDate ? format(billDate, 'yyyy-MM-dd') : ''} />
                    <input type="hidden" name="dueDate" value={dueDate ? format(dueDate, 'yyyy-MM-dd') : ''} />
                    
                    <div className="grid grid-cols-2 gap-4">
                         <div className="space-y-2">
                            <Label htmlFor="id-display">Bill ID</Label>
                            <Input id="id-display" value={nextId} readOnly className="font-mono bg-muted" />
                        </div>
                        <div className="space-y-2">
                           <Label htmlFor="vendorId">Vendor</Label>
                             <div className="flex items-center gap-2">
                                <Select name="vendorId">
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a vendor" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {vendors.map(v => (
                                            <SelectItem key={v.id} value={v.id}>
                                                {v.displayName || v.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                 <AddVendorDialog onVendorCreated={onVendorCreated} />
                            </div>
                        </div>
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                           <Label>Bill Date</Label>
                           <Popover>
                               <PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !billDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{billDate ? format(billDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger>
                               <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={billDate} onSelect={setBillDate} initialFocus /></PopoverContent>
                           </Popover>
                       </div>
                        <div className="space-y-2">
                           <Label>Due Date</Label>
                           <Popover>
                               <PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !dueDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{dueDate ? format(dueDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger>
                               <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dueDate} onSelect={setDueDate} initialFocus /></PopoverContent>
                           </Popover>
                       </div>
                    </div>
                    <div className="space-y-2">
                        <Label>Bill Items</Label>
                        <div className="rounded-md border p-2 space-y-2">
                            {items.map((item, index) => (
                                <div key={`${item.productId}-${item.unit}-${index}`} className="flex items-center justify-between p-2 bg-muted/50 rounded-md">
                                    <span>{item.name}</span>
                                    <div className="flex items-center gap-4">
                                        <span>{item.quantity} {item.unit} x {formatCurrency(item.unitPrice)} = {formatCurrency(item.quantity * item.unitPrice)}</span>
                                        <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveItem(item.productId, item.unit)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                    </div>
                                </div>
                            ))}
                            {items.length === 0 && <p className="text-sm text-center text-muted-foreground p-4">No items added yet.</p>}
                        </div>
                    </div>
                    
                    <Card className="p-4">
                      <Tabs defaultValue="product" className="w-full">
                          <TabsList className="grid w-full grid-cols-2">
                              <TabsTrigger value="product">Add Product</TabsTrigger>
                              <TabsTrigger value="adhoc">Add Ad-hoc Item</TabsTrigger>
                          </TabsList>
                          <TabsContent value="product" className="pt-4">
                              <div className="flex items-end gap-2">
                                  <div className="flex-1 space-y-1">
                                      <Label>Product</Label>
                                      <div className="flex items-center gap-2">
                                          <Select onValueChange={setSelectedProduct} value={selectedProduct}>
                                              <SelectTrigger><SelectValue placeholder="Select a product" /></SelectTrigger>
                                              <SelectContent>
                                                  {products.map(p => <SelectItem key={p.id} value={p.id}>{p.name} ({formatCurrency(p.purchasePrice)} / {p.unit})</SelectItem>)}
                                              </SelectContent>
                                          </Select>
                                           <Button variant="outline" size="icon" type="button" onClick={() => setIsAddProductOpen(true)}>
                                              <PlusCircle className="h-4 w-4" />
                                          </Button>
                                      </div>
                                  </div>
                                   <div className="space-y-1">
                                        <Label>Quantity</Label>
                                        <Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} className="w-24" min="1" />
                                    </div>
                                    <div className="w-28 space-y-1">
                                        <Label>Unit</Label>
                                        <Select value={productUnit} onValueChange={setProductUnit} disabled={availableUnits.length === 0}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Unit" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {availableUnits.map(unit => (
                                                    <SelectItem key={unit.name} value={unit.name}>{unit.name} ({unit.abbreviation})</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                  <Button type="button" onClick={handleAddProduct}><Plus className="h-4 w-4 mr-2" />Add</Button>
                              </div>
                          </TabsContent>
                        <TabsContent value="adhoc" className="pt-4 space-y-2">
                            <div className="flex items-end gap-2">
                                <div className="flex-1 space-y-1"><Label>Item Name</Label><Input value={adhocName} onChange={e => setAdhocName(e.target.value)} /></div>
                                <div className="space-y-1"><Label>Quantity</Label><Input type="number" value={adhocQuantity} onChange={e => setAdhocQuantity(Number(e.target.value))} className="w-24" min="1" /></div>
                                <div className="space-y-1"><Label>Unit</Label><Input value={adhocUnit} onChange={e => setAdhocUnit(e.target.value)} className="w-20" placeholder="e.g. pcs" /></div>
                                <div className="space-y-1"><Label>Unit Price</Label><Input type="number" value={adhocRate} onChange={e => setAdhocRate(Number(e.target.value))} className="w-28" /></div>
                            </div>
                            <div className="flex justify-end">
                                <Button type="button" onClick={handleAddAdhocItem}><Plus className="h-4 w-4 mr-2" />Add</Button>
                            </div>
                        </TabsContent>
                    </Tabs>
                    </Card>
                    
                    <div className="space-y-2">
                        <Label>Notes</Label>
                        <Textarea name="notes" placeholder="Optional notes for the bill..." />
                    </div>
                    <div className="flex justify-end">
                        <div className="text-right space-y-1 p-4 rounded-md border w-64 bg-background">
                            <div className="flex justify-between font-bold text-lg"><span>Total:</span><span>{formatCurrency(totalAmount)}</span></div>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="justify-end gap-2">
                     <Button variant="outline" asChild>
                        <Link href="/purchase/bills">Cancel</Link>
                    </Button>
                    <SubmitButton />
                </CardFooter>
            </Card>
        </form>
        <AddProductDialog isOpen={isAddProductOpen} setIsOpen={setIsAddProductOpen} onProductCreated={onProductCreated} />
        </>
    );
}
