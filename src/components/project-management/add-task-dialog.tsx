
'use client';

import * as React from 'react';
import { useActionState, useEffect } from 'react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CalendarIcon, PlusCircle } from 'lucide-react';
import { createTask, getNextTaskId } from '@/app/project-management/tasks/actions';
import { useToast } from '@/hooks/use-toast';
import type { Project } from './projects-list';
import type { TaskBlueprint } from './task-blueprints-list';
import { Textarea } from '../ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { useModules } from '@/context/modules-context';
import { getProducts as fetchProducts } from '@/lib/db';
import type { Product } from '../purchase/products-list';
import { Skeleton } from '../ui/skeleton';

const initialState = { message: '', errors: {} };

function SubmitButton() {
    return <Button type="submit">Create Task</Button>;
}

interface AddTaskDialogProps {
    projects: Project[];
    taskBlueprints: TaskBlueprint[];
    defaultProjectId?: string;
    defaultTitle?: string;
    defaultDescription?: string;
    defaultBudget?: number;
    trigger?: React.ReactNode;
}

export function AddTaskDialog({ 
    projects, 
    taskBlueprints, 
    defaultProjectId, 
    defaultTitle,
    defaultDescription,
    defaultBudget,
    trigger 
}: AddTaskDialogProps) {
  const [state, dispatch] = useActionState(createTask, initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const [nextId, setNextId] = React.useState('');
  const [startDate, setStartDate] = React.useState<Date>();
  const [endDate, setEndDate] = React.useState<Date>();
  const [selectedProjectId, setSelectedProjectId] = React.useState<string>(defaultProjectId || '');
  const { currency } = useModules();
  
  const [allProducts, setAllProducts] = React.useState<Product[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  // State for the new fields
  const [title, setTitle] = React.useState(defaultTitle || '');
  const [description, setDescription] = React.useState(defaultDescription || '');
  const [budget, setBudget] = React.useState<number | undefined>(defaultBudget);


  const finishedGoods = React.useMemo(() => allProducts.filter(p => p.type === 'Finished Good'), [allProducts]);

  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  
  const selectedProject = projects.find(p => p.id === selectedProjectId);
  const selectedBlueprint = taskBlueprints.find(b => b.id === selectedProject?.taskBlueprintId);
  const availableStatuses = selectedBlueprint?.statuses ?? [];

  React.useEffect(() => {
    async function fetchData() {
        if (isOpen) {
            setIsLoading(true);
            const fetchedProducts = await fetchProducts();
            setAllProducts(fetchedProducts);
            setIsLoading(false);
        }
    }
    fetchData();
  }, [isOpen]);

  React.useEffect(() => {
    if (state.message) {
      if (state.errors && Object.keys(state.errors).length > 0) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: state.message,
        });
      } else {
        toast({
          title: 'Success',
          description: state.message,
        });
        setIsOpen(false);
        formRef.current?.reset();
        setStartDate(undefined);
        setEndDate(undefined);
        setSelectedProjectId(defaultProjectId || '');
        setTitle(defaultTitle || '');
        setDescription(defaultDescription || '');
        setBudget(defaultBudget);
      }
    }
  }, [state, toast, defaultProjectId, defaultTitle, defaultDescription, defaultBudget]);

  React.useEffect(() => {
    if (isOpen) {
      getNextTaskId().then(setNextId);
    }
  }, [isOpen]);

  useEffect(() => {
    if(defaultProjectId) {
        setSelectedProjectId(defaultProjectId)
    }
  }, [defaultProjectId]);
  
  const handleProductSelect = (productId: string) => {
    const product = allProducts.find(p => p.id === productId);
    if (product) {
        setTitle(product.name);
        setDescription(product.description || '');
        // Use salesPrice for budget as it represents the cost to the project/customer
        setBudget(product.salesPrice);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger ? trigger : (
            <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Task
            </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add New Task</DialogTitle>
          <DialogDescription>
            Fill in the details below to create a new task. Only title and project are required.
          </DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
          <ScrollArea className="h-[60vh] pr-4">
             {isLoading ? (
                  <div className="space-y-4 py-4">
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-10 w-full" />
                      <Skeleton className="h-20 w-full" />
                      <Skeleton className="h-10 w-full" />
                  </div>
              ) : (
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="id" className="text-right">
                      Task ID
                    </Label>
                    <Input id="id" name="id" className="col-span-3" value={nextId} readOnly />
                  </div>
                  
                  <div className="space-y-2 rounded-md border p-4">
                    <Label>Autofill from Product</Label>
                    <Select onValueChange={handleProductSelect} disabled={!!defaultTitle}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a Finished Good to autofill..." />
                      </SelectTrigger>
                      <SelectContent>
                        {finishedGoods.map((product) => (
                            <SelectItem key={product.id} value={product.id}>{product.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="title" className="text-right">
                      Title <span className="text-destructive">*</span>
                    </Label>
                    <Input id="title" name="title" className="col-span-3" value={title} onChange={(e) => setTitle(e.target.value)} />
                    {state.errors?.title && (
                      <p className="col-span-4 text-red-500 text-xs text-right">{state.errors.title[0]}</p>
                    )}
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="projectId" className="text-right">
                        Project <span className="text-destructive">*</span>
                    </Label>
                    <Select name="projectId" value={selectedProjectId} onValueChange={setSelectedProjectId} disabled={!!defaultProjectId}>
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select a project" />
                      </SelectTrigger>
                      <SelectContent>
                        {projects.map((project) => (
                            <SelectItem key={project.id} value={project.id}>{project.title}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {defaultProjectId && <input type="hidden" name="projectId" value={defaultProjectId} />}
                    {state.errors?.projectId && (
                        <p className="col-span-4 text-red-500 text-xs text-right">{state.errors.projectId[0]}</p>
                    )}
                  </div>
                  <div className="grid grid-cols-4 items-start gap-4">
                    <Label htmlFor="description" className="text-right pt-2">
                      Description
                    </Label>
                    <Textarea id="description" name="description" className="col-span-3" value={description} onChange={(e) => setDescription(e.target.value)} />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="budget" className="text-right">
                      Budget ({currency?.symbol})
                    </Label>
                    <Input id="budget" name="budget" type="number" step="0.01" className="col-span-3" value={budget ?? ''} onChange={(e) => setBudget(parseFloat(e.target.value) || undefined)} />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="assignee" className="text-right">
                      Assignee
                    </Label>
                    <Input id="assignee" name="assignee" className="col-span-3" placeholder="e.g., John Doe" />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label className="text-right">
                      Start Date
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={'outline'}
                          className={cn(
                            'col-span-3 justify-start text-left font-normal',
                            !startDate && 'text-muted-foreground'
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {startDate ? format(startDate, 'PPP') : <span>Pick a date</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={startDate}
                          onSelect={setStartDate}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <input type="hidden" name="startDate" value={startDate?.toISOString() ?? ''} />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label className="text-right">
                      End Date
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant={'outline'}
                          className={cn(
                            'col-span-3 justify-start text-left font-normal',
                            !endDate && 'text-muted-foreground'
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {endDate ? format(endDate, 'PPP') : <span>Pick a date</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={endDate}
                          onSelect={setEndDate}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <input type="hidden" name="endDate" value={endDate?.toISOString() ?? ''} />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="status" className="text-right">
                      Status
                    </Label>
                    <Select name="status" disabled={!selectedProjectId}>
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder={selectedProjectId ? "Select a status" : "Select a project first"} />
                      </SelectTrigger>
                      <SelectContent>
                        {availableStatuses.map((status) => (
                          <SelectItem key={status.name} value={status.name.toLowerCase().replace(/\s/g, '-')}>{status.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="label" className="text-right">
                      Label
                    </Label>
                    <Select name="label">
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select a label" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="bug">Bug</SelectItem>
                        <SelectItem value="feature">Feature</SelectItem>
                        <SelectItem value="documentation">Documentation</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="priority" className="text-right">
                        Priority
                        </Label>
                        <Select name="priority">
                        <SelectTrigger className="col-span-3">
                            <SelectValue placeholder="Select a priority" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                        </SelectContent>
                        </Select>
                    </div>
                </div>
              )}
          </ScrollArea>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <SubmitButton />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
