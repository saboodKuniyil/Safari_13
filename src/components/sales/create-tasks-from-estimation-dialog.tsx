

'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import type { Estimation, EstimationTask, Project } from '@/lib/db';
import { createTasksFromEstimation } from '@/app/project-management/projects/actions';
import { Checkbox } from '../ui/checkbox';
import { Card, CardContent } from '../ui/card';

interface CreateTasksFromEstimationDialogProps {
    estimation: Estimation;
    projects: Project[];
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
}

export function CreateTasksFromEstimationDialog({ estimation, projects, isOpen, setIsOpen }: CreateTasksFromEstimationDialogProps) {
  const [selectedProjectId, setSelectedProjectId] = React.useState<string | null>(null);
  const [selectedTaskIds, setSelectedTaskIds] = React.useState<string[]>(() => estimation.tasks.map(t => t.id));
  const [isPending, startTransition] = React.useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const handleTaskSelection = (taskId: string, checked: boolean) => {
    setSelectedTaskIds(prev =>
      checked ? [...prev, taskId] : prev.filter(id => id !== taskId)
    );
  };
  
  const handleSelectAll = (checked: boolean) => {
    setSelectedTaskIds(checked ? estimation.tasks.map(t => t.id) : []);
  }

  const handleCreateTasks = async () => {
    if (!selectedProjectId || selectedTaskIds.length === 0) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Please select a project and at least one task.',
        });
        return;
    }

    startTransition(async () => {
      const result = await createTasksFromEstimation(selectedProjectId, estimation.id, selectedTaskIds);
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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Tasks from Estimation</DialogTitle>
          <DialogDescription>
            Select a project to import tasks from Estimation #{estimation.id}.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="projectId" className="text-right">
              Project
            </Label>
             <Select onValueChange={setSelectedProjectId}>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Select a project" />
              </SelectTrigger>
              <SelectContent>
                {projects.length > 0 ? (
                    projects.map((proj) => (
                        <SelectItem key={proj.id} value={proj.id}>{proj.title} ({proj.id})</SelectItem>
                    ))
                ) : (
                    <div className="text-center text-sm text-muted-foreground p-4">No projects available.</div>
                )}
              </SelectContent>
            </Select>
          </div>
          {estimation.tasks.length > 0 && (
            <div className="col-span-4">
                <Label>Tasks to Import</Label>
                <Card className="mt-2 max-h-64 overflow-y-auto">
                    <CardContent className="p-2 space-y-2">
                        <div className="flex items-center space-x-2 p-2 border-b">
                            <Checkbox 
                                id="select-all-tasks-dialog"
                                onCheckedChange={(checked) => handleSelectAll(checked as boolean)}
                                checked={selectedTaskIds.length === estimation.tasks.length && estimation.tasks.length > 0}
                                indeterminate={selectedTaskIds.length > 0 && selectedTaskIds.length < estimation.tasks.length}
                            />
                            <Label htmlFor="select-all-tasks-dialog" className="font-semibold">Select All</Label>
                        </div>
                        {estimation.tasks.map(task => (
                            <div key={task.id} className="flex items-center space-x-2 p-2 rounded-md hover:bg-muted/50">
                                <Checkbox 
                                    id={`task-check-${task.id}`}
                                    onCheckedChange={(checked) => handleTaskSelection(task.id, checked as boolean)}
                                    checked={selectedTaskIds.includes(task.id)}
                                />
                                <Label htmlFor={`task-check-${task.id}`} className="font-normal flex-1 cursor-pointer">{task.title}</Label>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
          )}
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button onClick={handleCreateTasks} disabled={isPending || !selectedProjectId || selectedTaskIds.length === 0}>
                {isPending ? 'Creating...' : `Create ${selectedTaskIds.length} Task(s)`}
            </Button>
          </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
