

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
import { getProducts as fetchProducts, getProductCategories } from '@/lib/db';
import type { Product } from '../purchase/products-list';
import { Skeleton } from '../ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Card } from '../ui/card';
import type { BudgetItem, ProductCategory } from '@/lib/db';

const initialState = { message: '', errors: {} };

function SubmitButton() {
    return <Button type="submit">Create Task</Button>;
}

interface AddTaskDialogProps {
    projects: Project[];
    taskBlueprints: TaskBlueprint[];
    defaultProjectId?: string;
    trigger?: React.ReactNode;
}

export function AddTaskDialog({ 
    projects, 
    taskBlueprints, 
    defaultProjectId, 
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
  const [productCategories, setProductCategories] = React.useState<ProductCategory[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  // Unified budgeting state
  const [budget, setBudget] = React.useState<number | undefined>(undefined);
  const [budgetItems, setBudgetItems] = React.useState<BudgetItem[]>([]);
  const [selectedProduct, setSelectedProduct] = React.useState('');
  const [productQuantity, setProductQuantity] = React.useState(1);
  const [budgetMode, setBudgetMode] = React.useState('simple');

  const [expenseName, setExpenseName] = React.useState('');
  const [expenseCost, setExpenseCost] = React.useState<number | ''>('');

  const [miscCategory, setMiscCategory] = React.useState('');
  const [miscCost, setMiscCost] = React.useState<number | ''>('');
  
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  
  const selectedProject = projects.find(p => p.id === selectedProjectId);
  const selectedBlueprint = taskBlueprints.find(b => b.id === selectedProject?.taskBlueprintId);
  const availableStatuses = selectedBlueprint?.statuses ?? [];

  const materialProducts = React.useMemo(() => allProducts.filter(p => p.type === 'Raw Material'), [allProducts]);
  const serviceProducts = React.useMemo(() => allProducts.filter(p => p.type === 'Service'), [allProducts]);
  const miscSubcategories = React.useMemo(() => {
    const miscCat = productCategories.find(c => c.productType === 'Miscellaneous Product');
    return miscCat ? miscCat.subcategories : [];
  }, [productCategories]);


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
            const [fetchedProducts, fetchedCategories] = await Promise.all([
                fetchProducts(),
                getProductCategories(),
            ]);
            setAllProducts(fetchedProducts);
            setProductCategories(fetchedCategories);
            setIsLoading(false);
        }
    }
    fetchData();
  }, [isOpen]);

  const resetForm = React.useCallback(() => {
    formRef.current?.reset();
    setStartDate(undefined);
    setEndDate(undefined);
    setSelectedProjectId(defaultProjectId || '');
    setBudget(undefined);
    setBudgetItems([]);
    setBudgetMode('simple');
    setSelectedProduct('');
    setProductQuantity(1);
    setExpenseName('');
    setExpenseCost('');
    setMiscCategory('');
    setMiscCost('');
  }, [defaultProjectId]);

  React.useEffect(() => {
    if (state.message) {
      if (state.errors && Object.keys(state.errors).length > 0) {
        toast({ variant: 'destructive', title: 'Error', description: state.message });
      } else {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
        resetForm();
      }
    }
  }, [state, toast, resetForm]);

  React.useEffect(() => {
    if (isOpen) {
      getNextTaskId().then(setNextId);
    } else {
        resetForm();
    }
  }, [isOpen, resetForm]);

  useEffect(() => {
    if(defaultProjectId) {
        setSelectedProjectId(defaultProjectId);
    }
  }, [defaultProjectId]);

  useEffect(() => {
    if (budgetMode === 'items') {
        const itemTotal = budgetItems.reduce((acc, item) => acc + item.cost * item.quantity, 0);
        setBudget(itemTotal);
    }
  }, [budgetItems, budgetMode]);

  const handleAddBudgetItem = () => {
    const product = allProducts.find(p => p.id === selectedProduct);
    if (!product) return;

    if (!budgetItems.some(item => item.id === product.id)) {
        const cost = product.type === 'Finished Good' ? product.salesPrice : product.purchasePrice;
        setBudgetItems([...budgetItems, {
            id: product.id,
            name: product.name,
            quantity: productQuantity,
            cost: cost,
            type: product.type === 'Service' ? 'labor' : 'product'
        }]);
        setSelectedProduct('');
        setProductQuantity(1);
    }
  };

  const handleRemoveBudgetItem = (itemId: string) => {
    setBudgetItems(budgetItems.filter(item => item.id !== itemId));
  };

  const handleAddOtherExpense = () => {
    if(expenseName.trim() && typeof expenseCost === 'number' && expenseCost > 0) {
        setBudgetItems([...budgetItems, {
            id: `expense-${Date.now()}`,
            name: expenseName,
            quantity: 1,
            cost: expenseCost,
            type: 'expense'
        }]);
        setExpenseName('');
        setExpenseCost('');
    }
  };

  const handleAddMiscItem = () => {
    if(miscCategory.trim() && typeof miscCost === 'number' && miscCost > 0) {
        setBudgetItems([...budgetItems, {
            id: `misc-${miscCategory}-${Date.now()}`,
            name: `Consumables: ${miscCategory}`,
            quantity: 1,
            cost: miscCost,
            type: 'expense' // Treat as expense for budgeting
        }]);
        setMiscCategory('');
        setMiscCost('');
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
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add New Task</DialogTitle>
          <DialogDescription>
            Fill in the details below to create a new task.
          </DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={(formData) => {
            formData.set('budgetItems', JSON.stringify(budgetItems));
            dispatch(formData);
        }}>
          <input type="hidden" name="budget" value={budget ?? 0} />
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
                    <Input id="title" name="title" className="col-span-3" />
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
                    <Textarea id="description" name="description" className="col-span-3" />
                  </div>
                  
                  <div className="grid grid-cols-1 gap-4 rounded-lg border p-4">
                     <Label>Budget</Label>
                     <Tabs value={budgetMode} onValueChange={setBudgetMode} className="w-full">
                        <TabsList className="grid w-full grid-cols-2">
                           <TabsTrigger value="simple">Simple</TabsTrigger>
                           <TabsTrigger value="items">From Items</TabsTrigger>
                        </TabsList>
                        <TabsContent value="simple">
                             <div className="space-y-2 pt-4">
                                <Label htmlFor="budget-simple" className="text-sm text-muted-foreground">Enter a total budget for this task.</Label>
                                <Input id="budget-simple" name="budget" type="number" step="0.01" placeholder="e.g., 500.00" value={budget ?? ''} onChange={(e) => setBudget(parseFloat(e.target.value) || undefined)} />
                             </div>
                        </TabsContent>
                        <TabsContent value="items">
                            <Tabs defaultValue="materials" className="w-full pt-4">
                                <TabsList className="grid w-full grid-cols-4">
                                    <TabsTrigger value="materials">Materials</TabsTrigger>
                                    <TabsTrigger value="labor">Labor</TabsTrigger>
                                    <TabsTrigger value="consumables">Consumables</TabsTrigger>
                                    <TabsTrigger value="expenses">Other Expenses</TabsTrigger>
                                </TabsList>
                                <TabsContent value="materials" className="pt-4">
                                    <div className="flex items-end gap-2">
                                        <div className="flex-1 space-y-1">
                                            <Label htmlFor="budget-item-select">Product</Label>
                                            <Select onValueChange={setSelectedProduct} value={selectedProduct}>
                                                <SelectTrigger><SelectValue placeholder="Select a material" /></SelectTrigger>
                                                <SelectContent>
                                                    {materialProducts.map(p => <SelectItem key={p.id} value={p.id}>{p.name} ({p.id})</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-1">
                                            <Label>Price</Label>
                                            <Input readOnly value={formatCurrency(allProducts.find(p => p.id === selectedProduct)?.purchasePrice || 0)} className="w-24 bg-muted" />
                                        </div>
                                        <div className="space-y-1">
                                            <Label>Qty</Label>
                                            <Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} className="w-20" min="1" />
                                        </div>
                                        <Button type="button" onClick={handleAddBudgetItem} size="icon"><Plus className="h-4 w-4" /></Button>
                                    </div>
                                </TabsContent>
                                <TabsContent value="labor" className="pt-4">
                                     <div className="flex items-end gap-2">
                                        <div className="flex-1 space-y-1">
                                            <Label htmlFor="budget-item-select">Service / Labor</Label>
                                            <Select onValueChange={setSelectedProduct} value={selectedProduct}>
                                                <SelectTrigger><SelectValue placeholder="Select a service" /></SelectTrigger>
                                                <SelectContent>
                                                    {serviceProducts.map(p => <SelectItem key={p.id} value={p.id}>{p.name} ({p.id})</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-1">
                                            <Label>Rate/hr</Label>
                                            <Input readOnly value={formatCurrency(allProducts.find(p => p.id === selectedProduct)?.purchasePrice || 0)} className="w-24 bg-muted" />
                                        </div>
                                        <div className="space-y-1">
                                            <Label>Hours</Label>
                                            <Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} className="w-20" min="1" />
                                        </div>
                                        <Button type="button" onClick={handleAddBudgetItem} size="icon"><Plus className="h-4 w-4" /></Button>
                                    </div>
                                </TabsContent>
                                <TabsContent value="consumables" className="pt-4 space-y-2">
                                <div className="flex items-end gap-2">
                                  <div className="flex-1 space-y-1">
                                    <Label htmlFor="misc-category">Category</Label>
                                    <Select onValueChange={setMiscCategory} value={miscCategory}>
                                        <SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger>
                                        <SelectContent>
                                            {miscSubcategories.map(s => <SelectItem key={s.name} value={s.name}>{s.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="space-y-1">
                                    <Label htmlFor="misc-cost">Budgeted Amount</Label>
                                    <Input id="misc-cost" type="number" value={miscCost} onChange={e => setMiscCost(parseFloat(e.target.value) || '')} placeholder="e.g. 100.00" />
                                  </div>
                                  <Button type="button" onClick={handleAddMiscItem} size="icon"><Plus className="h-4 w-4" /></Button>
                                </div>
                            </TabsContent>
                           <TabsContent value="expenses" className="pt-4 space-y-2">
                                <div className="flex items-end gap-2">
                                  <div className="flex-1 space-y-1">
                                    <Label htmlFor="expense-name">Expense Name</Label>
                                    <Input id="expense-name" value={expenseName} onChange={e => setExpenseName(e.target.value)} placeholder="e.g. Permit Fees"/>
                                  </div>
                                  <div className="space-y-1">
                                    <Label htmlFor="expense-cost">Amount</Label>
                                    <Input id="expense-cost" type="number" value={expenseCost} onChange={e => setExpenseCost(parseFloat(e.target.value) || '')} placeholder="e.g. 250.00" />
                                  </div>
                                  <Button type="button" onClick={handleAddOtherExpense} size="icon"><Plus className="h-4 w-4" /></Button>
                                </div>
                            </TabsContent>
                            </Tabs>
                            <div className="space-y-2 mt-4">
                                {budgetItems.map(item => (
                                    <div key={item.id} className="flex items-center justify-between text-sm p-2 border rounded-md">
                                        <span>{item.name} <span className="text-muted-foreground text-xs">({item.type})</span></span>
                                        <div className="flex items-center gap-4">
                                            <span>{item.quantity} x {formatCurrency(item.cost)}</span>
                                            <span className="font-medium">{formatCurrency(item.quantity * item.cost)}</span>
                                            <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveBudgetItem(item.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-end font-semibold text-lg border-t pt-2 mt-4">
                                Total Budget: {formatCurrency(budget ?? 0)}
                            </div>
                        </TabsContent>
                     </Tabs>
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

