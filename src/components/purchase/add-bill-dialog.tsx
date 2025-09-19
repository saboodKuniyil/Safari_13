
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
import type { Vendor, Product, PurchaseOrder, BillItem, Account } from '@/lib/db';
import { useModules } from '@/context/modules-context';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, addDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { getNextBillId, createBill } from '@/app/purchase/bills/actions';
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from '../ui/table';

const initialState = { message: '', errors: [] };

interface AddBillDialogProps {
    vendors: Vendor[];
    products: Product[];
    purchaseOrders: PurchaseOrder[];
    accounts: Account[];
}

export function AddBillDialog({ vendors, products, purchaseOrders, accounts }: AddBillDialogProps) {
  const [state, dispatch] = useActionState(createBill, initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const [nextId, setNextId] = React.useState('');
  const [billDate, setBillDate] = React.useState<Date | undefined>(new Date());
  const [dueDate, setDueDate] = React.useState<Date | undefined>(addDays(new Date(), 30));
  const [items, setItems] = React.useState<BillItem[]>([]);
  const [totalAmount, setTotalAmount] = React.useState(0);
  const [selectedPO, setSelectedPO] = React.useState<string | null>(null);
  
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const { currency } = useModules();

  const expenseAccounts = React.useMemo(() => 
    accounts.filter(a => ['Expense', 'Cost of Goods Sold', 'Current Assets', 'Fixed Assets'].includes(a.type)),
    [accounts]
  );
  
  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const resetForm = React.useCallback(() => {
    formRef.current?.reset();
    setBillDate(new Date());
    setDueDate(addDays(new Date(), 30));
    setItems([]);
    setSelectedPO(null);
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
      }
    }
  }, [state, toast, resetForm]);

  React.useEffect(() => {
    if (isOpen) {
      getNextBillId().then(setNextId);
    }
  }, [isOpen]);
  
  React.useEffect(() => {
    const total = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
    setTotalAmount(total);
  }, [items]);
  
  React.useEffect(() => {
    if (selectedPO) {
        const po = purchaseOrders.find(p => p.id === selectedPO);
        if(po) {
            const billItems: BillItem[] = po.items.map(item => {
                const product = products.find(p => p.id === item.productId);
                return {
                    productId: item.productId,
                    name: product?.name || 'Unknown Product',
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                }
            });
            setItems(billItems);
        }
    } else {
        setItems([]);
    }
  }, [selectedPO, purchaseOrders, products]);
  
  const handleItemChange = (index: number, field: keyof BillItem, value: string | number) => {
    const newItems = [...items];
    const item = { ...newItems[index] };
    if (field === 'quantity' || field === 'unitPrice') {
        (item as any)[field] = Number(value);
    } else {
        (item as any)[field] = value;
    }
    newItems[index] = item;
    setItems(newItems);
  };
  
  const handleAddItem = () => {
    setItems([...items, { productId: '', name: 'Manual Item', quantity: 1, unitPrice: 0 }]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };
  
  const findError = (field: string) => state.errors?.find(e => e.path.includes(field))?.message;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          New Bill
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Create New Vendor Bill</DialogTitle>
          <DialogDescription>Record a bill received from a vendor.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
            <input type="hidden" name="id" value={nextId} />
            <input type="hidden" name="billDate" value={billDate?.toISOString() ?? ''} />
            <input type="hidden" name="dueDate" value={dueDate?.toISOString() ?? ''} />
            <input type="hidden" name="items" value={JSON.stringify(items)} />
            <input type="hidden" name="totalAmount" value={totalAmount} />
            <input type="hidden" name="purchaseOrderId" value={selectedPO ?? ''} />

            <ScrollArea className="h-[70vh] pr-4">
            <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Bill #</Label><Input value={nextId} readOnly className="bg-muted" /></div>
                    <div className="space-y-2"><Label htmlFor="vendorId">Vendor</Label><Select name="vendorId"><SelectTrigger><SelectValue placeholder="Select a vendor" /></SelectTrigger><SelectContent>{vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent></Select>{findError('vendorId') && <p className="text-red-500 text-xs">{findError('vendorId')}</p>}</div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Bill Date</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !billDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{billDate ? format(billDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={billDate} onSelect={setBillDate} initialFocus /></PopoverContent></Popover>{findError('billDate') && <p className="text-red-500 text-xs">{findError('billDate')}</p>}</div>
                    <div className="space-y-2"><Label>Due Date</Label><Popover><PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !dueDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{dueDate ? format(dueDate, 'PPP') : <span>Pick a date</span>}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dueDate} onSelect={setDueDate} initialFocus /></PopoverContent></Popover>{findError('dueDate') && <p className="text-red-500 text-xs">{findError('dueDate')}</p>}</div>
                </div>
                <div className="grid grid-cols-2 gap-4 items-end">
                    <div className="space-y-2"><Label>Link to Purchase Order (optional)</Label><Select onValueChange={setSelectedPO}><SelectTrigger><SelectValue placeholder="Select a PO" /></SelectTrigger><SelectContent>{purchaseOrders.map(p => <SelectItem key={p.id} value={p.id}>{p.id} ({vendors.find(v=>v.id===p.vendorId)?.name})</SelectItem>)}</SelectContent></Select></div>
                    <div className="space-y-2"><Label htmlFor="debitAccountId">Debit Account</Label><Select name="debitAccountId"><SelectTrigger><SelectValue placeholder="Select account to debit" /></SelectTrigger><SelectContent>{expenseAccounts.map(a => <SelectItem key={a.id} value={a.id}>{a.name} ({a.id})</SelectItem>)}</SelectContent></Select>{findError('debitAccountId') && <p className="text-red-500 text-xs">{findError('debitAccountId')}</p>}</div>
                </div>
                <div className="space-y-2">
                    <Label>Items</Label>
                    <div className="rounded-md border p-2">
                        <Table>
                            <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="w-32 text-right">Quantity</TableHead><TableHead className="w-40 text-right">Unit Price</TableHead><TableHead className="w-40 text-right">Total</TableHead><TableHead className="w-12"></TableHead></TableRow></TableHeader>
                            <TableBody>
                                {items.map((item, index) => {
                                    const product = products.find(p => p.id === item.productId);
                                    return (
                                        <TableRow key={index}>
                                            <TableCell>{selectedPO ? item.name : <Input value={item.name} onChange={e => handleItemChange(index, 'name', e.target.value)} />}</TableCell>
                                            <TableCell><Input type="number" step="0.01" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', e.target.value)} className="text-right" /></TableCell>
                                            <TableCell><Input type="number" step="0.01" value={item.unitPrice} onChange={e => handleItemChange(index, 'unitPrice', e.target.value)} className="text-right" /></TableCell>
                                            <TableCell className="text-right font-medium">{formatCurrency(item.quantity * item.unitPrice)}</TableCell>
                                            <TableCell><Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveItem(index)}><Trash2 className="h-4 w-4 text-destructive" /></Button></TableCell>
                                        </TableRow>
                                    )
                                })}
                                {!selectedPO && <TableRow><TableCell colSpan={5} className="p-1"><Button type="button" variant="ghost" size="sm" onClick={handleAddItem}><Plus className="h-4 w-4 mr-1"/>Add Item</Button></TableCell></TableRow>}
                            </TableBody>
                        </Table>
                    </div>
                    {findError('items') && <p className="text-red-500 text-xs">{findError('items')}</p>}
                </div>
                <div className="flex justify-end pt-2"><div className="w-64 space-y-2"><div className="flex justify-between font-bold text-lg border-t pt-2"><span>Total Amount:</span><span>{formatCurrency(totalAmount)}</span></div></div></div>
                <div className="space-y-2"><Label htmlFor="notes">Notes (Optional)</Label><Textarea id="notes" name="notes" placeholder="Add any notes for this bill..." /></div>
            </div>
            </ScrollArea>
            <DialogFooter>
                <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                <Button type="submit">Create Bill</Button>
            </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
