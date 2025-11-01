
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
import { PlusCircle, ShoppingBag } from 'lucide-react';
import { createSalesOrderFromQuotation } from '@/app/sales/sales-orders/actions';
import { useToast } from '@/hooks/use-toast';
import type { Quotation } from './quotations-list';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

const initialState = { salesOrderId: '', message: '', success: false };

function SubmitButton() {
    const [isPending, startTransition] = useTransition();
    return <Button type="submit" disabled={isPending}><ShoppingBag className="mr-2 h-4 w-4" />{isPending ? 'Creating...' : 'Create Sales Order'}</Button>;
}

interface CreateSalesOrderDialogProps {
    quotations: Quotation[];
}

export function CreateSalesOrderDialog({ quotations }: CreateSalesOrderDialogProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedQuotationId, setSelectedQuotationId] = React.useState<string | null>(null);

  const approvedQuotations = React.useMemo(() => {
    return quotations.filter(q => q.status === 'approved');
  }, [quotations]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startTransition(async () => {
        if(!selectedQuotationId) {
            toast({variant: 'destructive', title: 'Error', description: 'Please select a quotation.'});
            return;
        }
        const result = await createSalesOrderFromQuotation(selectedQuotationId);
        if(result.success) {
            toast({
                title: 'Success',
                description: result.message,
            });
            setIsOpen(false);
            formRef.current?.reset();
            router.push(`/sales/sales-orders`);
        } else {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: result.message,
            });
        }
    });
  }
  
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            New Sales Order
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>New Sales Order from Quotation</DialogTitle>
          <DialogDescription>
            Select an approved quotation to generate a sales order from.
          </DialogDescription>
        </DialogHeader>
        <form 
            ref={formRef} 
            onSubmit={handleSubmit}
            className="grid gap-4 py-4"
        >
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="quotationId" className="text-right">
              Quotation
            </Label>
             <Select name="quotationId" onValueChange={setSelectedQuotationId}>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Select an approved quotation" />
              </SelectTrigger>
              <SelectContent>
                {approvedQuotations.length > 0 ? (
                    approvedQuotations.map((q) => (
                        <SelectItem key={q.id} value={q.id}>{q.title} ({q.id})</SelectItem>
                    ))
                ) : (
                    <div className="text-center text-sm text-muted-foreground p-4">No approved quotations available.</div>
                )}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
             <Button type="submit" disabled={isPending || !selectedQuotationId}><ShoppingBag className="mr-2 h-4 w-4" />{isPending ? 'Creating...' : 'Create Sales Order'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
