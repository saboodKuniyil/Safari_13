
'use client';

import * as React from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '../ui/button';
import type { SalesOrder } from '@/lib/db';
import { deleteSalesOrderAction } from '@/app/sales/sales-orders/actions';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

interface DeleteSalesOrderDialogProps {
  salesOrder: SalesOrder;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export function DeleteSalesOrderDialog({ salesOrder, isOpen, setIsOpen }: DeleteSalesOrderDialogProps) {
  const [isPending, startTransition] = React.useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const handleDelete = () => {
    startTransition(async () => {
      try {
        await deleteSalesOrderAction(salesOrder.id);
        toast({
          title: 'Success',
          description: 'Sales Order has been deleted.',
        });
        // The redirect in the action will navigate away
      } catch (error) {
         toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to delete sales order.',
        });
      }
    });
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the sales order{' '}
            <span className="font-bold">"{salesOrder.title}"</span>.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            asChild
            disabled={isPending}
            onClick={handleDelete}
          >
            <Button variant="destructive">
                {isPending ? 'Deleting...' : 'Delete Sales Order'}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
