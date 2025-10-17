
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
    
    const [selectedProduct, setSelectedProduct] = React.useState<string>('');
    const [productQuantity, setProductQuantity] = React.useState(1);
    const [productUnit, setProductUnit] = React.useState('');
    const [availableUnits, setAvailableUnits] = React.useState<Unit[]>([]);
    const [unitPrice, setUnitPrice] = React.useState(0);
    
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
    
    const getBaseUnit = (unitName: string): Unit | undefined => {
        const unit = units.find(u => u.name === unitName);
        if (!unit) return undefined;
        if (unit.isBaseUnit) return unit;
        return units.find(u => u.name === unit.parentUnit);
    };

    const convertToBaseUnit = (quantity: number, unitName: string): { quantity: number, unit: string } => {
        const unit = units.find(u => u.name === unitName);
        if (!unit) return { quantity, unit: unitName };
        if (unit.isBaseUnit) {
            return { quantity, unit: unitName };
        }
        if (unit.parentUnit && unit.conversionFactor) {
            return { quantity: quantity / unit.conversionFactor, unit: unit.parentUnit };
        }
        return { quantity, unit: unitName };
    };

   React.useEffect(() => {
    const product = products.find(p => p.id === selectedProduct);
    if (product) {
        const baseUnit = getBaseUnit(product.unit);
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
        setProductUnit(product.unit);
    } else {
        setProductUnit('');
        setAvailableUnits([]);
    }
  }, [selectedProduct, products, units]);

  React.useEffect(() => {
      const product = products.find(p => p.id === selectedProduct);
      const unit = units.find(u => u.name === productUnit);

      if (product && unit) {
          if (unit.purchasePrice) {
              setUnitPrice(unit.purchasePrice);
          } else if (!unit.isBaseUnit && unit.parentUnit && unit.conversionFactor) {
              // This is a child unit. Calculate its price from the base unit's price.
              const baseUnit = units.find(u => u.name === unit.parentUnit);
              if (baseUnit && product.unit === baseUnit.name) {
                  // Product is priced by the base unit
                  setUnitPrice(product.purchasePrice / unit.conversionFactor);
              } else {
                  // Fallback or complex case not handled yet
                  setUnitPrice(product.purchasePrice);
              }
          } else if (unit.isBaseUnit) {
              // This is the base unit. Check if the product's unit is different.
              if (product.unit !== unit.name) {
                  const productUnitInfo = units.find(u => u.name === product.unit);
                  if (productUnitInfo && !productUnitInfo.isBaseUnit && productUnitInfo.parentUnit === unit.name && productUnitInfo.conversionFactor) {
                      // Product is priced by a child unit. Calculate base unit price from it.
                      setUnitPrice(product.purchasePrice * productUnitInfo.conversionFactor);
                  } else {
                      setUnitPrice(product.purchasePrice);
                  }
              } else {
                  setUnitPrice(product.purchasePrice);
              }
          } else {
              setUnitPrice(product.purchasePrice);
          }
      }
  }, [selectedProduct, productUnit, products, units]);


    const handleAddProduct = () => {
        const product = products.find(p => p.id === selectedProduct);
        if (!product || productQuantity <= 0) return;

        const { quantity: baseQuantity, unit: baseUnitName } = convertToBaseUnit(productQuantity, productUnit);
        
        const existingItemIndex = items.findIndex(i => i.productId === product.id && getBaseUnit(i.unit)?.name === baseUnitName);

        if (existingItemIndex > -1) {
            const newItems = [...items];
            const existingItem = newItems[existingItemIndex];
            
            const { quantity: existingBaseQuantity } = convertToBaseUnit(existingItem.quantity, existingItem.unit);
            const newTotalBaseQuantity = existingBaseQuantity + baseQuantity;

            newItems[existingItemIndex] = {
              ...existingItem,
              quantity: newTotalBaseQuantity,
              unit: baseUnitName, 
              unitPrice: product.purchasePrice, 
            };
            setItems(newItems);
        } else {
             const newItem: BillItem = {
                productId: product.id,
                name: product.name,
                quantity: productQuantity,
                unitPrice: unitPrice,
                unit: productUnit,
            };
            setItems([...items, newItem]);
        }
        
        setSelectedProduct('');
        setProductQuantity(1);
        setProductUnit('');
        setUnitPrice(0);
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
                           <Label htmlFor="vendorId">Vendor*</Label>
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
                                <div className="w-24 space-y-1">
                                    <Label>Unit</Label>
                                    <Select value={productUnit} onValueChange={setProductUnit} disabled={availableUnits.length <= 1}>
                                        <SelectTrigger><SelectValue placeholder="Unit" /></SelectTrigger>
                                        <SelectContent>{availableUnits.map(unit => (<SelectItem key={unit.name} value={unit.name}>{unit.abbreviation}</SelectItem>))}</SelectContent>
                                    </Select>
                                </div>
                                 <div className="w-20 space-y-1">
                                    <Label>Quantity</Label>
                                    <Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} min="1" />
                                </div>
                                <div className="w-32 space-y-1">
                                    <Label>Price</Label>
                                    <Input type="number" step="0.01" value={unitPrice} onChange={e => setUnitPrice(Number(e.target.value))} />
                                </div>
                                <div className="w-24 space-y-1">
                                  <Label>Subtotal</Label>
                                  <Input value={formatCurrency(productQuantity * unitPrice)} readOnly className="font-semibold bg-muted" />
                                </div>
                                 <Button type="button" onClick={handleAddProduct} size="icon"><Plus className="h-4 w-4" /></Button>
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
