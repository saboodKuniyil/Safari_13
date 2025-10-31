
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
import type { Project } from '@/lib/db';
import { createTaskFromSalesOrderItem } from '@/app/project-management/tasks/actions';
import { createQuickProject } from '@/app/project-management/projects/actions';
import { PlusCircle } from 'lucide-react';
import { Input } from '../ui/input';

function QuickCreateProjectDialog({ 
    isOpen, 
    setIsOpen, 
    onProjectCreated 
}: { 
    isOpen: boolean, 
    setIsOpen: (open: boolean) => void,
    onProjectCreated: () => void,
}) {
    const [name, setName] = React.useState('');
    const [isPending, startTransition] = React.useTransition();
    const { toast } = useToast();

    const handleCreateProject = async () => {
        if (!name.trim()) {
            toast({ variant: 'destructive', title: 'Error', description: 'Project name is required.' });
            return;
        }
        startTransition(async () => {
            const formData = new FormData();
            formData.set('title', name);
            const result = await createQuickProject({ message: '', errors: {} }, formData);

            if (result.errors) {
                toast({ variant: 'destructive', title: 'Error', description: result.message });
            } else {
                toast({ title: 'Success', description: result.message });
                onProjectCreated();
                setIsOpen(false);
            }
        });
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Create New Project</DialogTitle>
                    <DialogDescription>
                        Quickly create a new project. You can add more details later.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-2 py-4">
                    <Label htmlFor="project-name">Project Name</Label>
                    <Input id="project-name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <DialogFooter>
                    <DialogClose asChild><Button variant="outline" type="button">Cancel</Button></DialogClose>
                    <Button onClick={handleCreateProject} disabled={isPending}>
                        {isPending ? 'Creating...' : 'Create Project'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

interface CreateTaskFromOrderItemDialogProps {
    salesOrderItemId: string;
    salesOrderTitle: string;
    projects: Project[];
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    onProjectCreated: () => void;
}

export function CreateTaskFromOrderItemDialog({ salesOrderItemId, salesOrderTitle, projects, isOpen, setIsOpen, onProjectCreated }: CreateTaskFromOrderItemDialogProps) {
  const [selectedProjectId, setSelectedProjectId] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const { toast } = useToast();
  const router = useRouter();
  const [isQuickCreateOpen, setIsQuickCreateOpen] = React.useState(false);
  const [_projects, setProjects] = React.useState(projects);

  const handleProjectCreated = async () => {
    // Re-fetch projects to include the newly created one.
    // In a real app, you might get this from a global state or a more robust cache-invalidation system.
    const { getProjects } = await import('@/lib/db');
    const updatedProjects = await getProjects();
    setProjects(updatedProjects);
    const newProject = updatedProjects[updatedProjects.length - 1];
    if (newProject) {
        setSelectedProjectId(newProject.id);
    }
  };
  
  const handleCreateTask = async () => {
    if (!selectedProjectId) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Please select a project.',
        });
        return;
    }

    startTransition(async () => {
      const result = await createTaskFromSalesOrderItem(selectedProjectId, salesOrderItemId, salesOrderTitle);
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
    <>
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Task from Sales Order Item</DialogTitle>
          <DialogDescription>
            Select a project to create a new manufacturing task. The task's budget will be populated from the product's Bill of Materials.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="projectId" className="text-right">
              Project
            </Label>
             <Select onValueChange={setSelectedProjectId} value={selectedProjectId || ''}>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Select a project" />
              </SelectTrigger>
              <SelectContent>
                {_projects.length > 0 ? (
                    _projects.map((proj) => (
                        <SelectItem key={proj.id} value={proj.id}>{proj.title} ({proj.id})</SelectItem>
                    ))
                ) : (
                    <div className="text-center text-sm text-muted-foreground p-4">No projects available.</div>
                )}
                 <Button variant="ghost" className="w-full justify-start mt-1" type="button" onClick={() => setIsQuickCreateOpen(true)}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Create new project...
                </Button>
              </SelectContent>
            </Select>
          </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button onClick={handleCreateTask} disabled={isPending || !selectedProjectId}>
                {isPending ? 'Creating...' : `Create Task`}
            </Button>
          </DialogFooter>
      </DialogContent>
    </Dialog>
     <QuickCreateProjectDialog 
        isOpen={isQuickCreateOpen}
        setIsOpen={setIsQuickCreateOpen}
        onProjectCreated={handleProjectCreated}
     />
     </>
  );
}
