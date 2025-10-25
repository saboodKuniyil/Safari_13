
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
import type { Quotation } from '@/lib/db';
import { deleteQuotationAction } from '@/app/sales/quotations/actions';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

interface DeleteQuotationDialogProps {
  quotation: Quotation;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export function DeleteQuotationDialog({ quotation, isOpen, setIsOpen }: DeleteQuotationDialogProps) {
  const [isPending, startTransition] = React.useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const handleDelete = () => {
    startTransition(async () => {
      try {
        await deleteQuotationAction(quotation.id);
        toast({
          title: 'Success',
          description: 'Quotation deleted successfully.',
        });
        // The redirect in the action will navigate away
      } catch (error: any) {
        if (!error.message.includes('NEXT_REDIRECT')) {
          toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Failed to delete quotation.',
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
            This action cannot be undone. This will permanently delete the quotation{' '}
            <span className="font-bold">"{quotation.title}"</span>.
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
                {isPending ? 'Deleting...' : 'Delete Quotation'}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
