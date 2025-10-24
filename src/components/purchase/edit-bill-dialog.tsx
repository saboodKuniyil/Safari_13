
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CalendarIcon, Trash2, Plus, PlusCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import type { Vendor, Product, BillItem, Bill, Unit, AdhocItem, ProductCategory } from '@/lib/db';
import { useModules } from '@/context/modules-context';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { updateBill } from '@/app/purchase/bills/actions';
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from '../ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { getProductCategories, getVendors as fetchVendors, getAdhocItems, getUnits as fetchUnits, getProducts as fetchProducts } from '@/lib/db';
import { AddVendorDialog } from './add-vendor-dialog';
import { AddProductDialog } from '../products/add-product-dialog';
import { Card } from '../ui/card';


const initialState = { message: '', errors: [] };

interface EditBillDialogProps {
    bill: Bill;
    vendors: Vendor[];
    products: Product[];
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
}

export function EditBillDialog({ bill, vendors: initialVendors, products, isOpen, setIsOpen }: EditBillDialogProps) {
  const [state, dispatch] = useActionState(updateBill, initialState);
  const [billDate, setBillDate] = React.useState<Date | undefined>(parseISO(bill.billDate));
  const [dueDate, setDueDate] = React.useState<Date | undefined>(parseISO(bill.dueDate));
  const [items, setItems] = React.useState<BillItem[]>(bill.items);
  const [totalAmount, setTotalAmount] = React.useState(bill.totalAmount);
  
  const [selectedProduct, setSelectedProduct] = React.useState('');
  const [productQuantity, setProductQuantity] = React.useState(1);
  const [productUnit, setProductUnit] = React.useState('');
  const [availableUnits, setAvailableUnits] = React.useState<Unit[]>([]);
  const [productCategories, setProductCategories] = React.useState<ProductCategory[]>([]);
  const [unitPrice, setUnitPrice] = React.useState(0);
  
  const [adhocItems, setAdhocItems] = React.useState<AdhocItem[]>([]);
  const [selectedAdhocItemId, setSelectedAdhocItemId] = React.useState('');
  const [adhocQuantity, setAdhocQuantity] = React.useState(1);
  const [adhocRate, setAdhocRate] = React.useState(0);

  const [vendors, setVendors] = React.useState(initialVendors);
  const [allProducts, setAllProducts] = React.useState(products);
  const [allUnits, setAllUnits] = React.useState<Unit[]>([]);
  const [vendorId, setVendorId] = React.useState(bill.vendorId);
  const [isAddVendorOpen, setIsAddVendorOpen] = React.useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = React.useState(false);
  
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const { currency } = useModules();
  
  const handleVendorCreated = async () => {
    const updatedVendors = await fetchVendors();
    setVendors(updatedVendors);
    const newVendor = updatedVendors[updatedVendors.length - 1];
    if (newVendor) {
      setVendorId(newVendor.id);
    }
  };
   const handleProductCreated = async () => {
    const updatedProducts = await fetchProducts();
    setAllProducts(updatedProducts);
  };
  
  React.useEffect(() => {
      if (isOpen) {
          getAdhocItems().then(setAdhocItems);
          fetchUnits().then(setAllUnits);
          getProductCategories().then(setProductCategories);
      }
  }, [isOpen]);

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  React.useEffect(() => {
    if (state.message) {
      if (state.errors && state.errors.length > 0) {
        const errorMessages = state.errors.map(e => e.message).join('\n');
        toast({ variant: 'destructive', title: 'Error', description: errorMessages });
      } else {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
      }
    }
  }, [state, toast, setIsOpen]);
  
  React.useEffect(() => {
    setBillDate(parseISO(bill.billDate));
    setDueDate(parseISO(bill.dueDate));
    setItems(bill.items);
    setVendorId(bill.vendorId);
  }, [bill, isOpen]);

  React.useEffect(() => {
    const total = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    setTotalAmount(total);
  }, [items]);
  
  const getUnitFamily = React.useCallback((productUnitName: string): Unit[] => {
    if (!productUnitName || allUnits.length === 0) return [];
    
    let baseUnit: Unit | undefined = allUnits.find(u => u.name === productUnitName);
    
    while (baseUnit && !baseUnit.isBaseUnit && baseUnit.parentUnit) {
        const parent = allUnits.find(u => u.name === baseUnit!.parentUnit);
        if (parent) {
            baseUnit = parent;
        } else {
            break;
        }
    }
    
    if (!baseUnit) return [];

    const family: Unit[] = [];
    const queue: Unit[] = [baseUnit];
    const processed = new Set<string>();
    
    while (queue.length > 0) {
        const current = queue.shift();
        if (current && !processed.has(current.name)) {
            family.push(current);
            processed.add(current.name);
            const children = allUnits.filter(u => u.parentUnit === current.name);
            queue.push(...children);
        }
    }
    return family;
  }, [allUnits]);

  React.useEffect(() => {
    const product = allProducts.find(p => p.id === selectedProduct);
    if (product) {
        const family = getUnitFamily(product.unit);
        setAvailableUnits(family);
        setProductUnit(product.unit);
        setUnitPrice(product.purchasePrice);
    } else {
        setProductUnit('');
        setAvailableUnits([]);
        setUnitPrice(0);
    }
  }, [selectedProduct, allProducts, getUnitFamily]);
  
  const getPriceInBase = React.useCallback((price: number, unitName: string) => {
      let currentUnit = allUnits.find(u => u.name === unitName);
      let basePrice = price;
      while (currentUnit && !currentUnit.isBaseUnit && currentUnit.parentUnit) {
          const factor = currentUnit.conversionFactor || 1;
          if (currentUnit.conversionType === 'divide') {
             basePrice *= factor;
          } else {
             basePrice /= factor;
          }
          currentUnit = allUnits.find(u => u.name === currentUnit!.parentUnit);
      }
      return basePrice;
  }, [allUnits]);

  React.useEffect(() => {
    const product = allProducts.find(p => p.id === selectedProduct);
    if (!product || !productUnit) {
        setUnitPrice(0);
        return;
    };

    const pricePerBaseUnit = getPriceInBase(product.purchasePrice, product.unit);
    let currentUnit = allUnits.find(u => u.name === productUnit);
    if (!currentUnit) return;

    let calculatedPrice = pricePerBaseUnit;
    
    let conversionFactorsToApply: {factor: number, type: 'multiply' | 'divide'}[] = [];
    let tempUnit = currentUnit;
    let totalConversionFactor = 1;

    while(tempUnit && !tempUnit.isBaseUnit && tempUnit.parentUnit){
        const parentUnit = allUnits.find(u => u.name === tempUnit!.parentUnit);
        if(!parentUnit || parentUnit.isBaseUnit) break; // Should not happen with valid data
        totalConversionFactor *= (tempUnit.conversionFactor || 1);
        tempUnit = parentUnit;
    }

    setUnitPrice(pricePerBaseUnit * totalConversionFactor);

  }, [selectedProduct, productUnit, allProducts, allUnits, getPriceInBase]);
  
  React.useEffect(() => {
    if (selectedAdhocItemId) {
      const adhocItem = adhocItems.find(item => item.id === selectedAdhocItemId);
      if (adhocItem) {
        setAdhocRate(adhocItem.defaultCost);
      }
    }
  }, [selectedAdhocItemId, adhocItems]);

  const handleAddProduct = () => {
    const product = allProducts.find(p => p.id === selectedProduct);
    if (!product || productQuantity <= 0) return;
    
    const newItem: BillItem = {
        productId: product.id,
        name: product.name,
        quantity: productQuantity,
        unitPrice: unitPrice,
        unit: productUnit,
    };
    setItems(prevItems => [...prevItems, newItem]);
    
    setSelectedProduct('');
    setProductQuantity(1);
    setProductUnit('');
    setUnitPrice(0);
  };
  
  const handleAddAdhocItem = () => {
    if (!selectedAdhocItemId || adhocQuantity <= 0 || adhocRate < 0) return;
    const adhocItem = adhocItems.find(item => item.id === selectedAdhocItemId);
    if(!adhocItem) return;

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


  const handleItemChange = (index: number, field: 'quantity' | 'unitPrice', value: number) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const handleRemoveItem = (indexToRemove: number) => {
    setItems(items.filter((_, index) => index !== indexToRemove));
  };


  const findError = (field: string) => state.errors?.find(e => e.path.includes(field))?.message;
  
  return (
    <>
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Edit Bill #{bill.id}</DialogTitle>
          <DialogDescription>Update the details for this bill.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
            <input type="hidden" name="id" value={bill.id} />
            <input type="hidden" name="billDate" value={billDate?.toISOString() ?? ''} />
            <input type="hidden" name="dueDate" value={dueDate?.toISOString() ?? ''} />
            <input type="hidden" name="items" value={JSON.stringify(items)} />
            <input type="hidden" name="totalAmount" value={totalAmount} />
            <input type="hidden" name="purchaseOrderId" value={bill.purchaseOrderId ?? ''} />
            <input type="hidden" name="vendorId" value={vendorId} />
             <input type="hidden" name="status" value={bill.status} />

            <ScrollArea className="h-[70vh] pr-4">
            <div className="grid gap-4 py-4">
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>Vendor</Label>
                        <div className="flex items-center gap-2">
                            <Select value={vendorId} onValueChange={setVendorId}>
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
                             <Button variant="outline" size="icon" type="button" onClick={() => setIsAddVendorOpen(true)}>
                                <PlusCircle className="h-4 w-4" />
                            </Button>
                        </div>
                         {findError('vendorId') && <p className="text-red-500 text-xs">{findError('vendorId')}</p>}
                    </div>
                    <div className="space-y-2"><Label>PO #</Label><Input value={bill.purchaseOrderId || 'N/A'} readOnly className="bg-muted" /></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Bill Date</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !billDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{billDate ? format(billDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={billDate} onSelect={setBillDate} initialFocus /></PopoverContent></Popover>{findError('billDate') && <p className="text-red-500 text-xs">{findError('billDate')}</p>}</div>
                    <div className="space-y-2"><Label>Due Date</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !dueDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{dueDate ? format(dueDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dueDate} onSelect={setDueDate} initialFocus /></PopoverContent></Popover>{findError('dueDate') && <p className="text-red-500 text-xs">{findError('dueDate')}</p>}</div>
                </div>
                <div className="space-y-2">
                    <Label>Items</Label>
                    <div className="rounded-md border p-2">
                        <Table>
                            <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="w-32 text-right">Quantity</TableHead><TableHead className="w-40 text-right">Unit Price</TableHead><TableHead className="w-40 text-right">Total</TableHead><TableHead className="w-12"></TableHead></TableRow></TableHeader>
                            <TableBody>
                                {items.map((item, index) => (
                                    <TableRow key={index}>
                                        <TableCell>{item.name} ({item.unit})</TableCell>
                                        <TableCell><Input type="number" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', Number(e.target.value))} className="text-right"/></TableCell>
                                        <TableCell><Input type="number" step="0.01" value={item.unitPrice} onChange={e => handleItemChange(index, 'unitPrice', Number(e.target.value))} className="text-right"/></TableCell>
                                        <TableCell className="text-right font-medium">{formatCurrency(item.quantity * item.unitPrice)}</TableCell>
                                        <TableCell><Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveItem(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
                                    </TableRow>
                                ))}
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
                                                        {allProducts.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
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
                                            <Select value={productUnit} onValueChange={setProductUnit} disabled={availableUnits.length <= 1}>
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
                    </div>
                    {findError('items') && <p className="text-red-500 text-xs">{findError('items')}</p>}
                </div>
                <div className="flex justify-end pt-2"><div className="w-64 space-y-2"><div className="flex justify-between font-bold text-lg border-t pt-2"><span>Total Amount:</span><span>{formatCurrency(totalAmount)}</span></div></div></div>
                <div className="space-y-2"><Label htmlFor="notes">Notes (Optional)</Label><Textarea id="notes" name="notes" defaultValue={bill.notes || ''} placeholder="Add any notes for this bill..." /></div>
            </div>
            </ScrollArea>
            <DialogFooter>
                <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                <Button type="submit">Save Changes</Button>
            </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
     <AddVendorDialog isOpen={isAddVendorOpen} setIsOpen={setIsAddVendorOpen} onVendorCreated={handleVendorCreated} />
     <AddProductDialog onProductCreated={handleProductCreated} />
    </>
  );
}
