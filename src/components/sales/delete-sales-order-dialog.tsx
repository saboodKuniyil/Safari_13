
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
        const result = await deleteSalesOrderAction(salesOrder.id);
        if (result.message.includes('success')) {
            toast({
              title: 'Success',
              description: result.message,
            });
        } else if (result.message) {
             toast({
              variant: 'destructive',
              title: 'Error',
              description: result.message,
            });
        }
      } catch (error) {
         if (!(error as any).message.includes('NEXT_REDIRECT')) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to delete sales order.',
            });
         }
      } finally {
        setIsOpen(false);
        // The router.refresh() might be needed if redirect doesn't trigger a full refresh
        // that re-runs the server component data fetching.
        router.refresh(); 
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
