
'use client';

import * as React from 'react';
import { useActionState } from 'react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CalendarIcon, Plus, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import type { Task, Product, Despatch, DespatchItem, Project, ProductCategory, UnitOfMeasure, Unit } from '@/lib/db';
import { useModules } from '@/context/modules-context';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { updateDespatch } from '@/app/store/despatches/actions';
import { Card } from '../ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { getAdhocItems, getProductCategories, getProducts as fetchProducts, getUnits as fetchUnits } from '@/lib/db';

const initialState = { message: '', errors: [] };

interface EditDespatchDialogProps {
    despatch: Despatch;
    tasks: Task[];
    products: Product[];
    projects: Project[];
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
}

export function EditDespatchDialog({ despatch, tasks, products, projects, isOpen, setIsOpen }: EditDespatchDialogProps) {
  const [state, dispatch] = useActionState(updateDespatch, initialState);
  const [despatchDate, setDespatchDate] = React.useState<Date | undefined>(new Date(despatch.despatchDate));
  const [items, setItems] = React.useState<DespatchItem[]>(despatch.items);
  const [totalCost, setTotalCost] = React.useState(despatch.totalCost);
  
  const [selectedProjectId, setSelectedProjectId] = React.useState<string | null>(null);
  const [availableTasks, setAvailableTasks] = React.useState<Task[]>([]);
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(despatch.taskId);
  
  const [selectedProduct, setSelectedProduct] = React.useState('');
  const [productQuantity, setProductQuantity] = React.useState(1);
  const [miscCost, setMiscCost] = React.useState(0);
  const [miscDescription, setMiscDescription] = React.useState('');
  const [productCategories, setProductCategories] = React.useState<ProductCategory[]>([]);
  const [miscCategory, setMiscCategory] = React.useState('');
  
  const [allUoms, setAllUoms] = React.useState<UnitOfMeasure[]>([]);
  const [productUnit, setProductUnit] = React.useState('');
  const [availableUnits, setAvailableUnits] = React.useState<Unit[]>([]);
  const [rate, setRate] = React.useState(0);
  
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const { currency } = useModules();

  const rawMaterials = React.useMemo(() => products.filter(p => p.type === 'Raw Material'), [products]);
  const miscSubcategories = React.useMemo(() => {
    const miscCat = productCategories.find(c => c.productType === 'Consumables');
    return miscCat ? miscCat.subcategories : [];
  }, [productCategories]);

  React.useEffect(() => {
    async function fetchInitialData() {
        if(isOpen) {
            const [categories, fetchedUoms] = await Promise.all([
                getProductCategories(),
                fetchUnits(),
            ]);
            setProductCategories(categories);
            setAllUoms(fetchedUoms);
        }
    }
    fetchInitialData();
  }, [isOpen]);
  
  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  React.useEffect(() => {
    if (state.message) {
      if (state.errors && state.errors.length > 0) {
        toast({ variant: 'destructive', title: 'Error', description: state.message });
      } else {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
      }
    }
  }, [state, toast, setIsOpen]);

  React.useEffect(() => {
    setItems(despatch.items);
    setDespatchDate(new Date(despatch.despatchDate));
    setSelectedTaskId(despatch.taskId);
    const task = tasks.find(t => t.id === despatch.taskId);
    if(task) setSelectedProjectId(task.projectId);
  }, [despatch, tasks]);

  React.useEffect(() => {
    const cost = items.reduce((acc, item) => acc + item.cost * item.quantity, 0);
    setTotalCost(cost);
  }, [items]);

  React.useEffect(() => {
    if (selectedProjectId) {
      setAvailableTasks(tasks.filter(t => t.projectId === selectedProjectId));
    } else {
      setAvailableTasks([]);
    }
  }, [selectedProjectId, tasks]);

  const getUnitFamily = React.useCallback((baseUnitName: string): Unit[] => {
      if (!baseUnitName || allUoms.length === 0) return [];
      const uomGroup = allUoms.find(uom => uom.baseUnit === baseUnitName);
      return uomGroup ? uomGroup.units : [];
  }, [allUoms]);

  const getConversionFactor = React.useCallback((unitName: string, baseUnitName: string): number => {
      if (unitName === baseUnitName) return 1;
      const uomGroup = allUoms.find(uom => uom.baseUnit === baseUnitName);
      if (!uomGroup) return 1;
      const unit = uomGroup.units.find((u: Unit) => u.name === unitName);
      return unit?.factor || 1;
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

  const handleAddProductItem = () => {
    const product = products.find(p => p.id === selectedProduct);
    if (!product || productQuantity <= 0) return;
    setItems([...items, { productId: product.id, name: product.name, quantity: productQuantity, cost: rate }]);
    setSelectedProduct(''); setProductQuantity(1); setProductUnit(''); setRate(0);
  };
  
  const handleAddMiscCostItem = () => {
    if(!miscCategory || miscCost <= 0) return;
    setItems([...items, { productId: `misc-cat-${miscCategory.toLowerCase().replace(/\s/g, '-')}`, name: `${miscCategory}: ${miscDescription || 'Miscellaneous Cost'}`, quantity: 1, cost: miscCost }]);
    setMiscCategory(''); setMiscCost(0); setMiscDescription('');
  };

  const handleRemoveItem = (productId: string) => setItems(items.filter(item => item.productId !== productId));

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-3xl">
        <DialogHeader><DialogTitle>Edit Despatch #{despatch.id}</DialogTitle></DialogHeader>
        <form ref={formRef} action={dispatch}>
          <input type="hidden" name="id" value={despatch.id} />
          <input type="hidden" name="despatchDate" value={despatchDate?.toISOString() ?? ''} />
          <input type="hidden" name="items" value={JSON.stringify(items)} />
          <input type="hidden" name="totalCost" value={totalCost} />
          <input type="hidden" name="taskId" value={selectedTaskId || ''} />
          <ScrollArea className="h-[70vh] pr-4">
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label>Project</Label>
                    <Select value={selectedProjectId || ''} onValueChange={setSelectedProjectId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>)}</SelectContent></Select>
                </div>
                <div className="space-y-2">
                    <Label>Job / Task</Label>
                    <Select value={selectedTaskId || ''} onValueChange={setSelectedTaskId} disabled={!selectedProjectId}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{availableTasks.map(t => <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>)}</SelectContent></Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Items Despatched</Label>
                <div className="rounded-md border p-2">{items.map((item, index) => (<div key={index} className="flex justify-between items-center p-1"><p>{item.name} - Qty: {item.quantity}</p><Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveItem(item.productId)}><Trash2 className="h-4 w-4 text-destructive"/></Button></div>))}</div>
              </div>
              <Card className="p-4 space-y-4">
                <Tabs defaultValue="raw-material">
                  <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="raw-material">Raw Material</TabsTrigger><TabsTrigger value="misc">Consumables</TabsTrigger></TabsList>
                  <TabsContent value="raw-material" className="pt-4"><div className="grid grid-cols-[1fr_auto_auto_auto_auto] items-end gap-2"><div className="space-y-1"><Label className="text-xs">Product</Label><Select onValueChange={setSelectedProduct} value={selectedProduct}><SelectTrigger><SelectValue placeholder="Select material"/></SelectTrigger><SelectContent>{rawMaterials.map(p => <SelectItem key={p.id} value={p.id}>{p.name} (Stock: {p.stock})</SelectItem>)}</SelectContent></Select></div><div className="space-y-1"><Label className="text-xs">Qty</Label><Input type="number" value={productQuantity} onChange={e => setProductQuantity(Number(e.target.value))} className="w-20"/></div><div className="space-y-1"><Label className="text-xs">Unit</Label><Select value={productUnit} onValueChange={setProductUnit} disabled={!availableUnits || availableUnits.length===0}><SelectTrigger className="w-24"><SelectValue/></SelectTrigger><SelectContent>{availableUnits.map(unit=>(<SelectItem key={unit.id} value={unit.name}>{unit.abbreviation}</SelectItem>))}</SelectContent></Select></div><div className="space-y-1"><Label className="text-xs">Rate</Label><Input readOnly value={formatCurrency(rate)} className="w-28 bg-muted text-right"/></div><Button type="button" onClick={handleAddProductItem}><Plus className="h-4 w-4 mr-2"/>Add</Button></div></TabsContent>
                  <TabsContent value="misc" className="pt-4 space-y-2"><div className="flex items-end gap-2"><div className="flex-1 space-y-1"><Label className="text-xs">Category</Label><Select onValueChange={setMiscCategory} value={miscCategory}><SelectTrigger><SelectValue placeholder="Select category"/></SelectTrigger><SelectContent>{miscSubcategories.map(s => <SelectItem key={s.name} value={s.name}>{s.name}</SelectItem>)}</SelectContent></Select></div><div className="space-y-1"><Label className="text-xs">Total Cost</Label><Input type="number" value={miscCost} onChange={e => setMiscCost(Number(e.target.value))} className="w-32"/></div></div><div className="space-y-1"><Label className="text-xs">Description</Label><Input value={miscDescription} onChange={e => setMiscDescription(e.target.value)}/></div><div className="flex justify-end"><Button type="button" onClick={handleAddMiscCostItem}><Plus className="h-4 w-4 mr-2"/>Add Cost</Button></div></TabsContent>
                </Tabs>
              </Card>
            </div>
          </ScrollArea>
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
            <Button type="submit">Save Changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
