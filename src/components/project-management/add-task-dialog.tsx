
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
import { CalendarIcon, PlusCircle, Plus, Trash2 } from 'lucide-react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Card } from '../ui/card';

type BudgetItem = {
    productId: string;
    quantity: number;
    cost: number;
    name: string;
};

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
  
  // State for adding a product from a finished good
  const [selectedProduct, setSelectedProduct] = React.useState('');
  const [fromProductQuantity, setFromProductQuantity] = React.useState(1);
  const finishedGoods = React.useMemo(() => allProducts.filter(p => p.type === 'Finished Good'), [allProducts]);
  
  // Budgeting state
  const [budget, setBudget] = React.useState<number | undefined>(defaultBudget);
  const [budgetItems, setBudgetItems] = React.useState<BudgetItem[]>([]);
  const [productBudgetItems, setProductBudgetItems] = React.useState<BudgetItem[]>([]);
  const [selectedBudgetItem, setSelectedBudgetItem] = React.useState('');
  const [budgetItemQuantity, setBudgetItemQuantity] = React.useState(1);
  const [budgetMode, setBudgetMode] = React.useState('simple');

  const rawMaterialsAndServices = React.useMemo(() => allProducts.filter(p => p.type !== 'Finished Good'), [allProducts]);
  const [selectedProductForBudget, setSelectedProductForBudget] = React.useState<Product | null>(null);
  const [selectedFinishedGoodForBudget, setSelectedFinishedGoodForBudget] = React.useState<Product | null>(null);
  
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  
  const selectedProject = projects.find(p => p.id === selectedProjectId);
  const selectedBlueprint = taskBlueprints.find(b => b.id === selectedProject?.taskBlueprintId);
  const availableStatuses = selectedBlueprint?.statuses ?? [];

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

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

    const resetForm = () => {
        formRef.current?.reset();
        setStartDate(undefined);
        setEndDate(undefined);
        setSelectedProjectId(defaultProjectId || '');
        setTitle(defaultTitle || '');
        setDescription(defaultDescription || '');
        setBudget(defaultBudget);
        setBudgetItems([]);
        setProductBudgetItems([]);
        setBudgetMode('simple');
        setSelectedProduct('');
        setFromProductQuantity(1);
    };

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
        resetForm();
      }
    }
  }, [state, toast, defaultProjectId, defaultTitle, defaultDescription, defaultBudget]);

  React.useEffect(() => {
    if (isOpen) {
      getNextTaskId().then(setNextId);
    } else {
        resetForm();
    }
  }, [isOpen]);

  useEffect(() => {
    if(defaultProjectId) {
        setSelectedProjectId(defaultProjectId)
    }
  }, [defaultProjectId]);

  useEffect(() => {
    if (budgetMode === 'build') {
        const total = budgetItems.reduce((acc, item) => acc + item.cost * item.quantity, 0);
        setBudget(total);
    } else if (budgetMode === 'product') {
        const total = productBudgetItems.reduce((acc, item) => acc + item.cost * item.quantity, 0);
        setBudget(total);
    }
  }, [budgetItems, productBudgetItems, budgetMode]);

  useEffect(() => {
    const product = allProducts.find(p => p.id === selectedBudgetItem);
    setSelectedProductForBudget(product || null);
  }, [selectedBudgetItem, allProducts]);

  useEffect(() => {
    const product = finishedGoods.find(p => p.id === selectedProduct);
    setSelectedFinishedGoodForBudget(product || null);
  }, [selectedProduct, finishedGoods]);


  const handleAddBudgetItem = () => {
    const product = allProducts.find(p => p.id === selectedBudgetItem);
    if (!product) return;

    if (!budgetItems.some(item => item.productId === product.id)) {
        setBudgetItems([...budgetItems, {
            productId: product.id,
            name: product.name,
            quantity: budgetItemQuantity,
            cost: product.purchasePrice // Use purchase price for budgeting raw materials
        }]);
        setSelectedBudgetItem('');
        setBudgetItemQuantity(1);
    }
  };
  
    const handleAddProductBudgetItem = () => {
    const product = finishedGoods.find(p => p.id === selectedProduct);
    if (!product) return;

    if (!productBudgetItems.some(item => item.productId === product.id)) {
        setProductBudgetItems([...productBudgetItems, {
            productId: product.id,
            name: product.name,
            quantity: fromProductQuantity,
            cost: product.salesPrice
        }]);
        setSelectedProduct('');
        setFromProductQuantity(1);
    }
  };

  const handleRemoveBudgetItem = (productId: string) => {
    setBudgetItems(budgetItems.filter(item => item.productId !== productId));
  };
  
    const handleRemoveProductBudgetItem = (productId: string) => {
    setProductBudgetItems(productBudgetItems.filter(item => item.productId !== productId));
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
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add New Task</DialogTitle>
          <DialogDescription>
            Fill in the details below to create a new task.
          </DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
          <ScrollArea className="h-[70vh] pr-4">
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
                  
                  {/* Budget Section */}
                  <div className="grid grid-cols-1 gap-4 rounded-lg border p-4">
                     <Label>Budget</Label>
                     <input type="hidden" name="budget" value={budget ?? 0} />
                     <Tabs value={budgetMode} onValueChange={setBudgetMode} className="w-full">
                        <TabsList className="grid w-full grid-cols-3">
                           <TabsTrigger value="simple">Simple</TabsTrigger>
                           <TabsTrigger value="product">From Product</TabsTrigger>
                           <TabsTrigger value="build">Build Budget</TabsTrigger>
                        </TabsList>
                        <TabsContent value="simple">
                             <div className="space-y-2 pt-4">
                                <Label htmlFor="budget-simple" className="text-sm text-muted-foreground">Enter a total budget for this task.</Label>
                                <Input id="budget-simple" type="number" step="0.01" placeholder="e.g., 500.00" value={budget ?? ''} onChange={(e) => setBudget(parseFloat(e.target.value) || undefined)} />
                             </div>
                        </TabsContent>
                        <TabsContent value="product">
                            <div className="space-y-4 pt-4">
                                <div className="flex items-end gap-2">
                                    <div className="flex-1 space-y-1">
                                        <Label htmlFor="finishedGood" className="text-sm text-muted-foreground">Select a finished product.</Label>
                                        <Select onValueChange={setSelectedProduct} value={selectedProduct}>
                                            <SelectTrigger><SelectValue placeholder="Select a finished good" /></SelectTrigger>
                                            <SelectContent>
                                                {finishedGoods.map((product) => (
                                                    <SelectItem key={product.id} value={product.id}>{product.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    {selectedFinishedGoodForBudget && (
                                        <div className="text-sm text-muted-foreground">
                                            Price: {formatCurrency(selectedFinishedGoodForBudget.salesPrice)}
                                        </div>
                                    )}
                                    <div className="space-y-1">
                                        <Label>Qty</Label>
                                        <Input type="number" value={fromProductQuantity} onChange={e => setFromProductQuantity(Number(e.target.value))} className="w-20" min="1" />
                                    </div>
                                    <Button type="button" onClick={handleAddProductBudgetItem} size="icon"><Plus className="h-4 w-4" /></Button>
                                </div>
                                <div className="space-y-2">
                                     {productBudgetItems.map(item => (
                                        <div key={item.productId} className="flex items-center justify-between text-sm p-2 border rounded-md">
                                            <span>{item.name}</span>
                                            <div className="flex items-center gap-4">
                                                <span>{item.quantity} x {formatCurrency(item.cost)}</span>
                                                <span className="font-medium">{formatCurrency(item.quantity * item.cost)}</span>
                                                <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveProductBudgetItem(item.productId)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                 <div className="flex justify-end font-semibold text-lg pt-2 border-t">
                                    Total Budget: {formatCurrency(budget ?? 0)}
                                </div>
                             </div>
                        </TabsContent>
                        <TabsContent value="build">
                            <div className="space-y-4 pt-4">
                                <div className="flex items-end gap-2">
                                    <div className="flex-1 space-y-1">
                                        <Label htmlFor="budget-item-select">Raw Material / Service</Label>
                                        <Select onValueChange={setSelectedBudgetItem} value={selectedBudgetItem}>
                                            <SelectTrigger><SelectValue placeholder="Select an item" /></SelectTrigger>
                                            <SelectContent>
                                                {rawMaterialsAndServices.map(p => <SelectItem key={p.id} value={p.id}>{p.name} ({p.id})</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    {selectedProductForBudget && (
                                        <div className="text-sm text-muted-foreground">
                                            Price: {formatCurrency(selectedProductForBudget.purchasePrice)}
                                        </div>
                                    )}
                                    <div className="space-y-1">
                                        <Label>Qty</Label>
                                        <Input type="number" value={budgetItemQuantity} onChange={e => setBudgetItemQuantity(Number(e.target.value))} className="w-20" min="1" />
                                    </div>
                                    <Button type="button" onClick={handleAddBudgetItem} size="icon"><Plus className="h-4 w-4" /></Button>
                                </div>
                                <div className="space-y-2">
                                    {budgetItems.map(item => (
                                        <div key={item.productId} className="flex items-center justify-between text-sm p-2 border rounded-md">
                                            <span>{item.name}</span>
                                            <div className="flex items-center gap-4">
                                                <span>{item.quantity} x {formatCurrency(item.cost)}</span>
                                                <span className="font-medium">{formatCurrency(item.quantity * item.cost)}</span>
                                                <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveBudgetItem(item.productId)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex justify-end font-semibold text-lg border-t pt-2">
                                    Total Budget: {formatCurrency(budget ?? 0)}
                                </div>
                            </div>
                        </TabsContent>
                     </Tabs>
                  </div>
                  {/* End Budget Section */}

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
