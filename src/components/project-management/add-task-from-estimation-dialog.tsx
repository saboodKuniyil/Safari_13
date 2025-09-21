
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
import { PlusCircle, FileSignature } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import type { Estimation } from '@/lib/db';
import { createTasksFromEstimation } from '@/app/project-management/tasks/actions';

interface AddTaskFromEstimationDialogProps {
    projectId: string;
    estimations: Estimation[];
}

export function AddTaskFromEstimationDialog({ projectId, estimations }: AddTaskFromEstimationDialogProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [selectedEstimationId, setSelectedEstimationId] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const handleCreateTasks = async () => {
    if (!selectedEstimationId) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Please select an estimation.',
        });
        return;
    }

    startTransition(async () => {
      const result = await createTasksFromEstimation(projectId, selectedEstimationId);
       if (result.success) {
        toast({ title: 'Success', description: result.message });
        setIsOpen(false);
        router.refresh();
      } else {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
      }
    });
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
            <FileSignature className="mr-2 h-4 w-4" />
            Add from Estimation
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Tasks from Estimation</DialogTitle>
          <DialogDescription>
            Select an estimation to automatically create tasks and their budgets for this project.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="estimationId" className="text-right">
              Estimation
            </Label>
             <Select onValueChange={setSelectedEstimationId}>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Select an estimation" />
              </SelectTrigger>
              <SelectContent>
                {estimations.length > 0 ? (
                    estimations.map((est) => (
                        <SelectItem key={est.id} value={est.id}>{est.subject || est.title} ({est.id})</SelectItem>
                    ))
                ) : (
                    <div className="text-center text-sm text-muted-foreground p-4">No estimations available.</div>
                )}
              </SelectContent>
            </Select>
          </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button onClick={handleCreateTasks} disabled={isPending || !selectedEstimationId}>
                {isPending ? 'Creating...' : 'Create Tasks'}
            </Button>
          </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
