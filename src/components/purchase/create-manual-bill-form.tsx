
'use client';

import * as React from 'react';
import { useActionState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CalendarIcon, Plus, PlusCircle, Trash2 } from 'lucide-react';
import { createManualBill, getNextBillId } from '@/app/purchase/bills/actions';
import { useToast } from '@/hooks/use-toast';
import { useModules } from '@/context/modules-context';
import type { AdhocItem, BillItem, Product, ProductCategory, Unit, UnitOfMeasure, Vendor } from '@/lib/db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../ui/card';
import { Textarea } from '../ui/textarea';
import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { useRouter } from 'next/navigation';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { AddVendorDialog } from './add-vendor-dialog';
import { AddProductDialog } from '../products/add-product-dialog';
import { getAdhocItems, getUnits as fetchUnits, getProducts as fetchProducts, getVendors as fetchVendors } from '@/lib/db';

const initialState = { message: '', errors: [], billId: '' };

function SubmitButton() {
    return <Button type="submit">Create Bill</Button>;
}

interface CreateManualBillFormProps {
    vendors: Vendor[];
    products: Product[];
    units: UnitOfMeasure[];
    onVendorCreated?: () => void;
    onProductCreated?: () => void;
}

export function CreateManualBillForm({ vendors: initialVendors, products: initialProducts, units: initialUnits, onVendorCreated, onProductCreated }: CreateManualBillFormProps) {
    const [state, dispatch] = useActionState(createManualBill, initialState);
    const [isPending, startTransition] = useTransition();
    const [nextId, setNextId] = React.useState('');
    const [items, setItems] = React.useState<BillItem[]>([]);
    const [totalAmount, setTotalAmount] = React.useState(0);
    const [billDate, setBillDate] = React.useState<Date | undefined>(new Date());
    const [dueDate, setDueDate] = React.useState<Date | undefined>(new Date());
    const [selectedVendorId, setSelectedVendorId] = React.useState('');
    
    const [selectedProduct, setSelectedProduct] = React.useState<string>('');
    const [productQuantity, setProductQuantity] = React.useState(1);
    const [productUnit, setProductUnit] = React.useState('');
    const [availableUnits, setAvailableUnits] = React.useState<Unit[]>([]);
    const [unitPrice, setUnitPrice] = React.useState(0);
    
    const [adhocItems, setAdhocItems] = React.useState<AdhocItem[]>([]);
    const [selectedAdhocItemId, setSelectedAdhocItemId] = React.useState('');
    const [adhocQuantity, setAdhocQuantity] = React.useState(1);
    const [adhocRate, setAdhocRate] = React.useState(0);
    
    const [vendors, setVendors] = React.useState(initialVendors);
    const [products, setProducts] = React.useState(initialProducts);
    const [allUoms, setAllUoms] = React.useState<UnitOfMeasure[]>(initialUnits);

    const [selectedVendor, setSelectedVendor] = React.useState<Vendor | null>(null);
    const [isAddVendorOpen, setIsAddVendorOpen] = React.useState(false);
    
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
        getAdhocItems().then(setAdhocItems);
        fetchUnits().then(setAllUoms);
        getNextBillId().then(setNextId);
    }, []);

    React.useEffect(() => {
        if (state.message) {
            if (state.errors && state.errors.length > 0) {
                toast({ variant: 'destructive', title: 'Error', description: state.message });
            } else if (state.billId) {
                toast({ title: 'Success', description: state.message });
                router.push(`/purchase/bills`);
            }
        }
    }, [state, toast, router]);

    React.useEffect(() => {
        const newTotal = items.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
        setTotalAmount(newTotal);
    }, [items]);

    const getUnitFamily = React.useCallback((productUnitName: string): Unit[] => {
        if (!productUnitName || allUoms.length === 0) return [];
        const uomGroup = allUoms.find(uom => uom.baseUnit === productUnitName);
        return uomGroup ? uomGroup.units : [];
    }, [allUoms]);
    
    const getPriceInBase = React.useCallback((price: number, unitName: string, uoms: UnitOfMeasure[]): number => {
        const uomGroup = uoms.find(uom => uom.units.some((u: Unit) => u.name === unitName));
        if (!uomGroup) return price;

        const findUnit = (name: string): Unit | undefined => uomGroup.units.find(u => u.name === name);
        let currentUnit = findUnit(unitName);
        if (!currentUnit) return price;

        let basePrice = price;
        while(currentUnit && !currentUnit.isBaseUnit && currentUnit.parentUnit) {
            basePrice /= (currentUnit.conversionFactor || 1);
            currentUnit = findUnit(currentUnit.parentUnit);
        }
        return basePrice;
    }, []);

    const getConversionFactorFromBase = React.useCallback((unitName: string, baseUnitName: string, uoms: UnitOfMeasure[]): number => {
        const uomGroup = uoms.find(uom => uom.baseUnit === baseUnitName);
        if (!uomGroup || unitName === baseUnitName) return 1;

        const findUnit = (name: string): Unit | undefined => uomGroup.units.find(u => u.name === name);
        let targetUnit = findUnit(unitName);
        if (!targetUnit) return 1;

        let factor = 1;
        const path = [targetUnit];
        while (targetUnit && !targetUnit.isBaseUnit && targetUnit.parentUnit) {
            const parent = findUnit(targetUnit.parentUnit);
            if (!parent) break;
            path.unshift(parent);
            targetUnit = parent;
        }

        for (const unit of path) {
            if (!unit.isBaseUnit) {
                 factor *= unit.factor;
            }
        }
        
        return factor;
    }, []);

    React.useEffect(() => {
        const product = products.find(p => p.id === selectedProduct);
        if (product) {
            setAvailableUnits(getUnitFamily(product.unit));
            setProductUnit(product.unit);
        } else {
            setProductUnit('');
            setAvailableUnits([]);
        }
    }, [selectedProduct, products, getUnitFamily]);

    React.useEffect(() => {
        const product = products.find(p => p.id === selectedProduct);
        if (!product || !productUnit) {
            setUnitPrice(0);
            return;
        }
        
        const pricePerBaseUnit = getPriceInBase(product.purchasePrice, product.unit, allUoms);
        const conversionFactor = getConversionFactorFromBase(productUnit, product.unit, allUoms);

        setUnitPrice(pricePerBaseUnit * conversionFactor);
    }, [selectedProduct, productUnit, products, allUoms, getPriceInBase, getConversionFactorFromBase]);
  
  React.useEffect(() => {
    if (selectedAdhocItemId) {
      const adhocItem = adhocItems.find(item => item.id === selectedAdhocItemId);
      if (adhocItem) {
        setAdhocRate(adhocItem.defaultCost);
      }
    }
  }, [selectedAdhocItemId, adhocItems]);

  const handleAddProduct = () => {
    const product = products.find(p => p.id === selectedProduct);
    if (!product || productQuantity <= 0 || !productUnit) return;

    const existingItemIndex = items.findIndex(
      (item) => item.productId === product.id && item.unit === productUnit
    );

    if (existingItemIndex > -1) {
      const newItems = [...items];
      newItems[existingItemIndex].quantity += productQuantity;
      setItems(newItems);
    } else {
      const newItem: BillItem = {
        productId: product.id,
        name: product.name,
        quantity: productQuantity,
        unitPrice: unitPrice,
        unit: productUnit,
      };
      setItems(prevItems => [...prevItems, newItem]);
    }
    
    setSelectedProduct('');
    setProductQuantity(1);
    setProductUnit('');
    setUnitPrice(0);
  };
    
  const handleAddAdhocItem = () => {
    const adhocItem = adhocItems.find(i => i.id === selectedAdhocItemId);
    if (!adhocItem || adhocQuantity <= 0 || adhocRate < 0) return;
    const newItem: BillItem = {
        productId: adhocItem.id,
        name: adhocItem.name,
        quantity: adhocQuantity,
        unitPrice: adhocRate,
        unit: 'unit',
    };
    setItems(prevItems => [...prevItems, newItem]);
    setSelectedAdhocItemId('');
    setAdhocQuantity(1);
    setAdhocRate(0);
  };


    const handleRemoveItem = (index: number) => {
        const newItems = [...items];
        newItems.splice(index, 1);
        setItems(newItems);
    };

    const handleVendorCreated = async () => {
        if(onVendorCreated) onVendorCreated();
        const updatedVendors = await fetchVendors();
        setVendors(updatedVendors);
        const newVendor = updatedVendors[updatedVendors.length - 1];
        if (newVendor) {
            setSelectedVendorId(newVendor.id);
        }
    };

     const handleProductCreated = async () => {
        if(onProductCreated) onProductCreated();
        const updatedProducts = await fetchProducts();
        setProducts(updatedProducts);
    };

    return (
        <>
            <form ref={formRef} action={(formData) => {
                formData.set('items', JSON.stringify(items));
                dispatch(formData);
            }}>
                <Card>
                    <CardHeader>
                        <CardTitle>Create Manual Bill</CardTitle>
                        <CardDescription>Record a bill received from a vendor without a Purchase Order.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <input type="hidden" name="id" value={nextId} />
                        <input type="hidden" name="totalAmount" value={totalAmount} />
                        <input type="hidden" name="billDate" value={billDate ? format(billDate, 'yyyy-MM-dd') : ''} />
                        <input type="hidden" name="dueDate" value={dueDate ? format(dueDate, 'yyyy-MM-dd') : ''} />
                        <input type="hidden" name="vendorId" value={selectedVendorId} />

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="id-display">Bill ID</Label>
                                <Input id="id-display" value={nextId} readOnly className="font-mono bg-muted" />
                            </div>
                            <div className="space-y-2">
                               <Label htmlFor="vendorId">Vendor*</Label>
                                 <div className="flex items-center gap-2">
                                    <Select name="vendorId" value={selectedVendorId} onValueChange={setSelectedVendorId}>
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
                                    <Button type="button" variant="outline" size="icon" onClick={() => setIsAddVendorOpen(true)}>
                                        <PlusCircle className="h-4 w-4" />
                                    </Button>
                                </div>
                                {state.errors?.find(e => e.path.includes('vendorId')) && <p className="text-red-500 text-xs">{state.errors?.find(e => e.path.includes('vendorId'))?.message}</p>}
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
                                    <div key={index} className="flex items-center justify-between p-2 bg-muted/50 rounded-md">
                                        <span>{item.name}</span>
                                        <div className="flex items-center gap-4">
                                            <span>{item.quantity} {item.unit} x {formatCurrency(item.unitPrice)} = {formatCurrency(item.quantity * item.unitPrice)}</span>
                                            <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveItem(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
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
                                     <div className="grid grid-cols-[1fr_auto_auto_auto_auto_auto] items-end gap-2">
                                        <div className="space-y-1">
                                            <Label className="text-xs">Product</Label>
                                            <div className="flex items-center">
                                                <Select onValueChange={setSelectedProduct} value={selectedProduct}>
                                                    <SelectTrigger><SelectValue placeholder="Select a product" /></SelectTrigger>
                                                    <SelectContent>
                                                        {products.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                                                    </SelectContent>
                                                </Select>
                                                 <AddProductDialog onProductCreated={handleProductCreated} />
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-xs">Quantity</Label>
                                            <Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} className="w-20" min="1" />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-xs">Unit</Label>
                                            <Select value={productUnit} onValueChange={setProductUnit} disabled={availableUnits.length === 0}>
                                                <SelectTrigger className="w-24"><SelectValue placeholder="Unit" /></SelectTrigger>
                                                <SelectContent>{availableUnits.map(unit => (<SelectItem key={unit.id} value={unit.name}>{unit.abbreviation}</SelectItem>))}</SelectContent>
                                            </Select>
                                        </div>
                                         <div className="space-y-1">
                                            <Label className="text-xs">Price</Label>
                                            <Input type="number" step="0.01" value={unitPrice} onChange={e => setUnitPrice(Number(e.target.value))} className="w-28"/>
                                        </div>
                                         <div className="space-y-1">
                                    <Label className="text-xs">Subtotal</Label>
                                    <Input value={formatCurrency(productQuantity * unitPrice)} readOnly className="font-semibold bg-muted text-right w-32" />
                                    </div>
                                        <Button type="button" onClick={handleAddProduct} size="icon" className="bg-blue-600 hover:bg-blue-700 text-white"><Plus className="h-4 w-4" /></Button>
                                    </div>
                                </TabsContent>
                                <TabsContent value="adhoc" className="pt-4 space-y-2">
                                    <div className="flex items-end gap-2">
                                        <div className="flex-1 space-y-1">
                                            <Label className="text-xs">Item</Label>
                                            <Select onValueChange={setSelectedAdhocItemId} value={selectedAdhocItemId}>
                                                <SelectTrigger><SelectValue placeholder="Select an ad-hoc item" /></SelectTrigger>
                                                <SelectContent>
                                                    {adhocItems.map(item => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-1"><Label className="text-xs">Quantity</Label><Input type="number" value={adhocQuantity} onChange={e => setAdhocQuantity(Number(e.target.value))} className="w-24" min="1" /></div>
                                        <div className="space-y-1"><Label className="text-xs">Rate</Label><Input type="number" value={adhocRate} onChange={e => setAdhocRate(Number(e.target.value))} className="w-28" /></div>
                                    </div>
                                    <div className="flex justify-end">
                                        <Button type="button" onClick={handleAddAdhocItem}><Plus className="h-4 w-4 mr-2" />Add</Button>
                                    </div>
                                </TabsContent>
                            </Tabs>
                        </Card>
                        {state.errors?.find(e => e.path.includes('items')) && <p className="text-red-500 text-xs text-center pt-2">{state.errors?.find(e => e.path.includes('items'))?.message}</p>}
                        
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
            <AddVendorDialog isOpen={isAddVendorOpen} setIsOpen={setIsAddVendorOpen} onVendorCreated={handleVendorCreated} />
            <AddProductDialog onProductCreated={handleProductCreated} />
        </>
    );
}
