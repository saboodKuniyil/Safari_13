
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
      try {
        const result = await deleteBillAction(bill.id);
        if (result && result.message) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: result.message,
            });
        } else {
            toast({
                title: 'Success',
                description: 'Bill and associated journal entries have been deleted.',
            });
            // The action redirects, so we might not need to do this,
            // but it's good practice for client-side state.
            router.refresh(); 
        }
      } catch (error: any) {
        // This will catch the redirect error and we can safely ignore it.
        if (error.message !== 'NEXT_REDIRECT') {
          toast({
            variant: 'destructive',
            title: 'Error',
            description: error.message || 'Failed to delete bill.',
          });
        }
      } finally {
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
