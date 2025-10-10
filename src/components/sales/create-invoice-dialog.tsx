
'use client';

import * as React from 'react';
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
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FileSignature, PlusCircle } from 'lucide-react';
import { createInvoiceFromSalesOrder } from '@/app/sales/invoices/actions';
import { useToast } from '@/hooks/use-toast';
import type { SalesOrder, SalesOrderItem } from '@/lib/db';
import { useRouter } from 'next/navigation';
import { useModules } from '@/context/modules-context';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Checkbox } from '../ui/checkbox';
import { Input } from '../ui/input';

const initialState = { invoiceId: undefined, message: undefined };

interface CreateInvoiceDialogProps {
    salesOrders: SalesOrder[];
}

export function CreateInvoiceDialog({ salesOrders }: CreateInvoiceDialogProps) {
  const [state, setState] = React.useState(initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const router = useRouter();
  const { currency } = useModules();

  const [selectedSOId, setSelectedSOId] = React.useState<string | null>(null);
  const [selectedSO, setSelectedSO] = React.useState<SalesOrder | null>(null);
  const [invoiceItems, setInvoiceItems] = React.useState<SalesOrderItem[]>([]);
  const [isCreating, setIsCreating] = React.useState(false);
  
  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const fulfilledSalesOrders = React.useMemo(() => {
    return salesOrders.filter(so => so.status === 'fulfilled' || so.status === 'in-progress');
  }, [salesOrders]);

  React.useEffect(() => {
    if (selectedSOId) {
        const so = salesOrders.find(o => o.id === selectedSOId);
        setSelectedSO(so || null);
        setInvoiceItems(so ? so.items.map(item => ({...item})) : []);
    } else {
        setSelectedSO(null);
        setInvoiceItems([]);
    }
  }, [selectedSOId, salesOrders]);

  const handleItemSelection = (itemId: string, checked: boolean) => {
    setInvoiceItems(prev =>
      prev.map(item => item.id === itemId ? { ...item, selected: checked } : item)
    );
  };
  
  const handleQuantityChange = (itemId: string, quantity: number) => {
    setInvoiceItems(prev =>
      prev.map(item => item.id === itemId ? { ...item, quantity } : item)
    );
  };
  
  const handleCreateInvoice = async () => {
    const selectedItems = invoiceItems.filter(item => (item as any).selected);
    if (!selectedSOId || selectedItems.length === 0) {
        toast({variant: 'destructive', title: 'Error', description: 'Please select a Sales Order and at least one item.'});
        return;
    }
    setIsCreating(true);
    const result = await createInvoiceFromSalesOrder(selectedSOId, selectedItems);
    
    if (result.invoiceId) {
        toast({ title: 'Success', description: result.message });
        setIsOpen(false);
        formRef.current?.reset();
        router.refresh();
    } else {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
    }
    setIsCreating(false);
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">
            <FileSignature className="mr-2 h-4 w-4" />
            New from Sales Order
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New Invoice from Sales Order</DialogTitle>
          <DialogDescription>
            Select items from a Sales Order to generate an invoice.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="salesOrderId" className="text-right">
              Sales Order
            </Label>
             <Select name="salesOrderId" onValueChange={setSelectedSOId}>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Select a sales order" />
              </SelectTrigger>
              <SelectContent>
                {fulfilledSalesOrders.length > 0 ? (
                    fulfilledSalesOrders.map((so) => (
                        <SelectItem key={so.id} value={so.id}>{so.title} ({so.id})</SelectItem>
                    ))
                ) : (
                    <div className="text-center text-sm text-muted-foreground p-4">No fulfillable sales orders available.</div>
                )}
              </SelectContent>
            </Select>
          </div>
          {selectedSO && (
            <div className="col-span-4 rounded-md border max-h-64 overflow-y-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-10"><Checkbox onCheckedChange={(checked) => setInvoiceItems(items => items.map(i => ({...i, selected: checked})))} /></TableHead>
                            <TableHead>Item</TableHead>
                            <TableHead className="w-28 text-right">Qty</TableHead>
                            <TableHead className="w-32 text-right">Rate</TableHead>
                            <TableHead className="w-32 text-right">Total</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {invoiceItems.map(item => (
                            <TableRow key={item.id}>
                                <TableCell><Checkbox checked={(item as any).selected} onCheckedChange={(checked) => handleItemSelection(item.id, checked as boolean)} /></TableCell>
                                <TableCell className="font-medium">{item.title}</TableCell>
                                <TableCell><Input type="number" value={item.quantity} onChange={e => handleQuantityChange(item.id, Number(e.target.value))} className="h-8 text-right" /></TableCell>
                                <TableCell className="text-right">{formatCurrency(item.rate)}</TableCell>
                                <TableCell className="text-right font-semibold">{formatCurrency(item.rate * item.quantity)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
          )}
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button onClick={handleCreateInvoice} disabled={isCreating || !selectedSOId || invoiceItems.filter(i => (i as any).selected).length === 0}>
                <FileSignature className="mr-2 h-4 w-4" />
                {isCreating ? 'Creating...' : 'Create Invoice'}
            </Button>
          </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
