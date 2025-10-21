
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
  
  const findBaseUnit = React.useCallback((unitName: string): Unit | undefined => {
    if (!allUnits.length) return undefined;
    const unitMap = new Map(allUnits.map(u => [u.name, u]));
    let currentUnit = unitMap.get(unitName);
    
    if (!currentUnit) return undefined;
    
    while (currentUnit && !currentUnit.isBaseUnit) {
      const parent = unitMap.get(currentUnit.parentUnit!);
      if (!parent) return currentUnit; // It's a root but not flagged as base, treat as base
      currentUnit = parent;
    }
    return currentUnit;
  }, [allUnits]);

  React.useEffect(() => {
    const product = products.find(p => p.id === selectedProduct);
    if (product && allUnits.length > 0) {
        const productBaseUnit = findBaseUnit(product.unit);
        let family: Unit[] = [];
        if (productBaseUnit) {
            const familySet = new Set<Unit>();
            const toProcess: Unit[] = [productBaseUnit];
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
  }, [selectedProduct, products, allUnits, findBaseUnit]);


  const getPriceInBase = React.useCallback((price: number, unitName: string) => {
      const unitMap = new Map(allUnits.map(u => [u.name, u]));
      let currentUnit = unitMap.get(unitName);
      if(!currentUnit) return price;
      if(currentUnit.isBaseUnit) return price;
      
      let basePrice = price;
      while(currentUnit && !currentUnit.isBaseUnit && currentUnit.parentUnit){
          basePrice *= (currentUnit.conversionFactor || 1);
          currentUnit = unitMap.get(currentUnit!.parentUnit);
      }
      return basePrice;
  }, [allUnits]);
  
  const calculatePriceForUnit = React.useCallback((pricePerBase: number, targetUnitName: string) => {
        const unitMap = new Map(allUnits.map(u => [u.name, u]));
        let currentUnit = unitMap.get(targetUnitName);
        if (!currentUnit) return pricePerBase;

        let finalPrice = pricePerBase;
        
        // This is a simplified traversal for price calculation.
        // It assumes a linear hierarchy and might need adjustment for complex trees.
        let tempUnit = currentUnit;
        while(tempUnit && !tempUnit.isBaseUnit && tempUnit.parentUnit) {
            finalPrice *= (tempUnit.conversionFactor || 1);
            tempUnit = unitMap.get(tempUnit.parentUnit);
        }
        
        return finalPrice;
  }, [allUnits]);


  React.useEffect(() => {
      const product = products.find(p => p.id === selectedProduct);
      if (product && productUnit) {
          const pricePerBaseUnit = getPriceInBase(product.purchasePrice, product.unit);
          const priceForSelectedUnit = calculatePriceForUnit(pricePerBaseUnit, productUnit);
          setProductUnitPrice(priceForSelectedUnit);
      } else {
          setProductUnitPrice(0);
      }
  }, [selectedProduct, productUnit, products, getPriceInBase, calculatePriceForUnit]);
  
  const convertToBase = React.useCallback((quantity: number, unitName: string): { baseQuantity: number, baseUnit: Unit | undefined } => {
    const unitMap = new Map(allUnits.map(u => [u.name, u]));
    let currentQuantity = quantity;
    let currentUnit = unitMap.get(unitName);
    
    if (!currentUnit) return { baseQuantity: quantity, baseUnit: undefined };

    while(currentUnit && !currentUnit.isBaseUnit && currentUnit.parentUnit){
        currentQuantity *= (currentUnit.conversionFactor || 1);
        const parentUnit = unitMap.get(currentUnit.parentUnit);
        if(!parentUnit) break; // Reached the top of this branch
        currentUnit = parentUnit;
    }
    return { baseQuantity: currentQuantity, baseUnit: currentUnit };
  }, [allUnits]);


  const handleAddProduct = () => {
    const product = products.find(p => p.id === selectedProduct);
    if (!product || productQuantity <= 0 || !productUnit) return;

    try {
        const { baseQuantity, baseUnit } = convertToBase(productQuantity, productUnit);
        if (!baseUnit) {
             toast({ variant: 'destructive', title: 'Error', description: `Could not determine base unit for ${productUnit}.`});
             return;
        }

        const pricePerBaseUnit = getPriceInBase(product.purchasePrice, product.unit);
        
        const existingItemIndex = items.findIndex(i => i.productId === product.id);

        if (existingItemIndex > -1) {
            const newItems = [...items];
            newItems[existingItemIndex].quantity += baseQuantity;
            setItems(newItems);
        } else {
            const newItem: PurchaseOrderItem = {
                productId: product.id,
                name: product.name,
                quantity: baseQuantity,
                unitPrice: pricePerBaseUnit,
                unit: 'Sheet',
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
                                            <Select value={productUnit} onValueChange={setProductUnit} disabled={availableUnits.length === 0}>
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
