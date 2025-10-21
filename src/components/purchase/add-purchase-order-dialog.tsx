
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CalendarIcon, PlusCircle, Plus, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import type { Vendor, Product, PurchaseOrderItem, Unit, AdhocItem } from '@/lib/db';
import { useModules } from '@/context/modules-context';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, addDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { getNextPurchaseOrderId, createPurchaseOrder } from '@/app/purchase/orders/actions';
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from '../ui/table';
import { getUnits, getVendors, getAdhocItems } from '@/lib/db';
import { AddVendorDialog } from './add-vendor-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { AddProductDialog } from '../products/add-product-dialog';
import { Card } from '../ui/card';

const initialState = { message: '', errors: [] };

interface AddPurchaseOrderDialogProps {
    vendors: Vendor[];
    products: Product[];
    onOrderCreated?: () => void;
}

export function AddPurchaseOrderDialog({ vendors: initialVendors, products, onOrderCreated }: AddPurchaseOrderDialogProps) {
  const [state, dispatch] = useActionState(createPurchaseOrder, initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const [nextId, setNextId] = React.useState('');
  const [orderDate, setOrderDate] = React.useState<Date | undefined>(new Date());
  const [expectedDeliveryDate, setExpectedDeliveryDate] = React.useState<Date | undefined>();
  const [items, setItems] = React.useState<PurchaseOrderItem[]>([]);
  const [totalAmount, setTotalAmount] = React.useState(0);
  
  const [selectedProduct, setSelectedProduct] = React.useState('');
  const [productQuantity, setProductQuantity] = React.useState(1);
  const [productUnitPrice, setProductUnitPrice] = React.useState(0);
  const [allUnits, setAllUnits] = React.useState<Unit[]>([]);
  const [productUnit, setProductUnit] = React.useState('');
  const [availableUnits, setAvailableUnits] = React.useState<Unit[]>([]);
  
  const [adhocItems, setAdhocItems] = React.useState<AdhocItem[]>([]);
  const [selectedAdhocItemId, setSelectedAdhocItemId] = React.useState('');
  const [adhocQuantity, setAdhocQuantity] = React.useState(1);
  const [adhocRate, setAdhocRate] = React.useState(0);

  const [vendors, setVendors] = React.useState(initialVendors);
  const [selectedVendorId, setSelectedVendorId] = React.useState('');
  const [isAddVendorOpen, setIsAddVendorOpen] = React.useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = React.useState(false);

  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const { currency } = useModules();

  const handleVendorCreated = async () => {
    const updatedVendors = await getVendors();
    setVendors(updatedVendors);
    const newVendor = updatedVendors[updatedVendors.length - 1];
    if (newVendor) {
      setSelectedVendorId(newVendor.id);
    }
  };
  
  React.useEffect(() => {
      if (isOpen) {
          getUnits().then(setAllUnits);
          getAdhocItems().then(setAdhocItems);
      }
  }, [isOpen]);

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const resetForm = React.useCallback(() => {
    formRef.current?.reset();
    setOrderDate(new Date());
    setExpectedDeliveryDate(undefined);
    setItems([]);
    setSelectedVendorId('');
    setSelectedProduct('');
    setProductQuantity(1);
    setProductUnit('');
    setProductUnitPrice(0);
    setSelectedAdhocItemId('');
    setAdhocQuantity(1);
    setAdhocRate(0);
  }, []);

  React.useEffect(() => {
    if (state.message) {
      if (state.errors && state.errors.length > 0) {
        const errorMessages = state.errors.map(e => e.message).join('\n');
        toast({ variant: 'destructive', title: 'Error', description: errorMessages });
      } else {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
        resetForm();
        onOrderCreated?.();
      }
    }
  }, [state, toast, resetForm, onOrderCreated]);

  React.useEffect(() => {
    if (isOpen) {
      getNextPurchaseOrderId().then(setNextId);
    }
  }, [isOpen]);
  
  React.useEffect(() => {
    const total = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    setTotalAmount(total);
  }, [items]);
  
  const getBaseUnit = React.useCallback((unitName: string): Unit | undefined => {
    let currentUnit = allUnits.find(u => u.name === unitName);
    if (!currentUnit) return undefined;

    while (currentUnit && !currentUnit.isBaseUnit && currentUnit.parentUnit) {
      const parent = allUnits.find(u => u.name === currentUnit!.parentUnit);
      if (!parent) break; // Should not happen with consistent data
      currentUnit = parent;
    }
    
    // Now we should be at the top-level parent, but the base unit might be this one or a child.
    // Let's find the one with isBaseUnit: true in the family.
    const familyRoot = currentUnit;
    const toCheck = [familyRoot];
    const checked = new Set<string>();

    while(toCheck.length > 0) {
        const unit = toCheck.pop();
        if(!unit || checked.has(unit.name)) continue;
        checked.add(unit.name);
        
        if (unit.isBaseUnit) return unit;
        
        const children = allUnits.filter(u => u.parentUnit === unit.name);
        toCheck.push(...children);
    }

    return familyRoot; // Fallback to the top-level unit if no explicit base is found.
  }, [allUnits]);

  React.useEffect(() => {
    const product = products.find(p => p.id === selectedProduct);
    if (product && allUnits.length > 0) {
        const baseUnit = getBaseUnit(product.unit);
        let family: Unit[] = [];
        if (baseUnit) {
            const familySet = new Set<Unit>();
            const toProcess: Unit[] = [baseUnit];
            const processed = new Set<string>();
            while(toProcess.length > 0) {
              const current = toProcess.pop()!;
              if (processed.has(current.name)) continue;
              processed.add(current.name);
              familySet.add(current);
              const children = allUnits.filter(u => u.parentUnit === current.name);
              toProcess.push(...children);
            }
             family = Array.from(familySet);
        } else {
            family = allUnits.filter(u => u.name === product.unit);
        }
        setAvailableUnits(family);
        setProductUnit(product.unit);
    } else {
        setProductUnit('');
        setAvailableUnits([]);
    }
}, [selectedProduct, products, allUnits, getBaseUnit]);


  const calculatePrice = React.useCallback((product: Product, targetUnitName: string) => {
    const pricingUnit = allUnits.find(u => u.name === product.unit);
    if (!pricingUnit) return product.purchasePrice;

    // 1. Get price in the absolute base unit of the family
    let pricePerBase = product.purchasePrice;
    let currentUnit = pricingUnit;
    while(currentUnit && !currentUnit.isBaseUnit) {
        pricePerBase = pricePerBase * (currentUnit.conversionFactor || 1);
        currentUnit = allUnits.find(u => u.name === currentUnit!.parentUnit);
        if (!currentUnit) break; // Reached top of this branch
    }
    
    // 2. Calculate price for the target unit from the base unit price
    const targetUnit = allUnits.find(u => u.name === targetUnitName);
    if (!targetUnit || targetUnit.isBaseUnit) return pricePerBase;

    let finalPrice = pricePerBase;
    let tempUnit = targetUnit;
    let path = [targetUnit];
    
    // Build path from target to base
    while(tempUnit && !tempUnit.isBaseUnit && tempUnit.parentUnit) {
        const parent = allUnits.find(u => u.name === tempUnit!.parentUnit);
        if (!parent) break;
        path.unshift(parent);
        tempUnit = parent;
    }
    
    // Calculate price along the path from base to target
    for(const unit of path) {
       if(!unit.isBaseUnit) {
           finalPrice = finalPrice / (unit.conversionFactor || 1);
       }
    }
    
    return finalPrice;

  }, [allUnits]);

  React.useEffect(() => {
      const product = products.find(p => p.id === selectedProduct);
      if (product && productUnit) {
          const price = calculatePrice(product, productUnit);
          setProductUnitPrice(price);
      } else {
          setProductUnitPrice(0);
      }
  }, [selectedProduct, productUnit, products, calculatePrice]);

  
  const getQuantityInBaseUnit = React.useCallback((quantity: number, unitName: string): { baseQuantity: number; baseUnit: Unit } => {
    const selectedUnit = allUnits.find(u => u.name === unitName);
    if (!selectedUnit) throw new Error("Unit not found");

    let baseQuantity = quantity;
    let currentUnit = selectedUnit;
    while(currentUnit && !currentUnit.isBaseUnit) {
        baseQuantity = baseQuantity * (currentUnit.conversionFactor || 1);
        const parent = allUnits.find(u => u.name === currentUnit!.parentUnit);
        if (!parent) throw new Error("Parent unit not found in hierarchy");
        currentUnit = parent;
    }
    
    if(!currentUnit || !currentUnit.isBaseUnit) throw new Error("Base unit could not be determined");

    return { baseQuantity, baseUnit: currentUnit };
  }, [allUnits]);

  const handleAddProduct = () => {
    const product = products.find(p => p.id === selectedProduct);
    if (!product || productQuantity <= 0) return;

    try {
        const { baseQuantity, baseUnit } = getQuantityInBaseUnit(productQuantity, productUnit);
        
        const existingItemIndex = items.findIndex(i => i.productId === product.id);

        if (existingItemIndex > -1) {
            const newItems = [...items];
            const existingItem = newItems[existingItemIndex];
            
            const { baseQuantity: existingBaseQuantity } = getQuantityInBaseUnit(existingItem.quantity, existingItem.unit);
            const newTotalBaseQuantity = existingBaseQuantity + baseQuantity;
            
            newItems[existingItemIndex] = {
              ...existingItem,
              quantity: newTotalBaseQuantity,
              unit: baseUnit.name,
              unitPrice: calculatePrice(product, baseUnit.name),
            };
            setItems(newItems);
        } else {
            const newItem: PurchaseOrderItem = {
                productId: product.id,
                name: product.name,
                quantity: productQuantity,
                unitPrice: productUnitPrice,
                unit: productUnit,
            };
            setItems(prevItems => [...prevItems, newItem]);
        }
        
        setSelectedProduct('');
        setProductQuantity(1);
        setProductUnit('');
        setProductUnitPrice(0);

    } catch (error: any) {
        toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
  };
  
  const handleAddAdhocItem = () => {
    if (!selectedAdhocItemId || adhocQuantity <= 0 || adhocRate < 0) return;
    const adhocItem = adhocItems.find(item => item.id === selectedAdhocItemId);
    if(!adhocItem) return;

    const newItem: PurchaseOrderItem = {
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

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
        resetForm();
    }
  };

  const findError = (field: string) => state.errors?.find(e => e.path.includes(field))?.message;

  return (
    <>
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          New Purchase Order
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Create New Purchase Order</DialogTitle>
          <DialogDescription>Fill in the details to create a new PO.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
          <input type="hidden" name="id" value={nextId} />
          <input type="hidden" name="orderDate" value={orderDate?.toISOString() ?? ''} />
          <input type="hidden" name="expectedDeliveryDate" value={expectedDeliveryDate?.toISOString() ?? ''} />
          <input type="hidden" name="items" value={JSON.stringify(items)} />
          <input type="hidden" name="totalAmount" value={totalAmount} />
           <input type="hidden" name="vendorId" value={selectedVendorId} />

          <ScrollArea className="h-[70vh] pr-4">
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <Label>PO Number</Label>
                    <Input value={nextId} readOnly className="bg-muted" />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="vendorId">Vendor</Label>
                    <div className="flex items-center gap-2">
                        <Select name="vendorId" value={selectedVendorId} onValueChange={setSelectedVendorId}>
                            <SelectTrigger><SelectValue placeholder="Select a vendor" /></SelectTrigger>
                            <SelectContent>
                                {vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.displayName || v.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Button type="button" variant="outline" size="icon" onClick={() => setIsAddVendorOpen(true)}>
                            <PlusCircle className="h-4 w-4" />
                        </Button>
                    </div>
                    {findError('vendorId') && <p className="text-red-500 text-xs">{findError('vendorId')}</p>}
                </div>
              </div>
               <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label>Order Date</Label>
                    <Popover>
                        <PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !orderDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{orderDate ? format(orderDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger>
                        <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={orderDate} onSelect={setOrderDate} initialFocus /></PopoverContent>
                    </Popover>
                    {findError('orderDate') && <p className="text-red-500 text-xs">{findError('orderDate')}</p>}
                </div>
                <div className="space-y-2">
                    <Label>Expected Delivery Date</Label>
                    <Popover>
                        <PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !expectedDeliveryDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{expectedDeliveryDate ? format(expectedDeliveryDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger>
                        <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={expectedDeliveryDate} onSelect={setExpectedDeliveryDate} initialFocus /></PopoverContent>
                    </Popover>
                     {findError('expectedDeliveryDate') && <p className="text-red-500 text-xs">{findError('expectedDeliveryDate')}</p>}
                </div>
              </div>
                <div className="space-y-2">
                    <Label>Items</Label>
                    <div className="rounded-md border p-2">
                        <Table>
                            <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="w-32 text-right">Quantity</TableHead><TableHead className="w-40 text-right">Unit Price</TableHead><TableHead className="w-40 text-right">Total</TableHead><TableHead className="w-12"></TableHead></TableRow></TableHeader>
                            <TableBody>
                                {items.map((item, index) => {
                                    const product = products.find(p => p.id === item.productId) || { name: item.name };
                                    return (
                                        <TableRow key={`${item.productId}-${index}`}><TableCell>{product?.name}</TableCell><TableCell className="text-right">{item.quantity} {item.unit}</TableCell><TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell><TableCell className="text-right font-medium">{formatCurrency(item.quantity * item.unitPrice)}</TableCell><TableCell><Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveItem(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell></TableRow>
                                    )
                                })}
                                {items.length === 0 && <TableRow><TableCell colSpan={5} className="h-24 text-center">No items added yet.</TableCell></TableRow>}
                            </TableBody>
                        </Table>
                         <Card className="p-4 mt-2">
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
                                                 <Button variant="outline" size="icon" type="button" onClick={() => setIsAddProductOpen(true)} className="ml-2">
                                                    <PlusCircle className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-xs">Quantity</Label>
                                            <Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} className="w-20" min="1" />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-xs">Unit</Label>
                                            <Select value={productUnit} onValueChange={setProductUnit} disabled={availableUnits.length <= 1}>
                                                <SelectTrigger className="w-24"><SelectValue placeholder="Unit" /></SelectTrigger>
                                                <SelectContent>{availableUnits.map(unit => (<SelectItem key={unit.name} value={unit.name}>{unit.abbreviation}</SelectItem>))}</SelectContent>
                                            </Select>
                                        </div>
                                         <div className="space-y-1">
                                            <Label className="text-xs">Price</Label>
                                            <Input type="number" step="0.01" value={productUnitPrice} onChange={e => setProductUnitPrice(Number(e.target.value))} className="w-28"/>
                                        </div>
                                         <div className="space-y-1">
                                            <Label className="text-xs">Subtotal</Label>
                                            <Input value={formatCurrency(productQuantity * productUnitPrice)} readOnly className="font-semibold bg-muted text-right w-32" />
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
                    </div>
                    {findError('items') && <p className="text-red-500 text-xs">{findError('items')}</p>}
                </div>
              <div className="flex justify-end pt-2">
                <div className="w-64 space-y-2">
                    <div className="flex justify-between font-bold text-lg border-t pt-2">
                        <span>Total Amount:</span>
                        <span>{formatCurrency(totalAmount)}</span>
                    </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea id="notes" name="notes" placeholder="Add any notes for this purchase order..." />
              </div>
            </div>
          </ScrollArea>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button type="submit">Create Purchase Order</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    <AddVendorDialog isOpen={isAddVendorOpen} setIsOpen={setIsAddVendorOpen} onVendorCreated={handleVendorCreated} />
    <AddProductDialog onProductCreated={onOrderCreated} />
    </>
  );
}
