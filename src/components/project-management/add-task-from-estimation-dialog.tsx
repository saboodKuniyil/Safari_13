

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
import { FileSignature } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import type { Estimation, EstimationTask } from '@/lib/db';
import { createTasksFromEstimation } from '@/app/project-management/projects/actions';
import { Checkbox } from '../ui/checkbox';
import { Card, CardContent } from '../ui/card';

interface AddTaskFromEstimationDialogProps {
    projectId: string;
    estimations: Estimation[];
}

export function AddTaskFromEstimationDialog({ projectId, estimations }: AddTaskFromEstimationDialogProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [selectedEstimationId, setSelectedEstimationId] = React.useState<string | null>(null);
  const [selectedEstimationTasks, setSelectedEstimationTasks] = React.useState<EstimationTask[]>([]);
  const [selectedTaskIds, setSelectedTaskIds] = React.useState<string[]>([]);
  const [isPending, startTransition] = React.useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const handleEstimationChange = (estimationId: string) => {
    setSelectedEstimationId(estimationId);
    const estimation = estimations.find(e => e.id === estimationId);
    setSelectedEstimationTasks(estimation?.tasks || []);
    setSelectedTaskIds([]); // Reset selection when estimation changes
  };

  const handleTaskSelection = (taskId: string, checked: boolean) => {
    setSelectedTaskIds(prev =>
      checked ? [...prev, taskId] : prev.filter(id => id !== taskId)
    );
  };
  
  const handleSelectAll = (checked: boolean) => {
    setSelectedTaskIds(checked ? selectedEstimationTasks.map(t => t.id) : []);
  }

  const handleCreateTasks = async () => {
    if (!selectedEstimationId || selectedTaskIds.length === 0) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Please select an estimation and at least one task.',
        });
        return;
    }

    startTransition(async () => {
      const result = await createTasksFromEstimation(projectId, selectedEstimationId, selectedTaskIds);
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
      <DialogContent className="sm:max-w-lg">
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
             <Select onValueChange={handleEstimationChange}>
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
          {selectedEstimationTasks.length > 0 && (
            <div className="col-span-4">
                <Label>Tasks to Import</Label>
                <Card className="mt-2 max-h-64 overflow-y-auto">
                    <CardContent className="p-2 space-y-2">
                        <div className="flex items-center space-x-2 p-2 border-b">
                            <Checkbox 
                                id="select-all-tasks"
                                onCheckedChange={(checked) => handleSelectAll(checked as boolean)}
                                checked={selectedTaskIds.length === selectedEstimationTasks.length && selectedEstimationTasks.length > 0}
                                indeterminate={selectedTaskIds.length > 0 && selectedTaskIds.length < selectedEstimationTasks.length}
                            />
                            <Label htmlFor="select-all-tasks" className="font-semibold">Select All</Label>
                        </div>
                        {selectedEstimationTasks.map(task => (
                            <div key={task.id} className="flex items-center space-x-2 p-2 rounded-md hover:bg-muted/50">
                                <Checkbox 
                                    id={task.id}
                                    onCheckedChange={(checked) => handleTaskSelection(task.id, checked as boolean)}
                                    checked={selectedTaskIds.includes(task.id)}
                                />
                                <Label htmlFor={task.id} className="font-normal flex-1 cursor-pointer">{task.title}</Label>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
          )}
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button onClick={handleCreateTasks} disabled={isPending || !selectedEstimationId || selectedTaskIds.length === 0}>
                {isPending ? 'Creating...' : `Create ${selectedTaskIds.length} Task(s)`}
            </Button>
          </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
