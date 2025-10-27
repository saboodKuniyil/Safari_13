
'use client';

import * as React from 'react';
import { useActionState } from 'react';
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
import { CalendarIcon, PlusCircle, Plus, Trash2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import type { Task, Product, DespatchItem, Project, BudgetItem, ProductCategory, SalesOrder, Unit, UnitOfMeasure } from '@/lib/db';
import { useModules } from '@/context/modules-context';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { getNextDespatchId, createDespatch } from '@/app/store/despatches/actions';
import { Card } from '../ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { Alert, AlertDescription } from '../ui/alert';
import { getProductCategories, getSalesOrders, getUnits as fetchUnits } from '@/lib/db';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Table, TableBody, TableCell, TableRow } from '../ui/table';

const initialState = { message: '', errors: {} };

interface AddDespatchDialogProps {
    tasks: Task[];
    products: Product[];
    projects: Project[];
}

export function AddDespatchDialog({ tasks, products, projects }: AddDespatchDialogProps) {
  const [state, dispatch] = useActionState(createDespatch, initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const [nextId, setNextId] = React.useState('');
  const [despatchDate, setDespatchDate] = React.useState<Date | undefined>(new Date());
  const [items, setItems] = React.useState<DespatchItem[]>([]);
  const [totalCost, setTotalCost] = React.useState(0);
  
  const [despatchType, setDespatchType] = React.useState<'project' | 'sales-order'>('project');
  const [selectedProjectId, setSelectedProjectId] = React.useState<string | null>(null);
  const [availableTasks, setAvailableTasks] = React.useState<Task[]>([]);
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(null);
  const [selectedTask, setSelectedTask] = React.useState<Task | null>(null);

  const [salesOrders, setSalesOrders] = React.useState<SalesOrder[]>([]);
  const [selectedSOId, setSelectedSOId] = React.useState<string | null>(null);
  const [selectedSO, setSelectedSO] = React.useState<SalesOrder | null>(null);
  const [selectedSOLineItemId, setSelectedSOLineItemId] = React.useState<string | null>(null);

  const [selectedProduct, setSelectedProduct] = React.useState('');
  const [productQuantity, setProductQuantity] = React.useState(1);
  
  const [productCategories, setProductCategories] = React.useState<ProductCategory[]>([]);
  const [miscCategory, setMiscCategory] = React.useState('');
  const [miscCost, setMiscCost] = React.useState(0);
  const [miscDescription, setMiscDescription] = React.useState('');

  const [allUoms, setAllUoms] = React.useState<UnitOfMeasure[]>([]);
  const [productUnit, setProductUnit] = React.useState('');
  const [availableUnits, setAvailableUnits] = React.useState<Unit[]>([]);
  const [rate, setRate] = React.useState(0);


  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const { currency } = useModules();
  
  const rawMaterials = React.useMemo(() => products.filter(p => p.type === 'Raw Material'), [products]);

  const isTotalOverBudget = selectedTask?.budget ? totalCost > selectedTask.budget : false;

  const miscSubcategories = React.useMemo(() => {
    const miscCat = productCategories.find(c => c.productType === 'Consumables');
    return miscCat ? miscCat.subcategories : [];
  }, [productCategories]);


  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const resetForm = React.useCallback(() => {
    formRef.current?.reset();
    setDespatchDate(new Date());
    setItems([]);
    setSelectedProjectId(null);
    setAvailableTasks([]);
    setSelectedTaskId(null);
    setSelectedTask(null);
    setMiscCategory('');
    setMiscCost(0);
    setMiscDescription('');
    setDespatchType('project');
    setSelectedSOId(null);
    setSelectedSO(null);
    setSelectedSOLineItemId(null);
  }, []);
  
  React.useEffect(() => {
    async function fetchInitialData() {
        if(isOpen) {
            const [categories, fetchedSalesOrders, fetchedUoms] = await Promise.all([
                getProductCategories(),
                getSalesOrders(),
                fetchUnits(),
            ]);
            setProductCategories(categories);
            setSalesOrders(fetchedSalesOrders.filter(so => so.status === 'in-production'));
            setAllUoms(fetchedUoms);
        }
    }
    fetchInitialData();
  }, [isOpen]);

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
      getNextDespatchId().then(setNextId);
      setDespatchDate(new Date());
    }
  }, [isOpen]);
  
  React.useEffect(() => {
    const cost = items.reduce((acc, item) => acc + item.cost * item.quantity, 0);
    setTotalCost(cost);
  }, [items]);
  
   const getUnitFamily = React.useCallback((baseUnitName: string): Unit[] => {
      if (!baseUnitName || allUoms.length === 0) return [];
      const uomGroup = allUoms.find(uom => uom.baseUnit === baseUnitName);
      return uomGroup ? uomGroup.units : [];
  }, [allUoms]);

  React.useEffect(() => {
    const product = products.find(p => p.id === selectedProduct);
    if(product) {
        setAvailableUnits(getUnitFamily(product.unit));
        setProductUnit(product.unit);
    } else {
        setProductUnit('');
        setAvailableUnits([]);
    }
  }, [selectedProduct, products, getUnitFamily]);
  
  const getConversionFactor = React.useCallback((unitName: string, baseUnitName: string): number => {
    if (unitName === baseUnitName) return 1;
    const uomGroup = allUoms.find(uom => uom.baseUnit === baseUnitName);
    if (!uomGroup) return 1;
    const unit = uomGroup.units.find((u: Unit) => u.name === unitName);
    return unit?.factor || 1;
  }, [allUoms]);

  React.useEffect(() => {
    const product = products.find(p => p.id === selectedProduct);
    if (!product || !productUnit) {
        setRate(0);
        return;
    }
    const pricePerBaseUnit = product.purchasePrice;
    const conversionFactor = getConversionFactor(productUnit, product.unit);
    setRate(pricePerBaseUnit * conversionFactor);
  }, [selectedProduct, productUnit, products, getConversionFactor]);

  React.useEffect(() => {
    if (selectedProjectId) {
      setAvailableTasks(tasks.filter(t => t.projectId === selectedProjectId));
      setSelectedTaskId(null);
      setSelectedTask(null);
    } else {
      setAvailableTasks([]);
      setSelectedTaskId(null);
      setSelectedTask(null);
    }
  }, [selectedProjectId, tasks]);

  React.useEffect(() => {
    if (selectedTaskId) {
      setSelectedTask(tasks.find(t => t.id === selectedTaskId) || null);
    } else {
      setSelectedTask(null);
    }
  }, [selectedTaskId, tasks]);
  
  React.useEffect(() => {
    if (selectedSOId) {
        setSelectedSO(salesOrders.find(so => so.id === selectedSOId) || null);
    } else {
        setSelectedSO(null);
    }
    setSelectedSOLineItemId(null);
  }, [selectedSOId, salesOrders]);
  
  const handleAddProductItem = () => {
    const product = products.find(p => p.id === selectedProduct);
    if (!product || productQuantity <= 0) return;
    
    const newItem: DespatchItem = {
      productId: product.id,
      name: product.name,
      quantity: productQuantity,
      cost: rate,
    };
    setItems([...items, newItem]);
    
    setSelectedProduct('');
    setProductQuantity(1);
    setProductUnit('');
    setRate(0);
  };
  
  const handleAddMiscCostItem = () => {
    if(!miscCategory || miscCost <= 0) return;
    const newItem: DespatchItem = {
      productId: `misc-cat-${miscCategory.toLowerCase().replace(/\s/g, '-')}`,
      name: `${miscCategory}: ${miscDescription || 'Miscellaneous Cost'}`,
      quantity: 1,
      cost: miscCost,
    };
    setItems([...items, newItem]);
    setMiscCategory('');
    setMiscCost(0);
    setMiscDescription('');
  };


  const handleRemoveItem = (productId: string) => {
    setItems(items.filter(item => item.productId !== productId));
  };
  
  const getTaskIdentifier = () => {
    if (despatchType === 'project') return selectedTaskId;
    if (despatchType === 'sales-order') return selectedSOLineItemId;
    return '';
  }
  
  const isTargetSelected = !!getTaskIdentifier();


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          New Despatch
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>New Material Despatch</DialogTitle>
          <DialogDescription>Record materials and goods despatched for a job.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
          <input type="hidden" name="id" value={nextId} />
          <input type="hidden" name="despatchDate" value={despatchDate?.toISOString() ?? ''} />
          <input type="hidden" name="items" value={JSON.stringify(items)} />
          <input type="hidden" name="totalCost" value={totalCost} />
          <input type="hidden" name="taskId" value={getTaskIdentifier() || ''} />
           {despatchType === 'sales-order' && <input type="hidden" name="salesOrderId" value={selectedSOId || ''} />}
          <ScrollArea className="h-[70vh] pr-4">
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label>Despatch ID</Label>
                    <Input value={nextId} readOnly className="bg-muted" />
                </div>
                <div className="space-y-2">
                    <Label>Despatch Date</Label>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                            variant={'outline'}
                            className={cn('w-full justify-start text-left font-normal', !despatchDate && 'text-muted-foreground')}
                            >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {despatchDate ? format(despatchDate, 'PPP') : <span>Pick a date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={despatchDate} onSelect={setDespatchDate} initialFocus /></PopoverContent>
                    </Popover>
                    {state.errors?.despatchDate && <p className="text-red-500 text-xs">{state.errors.despatchDate[0]}</p>}
                </div>
              </div>
               <div className="space-y-2">
                  <Label>Despatch For</Label>
                  <RadioGroup name="despatchType" value={despatchType} onValueChange={(v) => setDespatchType(v as 'project' | 'sales-order')} className="flex gap-4">
                      <div className="flex items-center space-x-2"><RadioGroupItem value="project" id="project" /><Label htmlFor="project">Project Task</Label></div>
                      <div className="flex items-center space-x-2"><RadioGroupItem value="sales-order" id="sales-order" /><Label htmlFor="sales-order">Sales Order</Label></div>
                  </RadioGroup>
              </div>

               {despatchType === 'project' ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Project</Label>
                      <Select onValueChange={setSelectedProjectId}>
                          <SelectTrigger><SelectValue placeholder="Select a project" /></SelectTrigger>
                          <SelectContent>
                              {projects.map(project => <SelectItem key={project.id} value={project.id}>{project.title} ({project.id})</SelectItem>)}
                          </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Job / Task</Label>
                      <Select onValueChange={setSelectedTaskId} value={selectedTaskId || ''} disabled={!selectedProjectId}>
                          <SelectTrigger><SelectValue placeholder={selectedProjectId ? "Select a task" : "Select a project first"} /></SelectTrigger>
                          <SelectContent>
                              {availableTasks.map(task => <SelectItem key={task.id} value={task.id}>{task.title} ({task.id})</SelectItem>)}
                          </SelectContent>
                      </Select>
                      {state.errors?.taskId && <p className="text-red-500 text-xs">{state.errors.taskId[0]}</p>}
                    </div>
                  </div>
              ) : (
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>Sales Order</Label>
                        <Select onValueChange={setSelectedSOId}>
                            <SelectTrigger><SelectValue placeholder="Select an order" /></SelectTrigger>
                            <SelectContent>
                                {salesOrders.map(so => <SelectItem key={so.id} value={so.id}>{so.title} ({so.id})</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Line Item</Label>
                        <Select onValueChange={setSelectedSOLineItemId} value={selectedSOLineItemId || ''} disabled={!selectedSO}>
                            <SelectTrigger><SelectValue placeholder={selectedSO ? "Select an item" : "Select an order first"} /></SelectTrigger>
                            <SelectContent>
                                {selectedSO?.items.map(item => <SelectItem key={item.id} value={item.id}>{item.title}</SelectItem>)}
                            </SelectContent>
                        </Select>
                         {state.errors?.taskId && <p className="text-red-500 text-xs">{state.errors.taskId[0]}</p>}
                    </div>
                 </div>
              )}

             <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea name="notes" placeholder="Add any notes for this despatch..." />
             </div>

            {selectedTask && selectedTask.budgetItems && selectedTask.budgetItems.length > 0 && (
                <Card className="p-4 space-y-2 bg-muted/50">
                    <Label>Budgeted Items for Task: <span className="font-semibold">{selectedTask.title}</span></Label>
                    <div className="rounded-md border bg-background">
                         {selectedTask.budgetItems.map(item => (
                            <div key={item.id} className="flex items-center justify-between text-sm p-2 border-b">
                                <span>{item.name}</span>
                                <div className="flex items-center gap-4">
                                    <span>Qty: {item.quantity}</span>
                                    <span className="font-medium">{formatCurrency(item.quantity * item.cost)}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                     <div className="flex justify-end font-semibold text-base border-t pt-2 mt-2">
                        Total Budget: {formatCurrency(selectedTask.budget ?? 0)}
                    </div>
                </Card>
            )}
             <div className="space-y-2">
                <Label>Items to Despatch</Label>
                 <div className="rounded-md border p-2">
                    <Table>
                        <TableBody>
                            {items.map(item => (
                                <TableRow key={item.productId}>
                                    <TableCell>{item.name}</TableCell>
                                    <TableCell className="text-right">{item.quantity} x {formatCurrency(item.cost)}</TableCell>
                                    <TableCell className="text-right font-medium">{formatCurrency(item.quantity * item.cost)}</TableCell>
                                    <TableCell className="w-10 p-0">
                                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleRemoveItem(item.productId)}>
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                             {items.length === 0 && (
                                <TableRow><TableCell colSpan={4} className="h-10 text-center text-muted-foreground">No items added yet.</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>
             
             <Card className="p-4 space-y-4" disabled={!isTargetSelected}>
                <Tabs defaultValue="raw-material">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="raw-material">Raw Material</TabsTrigger>
                        <TabsTrigger value="misc">Consumables</TabsTrigger>
                    </TabsList>
                    <TabsContent value="raw-material" className="pt-4">
                         <div className="grid grid-cols-[1fr_auto_auto_auto_auto] items-end gap-2">
                            <div className="space-y-1">
                                <Label htmlFor="product-select" className="text-xs">Product</Label>
                                <Select onValueChange={setSelectedProduct} value={selectedProduct} disabled={!isTargetSelected}>
                                    <SelectTrigger><SelectValue placeholder="Select a raw material" /></SelectTrigger>
                                    <SelectContent>
                                        {rawMaterials.map(p => <SelectItem key={p.id} value={p.id}>{p.name} (Stock: {p.stock} {p.unit})</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1">
                                <Label className="text-xs">Quantity</Label>
                                <Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} className="w-20" min="1" disabled={!isTargetSelected} />
                            </div>
                             <div className="space-y-1">
                                <Label className="text-xs">Unit</Label>
                                <Select value={productUnit} onValueChange={setProductUnit} disabled={!availableUnits || availableUnits.length === 0 || !isTargetSelected}>
                                    <SelectTrigger className="w-24"><SelectValue placeholder="Unit" /></SelectTrigger>
                                    <SelectContent>{availableUnits.map(unit => (<SelectItem key={unit.id} value={unit.name}>{unit.abbreviation}</SelectItem>))}</SelectContent>
                                </Select>
                            </div>
                             <div className="space-y-1">
                                <Label className="text-xs">Rate</Label>
                                <Input readOnly value={formatCurrency(rate)} className="w-28 bg-muted text-right" disabled={!isTargetSelected} />
                            </div>
                            <Button type="button" onClick={handleAddProductItem} disabled={!isTargetSelected}><Plus className="h-4 w-4 mr-2" />Add</Button>
                        </div>
                    </TabsContent>
                    <TabsContent value="misc" className="pt-4 space-y-2">
                         <div className="flex items-end gap-2">
                            <div className="flex-1 space-y-1">
                                <Label className="text-xs">Category</Label>
                                <Select onValueChange={setMiscCategory} value={miscCategory} disabled={!isTargetSelected}>
                                    <SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger>
                                    <SelectContent>
                                        {miscSubcategories.map(s => <SelectItem key={s.name} value={s.name}>{s.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                             <div className="space-y-1">
                                <Label className="text-xs">Total Cost</Label>
                                <Input type="number" value={miscCost} onChange={(e) => setMiscCost(Number(e.target.value))} className="w-32" disabled={!isTargetSelected} />
                            </div>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Description (Optional)</Label>
                            <Input placeholder="e.g., box of assorted screws" value={miscDescription} onChange={(e) => setMiscDescription(e.target.value)} disabled={!isTargetSelected} />
                        </div>
                         <div className="flex justify-end">
                            <Button type="button" onClick={handleAddMiscCostItem} disabled={!isTargetSelected}><Plus className="h-4 w-4 mr-2" />Add Cost</Button>
                        </div>
                    </TabsContent>
                </Tabs>
                {state.errors?.items && <p className="text-red-500 text-xs text-center pt-2">{state.errors.items[0]}</p>}
             </Card>

             <div className="flex justify-end mt-4">
                <div className="w-72 space-y-2 text-sm">
                    {isTotalOverBudget && (
                        <Alert variant="destructive" className="p-2">
                            <AlertDescription className="flex items-center gap-2 text-xs">
                               <AlertTriangle className="h-4 w-4" /> Total cost exceeds task budget by {formatCurrency(totalCost - (selectedTask?.budget || 0))}.
                            </AlertDescription>
                        </Alert>
                    )}
                    <div className="flex justify-between border-t pt-2 font-semibold text-lg">
                        <span>Total Despatch Cost:</span>
                        <span className="font-mono">{formatCurrency(totalCost)}</span>
                    </div>
                </div>
             </div>
          </div>
          </ScrollArea>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button type="submit" disabled={!isTargetSelected}>Create Despatch</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
