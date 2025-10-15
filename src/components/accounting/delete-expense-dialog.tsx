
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
import type { Expense } from '@/lib/db';
import { deleteExpenseAction } from '@/app/accounting/expenses/actions';
import { useToast } from '@/hooks/use-toast';

interface DeleteExpenseDialogProps {
  expense: Expense;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export function DeleteExpenseDialog({ expense, isOpen, setIsOpen }: DeleteExpenseDialogProps) {
  const [isPending, startTransition] = React.useTransition();
  const { toast } = useToast();

  const handleDelete = () => {
    startTransition(async () => {
      // The action needs more than just the ID to reverse the journal entry correctly.
      const result = await deleteExpenseAction({
        id: expense.id,
        description: expense.description,
        // @ts-ignore
        vendorId: expense.vendorId, // Pass vendorId if it exists
      });
      if (result.message.includes('success')) {
        toast({
          title: 'Success',
          description: result.message,
        });
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: result.message,
        });
      }
      setIsOpen(false);
    });
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the expense record for{' '}
            <span className="font-bold">"{expense.description}"</span> and reverse its associated journal entry.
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
                {isPending ? 'Deleting...' : 'Delete Expense'}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
