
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
import type { Bill } from '@/lib/db';
import { deleteBillAction } from '@/app/purchase/bills/actions';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

interface DeleteBillDialogProps {
  bill: Bill;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export function DeleteBillDialog({ bill, isOpen, setIsOpen }: DeleteBillDialogProps) {
  const [isPending, startTransition] = React.useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const handleDelete = () => {
    startTransition(async () => {
        const result = await deleteBillAction(bill.id);
        if (result.success) {
            toast({
                title: 'Success',
                description: result.message,
            });
            setIsOpen(false);
            router.push('/purchase/bills'); // Navigate away
            router.refresh(); // Force a refresh of the page
        } else {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: result.message,
            });
            setIsOpen(false);
        }
    });
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete bill{' '}
            <span className="font-bold">"{bill.id}"</span> and reverse its associated journal entry.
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
                {isPending ? 'Deleting...' : 'Delete Bill'}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
