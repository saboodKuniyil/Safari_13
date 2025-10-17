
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
import type { Vendor, Product, BillItem, Bill, Unit } from '@/lib/db';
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
import { getUnits, getVendors as fetchVendors } from '@/lib/db';
import { AddVendorDialog } from './add-vendor-dialog';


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
  const [allUnits, setAllUnits] = React.useState<Unit[]>([]);
  const [unitPrice, setUnitPrice] = React.useState(0);

  const [vendorId, setVendorId] = React.useState(bill.vendorId);
  const [vendors, setVendors] = React.useState(initialVendors);
  const [isAddVendorOpen, setIsAddVendorOpen] = React.useState(false);

  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const { currency } = useModules();
  
  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);
  
  const fetchAndSetVendors = React.useCallback(async () => {
    const fetchedVendors = await fetchVendors();
    setVendors(fetchedVendors);
    const newVendor = fetchedVendors[fetchedVendors.length - 1];
    if(newVendor) {
      setVendorId(newVendor.id);
    }
  }, []);

  React.useEffect(() => {
    if(isOpen) {
        getUnits().then(setAllUnits);
        setVendors(initialVendors);
    }
  }, [isOpen, initialVendors]);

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
  
    const getBaseUnit = (unitName: string): Unit | undefined => {
        const unit = allUnits.find(u => u.name === unitName);
        if (!unit) return undefined;
        if (unit.isBaseUnit) return unit;
        return allUnits.find(u => u.name === unit.parentUnit);
    };

    const convertToBaseUnit = (quantity: number, unitName: string): { quantity: number, unit: string } => {
        const unit = allUnits.find(u => u.name === unitName);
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
                const relatedUnits = [baseUnit, ...allUnits.filter(u => u.parentUnit === baseUnit.name)];
                setAvailableUnits(relatedUnits);
            } else {
                 const parentUnitName = allUnits.find(u => u.name === product.unit)?.parentUnit;
                 if(parentUnitName){
                    const base = allUnits.find(u => u.name === parentUnitName);
                    if(base){
                        const related = [base, ...allUnits.filter(u => u.parentUnit === base.name)];
                        setAvailableUnits(related);
                    } else {
                         setAvailableUnits(allUnits.filter(u => u.name === product.unit));
                    }
                 } else {
                    setAvailableUnits(allUnits.filter(u => u.name === product.unit));
                 }
            }
            setProductUnit(product.unit);
        } else {
            setProductUnit('');
            setAvailableUnits([]);
        }
    }, [selectedProduct, products, allUnits]);

    React.useEffect(() => {
        const product = products.find(p => p.id === selectedProduct);
        const unit = allUnits.find(u => u.name === productUnit);

        if (product && unit) {
            if (unit.purchasePrice) {
                setUnitPrice(unit.purchasePrice);
            } else if (!unit.isBaseUnit && unit.parentUnit && unit.conversionFactor) {
                // This is a child unit. Calculate its price from the base unit's price.
                const baseUnit = allUnits.find(u => u.name === unit.parentUnit);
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
                    const productUnitInfo = allUnits.find(u => u.name === product.unit);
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
    }, [selectedProduct, productUnit, products, allUnits]);
  
  const handleItemChange = (index: number, field: 'quantity' | 'unitPrice', value: number) => {
    const newItems = [...items];
    const item = { ...newItems[index] };
    item[field] = value;
    setItems(newItems);
  }
  
  const handleAddItem = () => {
    const product = products.find(p => p.id === selectedProduct);
    if (!product || productQuantity <= 0) return;

    const { quantity: baseQuantity, unit: baseUnitName } = convertToBaseUnit(productQuantity, productUnit);
    
    const existingItemIndex = items.findIndex(i => i.productId === product.id);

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


  const handleRemoveItem = (index: number) => {
    const newItems = [...items];
    newItems.splice(index, 1);
    setItems(newItems);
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
                         <div className="p-2 border-t flex items-end gap-2 mt-2">
                            <div className="flex-1"><Label className="text-xs">Product</Label><Select onValueChange={setSelectedProduct} value={selectedProduct}><SelectTrigger><SelectValue placeholder="Select Product"/></SelectTrigger><SelectContent>{products.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></div>
                            <div className="w-24"><Label className="text-xs">Unit</Label>
                                <Select value={productUnit} onValueChange={setProductUnit} disabled={availableUnits.length <= 1}>
                                    <SelectTrigger><SelectValue placeholder="Unit" /></SelectTrigger>
                                    <SelectContent>{availableUnits.map(unit => (<SelectItem key={unit.name} value={unit.name}>{unit.abbreviation}</SelectItem>))}</SelectContent>
                                </Select>
                            </div>
                            <div className="w-20"><Label className="text-xs">Quantity</Label><Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} min="1"/></div>
                            <Button type="button" onClick={handleAddItem} size="sm"><Plus className="h-4 w-4 mr-1"/>Add</Button>
                        </div>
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
    <AddVendorDialog isOpen={isAddVendorOpen} setIsOpen={setIsAddVendorOpen} onVendorCreated={fetchAndSetVendors} />
    </>
  );
}
