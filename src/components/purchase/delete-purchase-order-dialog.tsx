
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
import type { PurchaseOrder } from '@/lib/db';
import { deletePurchaseOrderAction } from '@/app/purchase/orders/actions';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

interface DeletePurchaseOrderDialogProps {
  orderToDelete: PurchaseOrder;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export function DeletePurchaseOrderDialog({ orderToDelete, isOpen, setIsOpen }: DeletePurchaseOrderDialogProps) {
  const [isPending, startTransition] = React.useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const handleDelete = () => {
    startTransition(async () => {
      try {
        await deletePurchaseOrderAction(orderToDelete.id);
        toast({
          title: 'Success',
          description: "Purchase Order deleted successfully.",
        });
      } catch(error: any) {
        if (error.message !== 'NEXT_REDIRECT') {
          toast({
            variant: 'destructive',
            title: 'Error',
            description: error.message,
          });
        }
      }
    });
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the purchase order{' '}
            <span className="font-bold">"{orderToDelete.id}"</span>.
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
                {isPending ? 'Deleting...' : 'Delete Order'}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
