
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
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FileSignature } from 'lucide-react';
import { createInvoiceFromSalesOrder } from '@/app/sales/invoices/actions';
import { useToast } from '@/hooks/use-toast';
import type { SalesOrder } from '@/lib/db';
import { useRouter } from 'next/navigation';

const initialState = { invoiceId: undefined, message: undefined };

function SubmitButton() {
    return <Button type="submit"><FileSignature className="mr-2 h-4 w-4" />Create From SO</Button>;
}

interface CreateInvoiceDialogProps {
    salesOrders: SalesOrder[];
}

export function CreateInvoiceDialog({ salesOrders }: CreateInvoiceDialogProps) {
  const [state, dispatch] = useActionState(createInvoiceFromSalesOrder, initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const router = useRouter();

  const fulfilledSalesOrders = React.useMemo(() => {
    return salesOrders.filter(so => so.status === 'fulfilled');
  }, [salesOrders]);

  React.useEffect(() => {
    if (state.message) {
      if (state.invoiceId) {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
        formRef.current?.reset();
        router.refresh();
      } else {
        toast({ variant: 'destructive', title: 'Error', description: state.message });
      }
    }
  }, [state, toast, router]);
  
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">
            <FileSignature className="mr-2 h-4 w-4" />
            New from Sales Order
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>New Invoice from Sales Order</DialogTitle>
          <DialogDescription>
            Select a fulfilled sales order to generate an invoice from.
          </DialogDescription>
        </DialogHeader>
        <form 
            ref={formRef} 
            action={(formData) => {
                const salesOrderId = formData.get('salesOrderId') as string;
                if(salesOrderId) {
                    dispatch(salesOrderId);
                } else {
                    toast({variant: 'destructive', title: 'Error', description: 'Please select a sales order.'});
                }
            }} 
            className="grid gap-4 py-4"
        >
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="salesOrderId" className="text-right">
              Sales Order
            </Label>
             <Select name="salesOrderId">
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Select a sales order" />
              </SelectTrigger>
              <SelectContent>
                {fulfilledSalesOrders.length > 0 ? (
                    fulfilledSalesOrders.map((so) => (
                        <SelectItem key={so.id} value={so.id}>{so.title} ({so.id})</SelectItem>
                    ))
                ) : (
                    <div className="text-center text-sm text-muted-foreground p-4">No fulfilled sales orders available.</div>
                )}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <SubmitButton />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
