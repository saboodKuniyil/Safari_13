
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
import { Plus, Trash2, Upload } from 'lucide-react';
import { updateProduct } from '@/app/products/actions';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import type { ProductCategory, Subcategory, Unit, UnitOfMeasure } from '@/lib/db';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { getProductCategories, getUnits as fetchUnits, getProducts as fetchProducts } from '@/lib/db';
import { Skeleton } from '../ui/skeleton';
import type { Product } from './products-list';
import { Card } from '../ui/card';
import { useModules } from '@/context/modules-context';
import Image from 'next/image';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { getAdhocItems } from '@/lib/db';
import type { AdhocItem } from '@/lib/db';

const initialState = { message: '', errors: [] };

const formatFileSize = (bytes: number | null) => {
    if (bytes === null || bytes === undefined) return '';
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

type BillOfMaterialItem = {
    id: string;
    productId: string;
    name: string;
    quantity: number;
    unit: string;
    cost: number;
    type: 'product' | 'consumable' | 'expense' | 'labor';
};


interface EditProductDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  productToEdit: Product;
}

export function EditProductDialog({ isOpen, setIsOpen, productToEdit }: EditProductDialogProps) {
  const [state, dispatch] = useActionState(updateProduct, initialState);
  const [selectedTypeName, setSelectedTypeName] = React.useState<ProductCategory['productType'] | ''>(productToEdit.type);
  const [selectedCategoryName, setSelectedCategoryName] = React.useState(productToEdit.category);
  
  const [categories, setCategories] = React.useState<ProductCategory[]>([]);
  const [allProducts, setAllProducts] = React.useState<Product[]>([]);
  const [allUoms, setAllUoms] = React.useState<UnitOfMeasure[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const { currency } = useModules();

  // Image state
  const [imagePreview, setImagePreview] = React.useState<string | null>(productToEdit.imageUrl || null);
  const [imageData, setImageData] = React.useState<string | null>(productToEdit.imageUrl || null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // BOM/BOS states
  const [bom, setBom] = React.useState<BillOfMaterialItem[]>([]);
  
  const [purchasePrice, setPurchasePrice] = React.useState(productToEdit.purchasePrice);
  const [salesPrice, setSalesPrice] = React.useState(productToEdit.salesPrice);
  const [selectedUnit, setSelectedUnit] = React.useState(productToEdit.unit);

  // State for adding items
  const [selectedRawMaterial, setSelectedRawMaterial] = React.useState('');
  const [rawMaterialQty, setRawMaterialQty] = React.useState(1);
  const [rawMaterialRate, setRawMaterialRate] = React.useState(0);
  const [selectedConsumable, setSelectedConsumable] = React.useState('');
  const [consumableCost, setConsumableCost] = React.useState<number | ''>('');
  const [selectedService, setSelectedService] = React.useState('');
  const [serviceHours, setServiceHours] = React.useState(1);
  const [serviceRate, setServiceRate] = React.useState(0);
  const [expenseName, setExpenseName] = React.useState('');
  const [expenseCost, setExpenseCost] = React.useState<number | ''>('');


  const rawMaterials = React.useMemo(() => allProducts.filter(p => p.type === 'Raw Material'), [allProducts]);
  const services = React.useMemo(() => allProducts.filter(p => p.type === 'Service'), [allProducts]);
  const consumableCategories = React.useMemo(() => {
    return categories.filter(c => c.productType === 'Consumables');
  }, [categories]);

  
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code, currencyDisplay: 'narrowSymbol' }).format(amount);
  }, [currency]);

  const fetchData = React.useCallback(async () => {
    setIsLoading(true);
    try {
        const [fetchedCategories, fetchedProducts, fetchedUoms] = await Promise.all([
            getProductCategories(),
            fetchProducts(),
            fetchUnits()
        ]);
        setCategories(fetchedCategories);
        setAllProducts(fetchedProducts);
        setAllUoms(fetchedUoms);
    } catch (error) {
        console.error("Failed to fetch product data", error);
        toast({ variant: "destructive", title: "Error", description: "Could not load data for products."})
    } finally {
        setIsLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    if (isOpen) {
        fetchData();
    }
  }, [isOpen, fetchData]);

  React.useEffect(() => {
    if (state.message) {
        if (state.errors && state.errors.length > 0) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: state.message,
            });
        } else if (state.message.includes('success')) {
            toast({
                title: 'Success',
                description: state.message,
                variant: 'success',
            });
            setIsOpen(false);
        }
    }
  }, [state, toast, setIsOpen]);

  React.useEffect(() => {
      if (isOpen) {
        const bomItems = (productToEdit.billOfMaterials || []).map(item => {
            const material = allProducts.find(p => p.id === item.productId);
            let name = item.name;
            let cost = item.cost || 0;
            let type: BillOfMaterialItem['type'] = 'product';

            if (material) {
                name = material.name;
                cost = material.purchasePrice * item.quantity;
                type = 'product';
            } else if (item.productId?.startsWith('consumable-')) {
                name = item.name || `Consumables: ${item.productId.replace('consumable-', '')}`;
                cost = item.cost || 0;
                type = 'consumable';
            } else if (item.productId?.startsWith('expense-')) {
                name = item.name || `Expense: ${item.productId.replace('expense-', '')}`;
                cost = item.cost || 0;
                type = 'expense';
            }

            return { ...item, name, cost, type } as BillOfMaterialItem;
        });

        const bosItems = (productToEdit.billOfServices || []).map(item => {
            const service = allProducts.find(p => p.id === item.productId);
            const cost = service ? service.purchasePrice * item.quantity : 0;
            return { ...item, name: service?.name || item.name, cost, type: 'labor' } as BillOfMaterialItem;
        });
        
        setBom([...bomItems, ...bosItems]);
        setPurchasePrice(productToEdit.purchasePrice);
        setSalesPrice(productToEdit.salesPrice);
        setSelectedUnit(productToEdit.unit);
        setImagePreview(productToEdit.imageUrl || null);
        setImageData(productToEdit.imageUrl || null);
        setSelectedTypeName(productToEdit.type);
        setSelectedCategoryName(productToEdit.category || '');
      }
  }, [productToEdit, isOpen, allProducts]);


  React.useEffect(() => {
    if (selectedTypeName === 'Finished Good') {
        const totalCost = bom.reduce((acc, item) => acc + item.cost, 0);
        setPurchasePrice(parseFloat(totalCost.toFixed(2)));
    }
  }, [bom, selectedTypeName]);
  
  const handleAddBomItem = (type: BillOfMaterialItem['type']) => {
    let newItem: BillOfMaterialItem | null = null;
    let existingItemIndex = -1;

    if (type === 'product') {
      const product = rawMaterials.find(p => p.id === selectedRawMaterial);
      if (!product) return;

      existingItemIndex = bom.findIndex(item => item.productId === product.id);
      
      if (existingItemIndex > -1) {
          const newBom = [...bom];
          newBom[existingItemIndex].quantity += rawMaterialQty;
          newBom[existingItemIndex].cost = newBom[existingItemIndex].quantity * rawMaterialRate;
          setBom(newBom);
      } else {
          newItem = {
              id: `bom-${product.id}-${Date.now()}`,
              productId: product.id,
              name: product.name,
              quantity: rawMaterialQty,
              unit: product.unit,
              cost: rawMaterialRate * rawMaterialQty,
              type: 'product',
          };
          setBom(prev => [...prev, newItem!]);
      }
      setSelectedRawMaterial('');
      setRawMaterialQty(1);
      setRawMaterialRate(0);

    } else if (type === 'consumable') {
      if (!selectedConsumable || !consumableCost) return;
      const productId = `consumable-${selectedConsumable}`;
      existingItemIndex = bom.findIndex(item => item.productId === productId);

      if (existingItemIndex > -1) {
          const newBom = [...bom];
          newBom[existingItemIndex].cost += Number(consumableCost);
          setBom(newBom);
      } else {
          newItem = {
              id: `bom-cons-${Date.now()}`,
              productId: productId,
              name: `Consumables: ${selectedConsumable}`,
              quantity: 1,
              unit: 'lump sum',
              cost: Number(consumableCost),
              type: 'consumable'
          };
          setBom(prev => [...prev, newItem!]);
      }
      setSelectedConsumable('');
      setConsumableCost('');

    } else if (type === 'labor') {
      const service = services.find(s => s.id === selectedService);
      if (!service) return;

      existingItemIndex = bom.findIndex(item => item.productId === service.id);

      if (existingItemIndex > -1) {
          const newBom = [...bom];
          newBom[existingItemIndex].quantity += serviceHours;
          newBom[existingItemIndex].cost = newBom[existingItemIndex].quantity * serviceRate;
          setBom(newBom);
      } else {
          newItem = {
              id: `bom-serv-${Date.now()}`,
              productId: service.id,
              name: service.name,
              quantity: serviceHours,
              unit: 'hr',
              cost: serviceRate * serviceHours,
              type: 'labor'
          };
          setBom(prev => [...prev, newItem!]);
      }
      setSelectedService('');
      setServiceHours(1);
      setServiceRate(0);

    } else if (type === 'expense') {
      if (!expenseName || !expenseCost) return;
      const productId = `expense-${expenseName.toLowerCase().replace(/\s/g, '-')}`;
      existingItemIndex = bom.findIndex(item => item.productId === productId);

      if (existingItemIndex > -1) {
          const newBom = [...bom];
          newBom[existingItemIndex].cost += Number(expenseCost);
          setBom(newBom);
      } else {
          newItem = {
              id: `bom-exp-${Date.now()}`,
              productId: productId,
              name: `Expense: ${expenseName}`,
              quantity: 1,
              unit: 'unit',
              cost: Number(expenseCost),
              type: 'expense'
          };
          setBom(prev => [...prev, newItem!]);
      }
      setExpenseName('');
      setExpenseCost('');
    }
  };

  React.useEffect(() => {
    const product = rawMaterials.find(p => p.id === selectedRawMaterial);
    if(product) {
      setRawMaterialRate(product.purchasePrice);
    }
  }, [selectedRawMaterial, rawMaterials]);

  React.useEffect(() => {
    const service = services.find(s => s.id === selectedService);
    if(service) {
      setServiceRate(service.salesPrice);
    }
  }, [selectedService, services]);
  
  const handleRemoveBomItem = (itemId: string) => {
    setBom(prev => prev.filter(item => item.id !== itemId));
  };


  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = document.createElement('img');
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let { width, height } = img;

          const MAX_IMAGE_WIDTH = 800;
          const MAX_IMAGE_HEIGHT = 800;
          const IMAGE_QUALITY = 0.7;

          if (width > height) {
            if (width > MAX_IMAGE_WIDTH) {
              height = Math.round(height * (MAX_IMAGE_WIDTH / width));
              width = MAX_IMAGE_WIDTH;
            }
          } else {
            if (height > MAX_IMAGE_HEIGHT) {
              width = Math.round(width * (MAX_IMAGE_HEIGHT / height));
              height = MAX_IMAGE_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          const compressedDataUrl = canvas.toDataURL(file.type, IMAGE_QUALITY);
          
          setImagePreview(compressedDataUrl);
          setImageData(compressedDataUrl);
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };
  
  const availableCategories = categories.filter(c => c.productType === productToEdit.type);
  const subcategories = availableCategories.find(c => c.name === selectedCategoryName)?.subcategories || [];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
          <DialogTitle>Edit Product</DialogTitle>
          <DialogDescription>
              Update the details for "{productToEdit.name}".
          </DialogDescription>
          </DialogHeader>
          <form ref={formRef} action={(formData) => {
              formData.set('billOfMaterials', JSON.stringify(bom.filter(i => i.type === 'product' || i.type === 'consumable')));
              formData.set('billOfServices', JSON.stringify(bom.filter(i => i.type === 'labor' || i.type === 'expense')));
              formData.set('purchasePrice', String(purchasePrice));
              formData.set('salesPrice', String(salesPrice));
              formData.set('imageUrl', imageData || '');
              dispatch(formData);
            }}>
            <ScrollArea className="h-[70vh] pr-4">
              {isLoading ? (
                  <div className="space-y-4 py-4">
                      <Skeleton className="h-40 w-full" />
                  </div>
              ) : (
                <div className="grid gap-4 py-4">
                    <input type="hidden" name="id" value={productToEdit.id} />
                    <input type="hidden" name="type" value={productToEdit.type} />
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="category">Category</Label>
                            <Select name="category" defaultValue={productToEdit.category} onValueChange={setSelectedCategoryName}>
                                <SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger>
                                <SelectContent>
                                    {availableCategories.map((category) => (
                                        <SelectItem key={category.name} value={category.name}>{category.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="subcategory">Subcategory</Label>
                            <Select name="subcategory" defaultValue={productToEdit.subcategory} disabled={!selectedCategoryName}>
                                <SelectTrigger><SelectValue placeholder="Select a subcategory" /></SelectTrigger>
                                <SelectContent>
                                    {subcategories.map((subcategory) => (
                                        <SelectItem key={subcategory.name} value={subcategory.name}>{subcategory.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="id-display">Product ID</Label>
                        <Input id="id-display" value={productToEdit.id} readOnly className="font-mono bg-muted" />
                    </div>
                    <div className="grid grid-cols-[120px_1fr] gap-4 items-start">
                      <div className="space-y-2">
                        <Label>Image</Label>
                        <div 
                          className="aspect-square w-full border-2 border-dashed rounded-lg flex items-center justify-center cursor-pointer relative overflow-hidden bg-muted"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {imagePreview ? (
                            <Image src={imagePreview} alt="Product preview" fill className="object-cover" data-ai-hint="product image" />
                          ) : (
                            <div className="text-center text-muted-foreground p-4">
                              <Upload className="mx-auto h-8 w-8" />
                              <p className="text-xs mt-2">Click to upload</p>
                            </div>
                          )}
                        </div>
                         <Input 
                            ref={fileInputRef}
                            type="file" 
                            className="hidden" 
                            accept="image/*"
                            onChange={handleImageChange}
                          />
                      </div>
                      <div className="space-y-2">
                        <div className="space-y-2">
                            <Label htmlFor="name">Product Name</Label>
                            <Input id="name" name="name" defaultValue={productToEdit.name}/>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="description">Description</Label>
                            <Textarea id="description" name="description" rows={4} defaultValue={productToEdit.description} />
                        </div>
                      </div>
                    </div>

                    {selectedTypeName === 'Finished Good' && (
                        <Card className="p-4 space-y-4">
                            <Tabs defaultValue="raw-materials">
                                <TabsList className="grid w-full grid-cols-4">
                                    <TabsTrigger value="raw-materials">Raw Materials</TabsTrigger>
                                    <TabsTrigger value="consumables">Consumables</TabsTrigger>
                                    <TabsTrigger value="services">Services</TabsTrigger>
                                    <TabsTrigger value="other-expenses">Other Expenses</TabsTrigger>
                                </TabsList>
                                <TabsContent value="raw-materials" className="pt-4">
                                     <div className="grid grid-cols-[1fr_auto_auto_auto_auto_auto] items-end gap-2">
                                        <div className="space-y-1"><Label className="text-xs">Product</Label><Select onValueChange={setSelectedRawMaterial} value={selectedRawMaterial}><SelectTrigger><SelectValue placeholder="Select a material" /></SelectTrigger><SelectContent>{rawMaterials.map(p => <SelectItem key={p.id} value={p.id}>{p.name} ({p.id})</SelectItem>)}</SelectContent></Select></div>
                                        <div className="space-y-1"><Label className="text-xs">Unit</Label><Input readOnly value={allProducts.find(p => p.id === selectedRawMaterial)?.unit || 'N/A'} className="w-20 bg-muted" /></div>
                                        <div className="space-y-1"><Label className="text-xs">Qty</Label><Input type="number" value={rawMaterialQty} onChange={e => setRawMaterialQty(Number(e.target.value))} className="w-20" min="1" /></div>
                                        <div className="space-y-1"><Label className="text-xs">Rate</Label><Input readOnly value={formatCurrency(rawMaterialRate)} className="w-24 bg-muted text-right" /></div>
                                        <div className="space-y-1"><Label className="text-xs">Amount</Label><Input value={formatCurrency(rawMaterialQty * rawMaterialRate)} readOnly className="font-semibold bg-muted text-right w-32" /></div>
                                        <Button type="button" onClick={() => handleAddBomItem('product')} size="icon"><Plus className="h-4 w-4" /></Button>
                                    </div>
                                </TabsContent>
                                <TabsContent value="consumables" className="pt-4 space-y-2">
                                    <div className="flex items-end gap-2">
                                      <div className="flex-1 space-y-1"><Label>Category</Label><Select onValueChange={setSelectedConsumable} value={selectedConsumable}><SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger><SelectContent>{consumableCategories.map(c => <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>)}</SelectContent></Select></div>
                                      <div className="space-y-1"><Label>Cost</Label><Input type="number" value={consumableCost} onChange={e => setConsumableCost(Number(e.target.value))} placeholder="Amount" /></div>
                                      <Button type="button" onClick={() => handleAddBomItem('consumable')} size="icon"><Plus className="h-4 w-4" /></Button>
                                    </div>
                                </TabsContent>
                                <TabsContent value="services" className="pt-4">
                                     <div className="grid grid-cols-[1fr_auto_auto_auto_auto_auto] items-end gap-2">
                                        <div className="space-y-1"><Label className="text-xs">Service / Labor</Label><Select onValueChange={setSelectedService} value={selectedService}><SelectTrigger><SelectValue placeholder="Select a service" /></SelectTrigger><SelectContent>{services.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></div>
                                         <div className="space-y-1"><Label className="text-xs">Unit</Label><Input readOnly value="hr" className="w-20 bg-muted" /></div>
                                        <div className="space-y-1"><Label className="text-xs">Hours</Label><Input type="number" value={serviceHours} onChange={e => setServiceHours(Number(e.target.value))} className="w-20" min="1" /></div>
                                        <div className="space-y-1"><Label className="text-xs">Rate</Label><Input readOnly value={formatCurrency(serviceRate)} className="w-24 bg-muted text-right" /></div>
                                        <div className="space-y-1"><Label className="text-xs">Amount</Label><Input value={formatCurrency(serviceHours * serviceRate)} readOnly className="font-semibold bg-muted text-right w-32" /></div>
                                        <Button type="button" onClick={() => handleAddBomItem('labor')} size="icon"><Plus className="h-4 w-4" /></Button>
                                    </div>
                                </TabsContent>
                                <TabsContent value="other-expenses" className="pt-4 space-y-2">
                                    <div className="flex items-end gap-2"><div className="flex-1 space-y-1"><Label>Expense Name</Label><Input value={expenseName} onChange={e => setExpenseName(e.target.value)} placeholder="e.g. Permit Fees"/></div><div className="space-y-1"><Label>Cost</Label><Input type="number" value={expenseCost} onChange={e => setExpenseCost(Number(e.target.value))} placeholder="Amount" /></div><Button type="button" onClick={() => handleAddBomItem('expense')} size="icon"><Plus className="h-4 w-4" /></Button></div>
                                </TabsContent>
                            </Tabs>
                            {bom.length > 0 && (
                                <div className="mt-4 space-y-2">
                                    <Label>Cost Breakdown</Label>
                                    <div className="rounded-md border text-sm">{bom.map((item, index) => (<div key={`${item.id}-${index}`} className="flex justify-between items-center p-2 border-b"><span>{item.name}</span><div className="flex items-center gap-4"><span>{item.quantity} {item.unit} x {formatCurrency(item.cost / (item.quantity || 1))}</span><span className="font-medium">{formatCurrency(item.cost)}</span><Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveBomItem(item.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button></div></div>))}</div>
                                </div>
                            )}
                        </Card>
                    )}
                    
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Purchase Price</Label>
                            <Input type="number" step="0.01" value={purchasePrice} onChange={(e) => setPurchasePrice(parseFloat(e.target.value) || 0)} readOnly={selectedTypeName === 'Finished Good'} className={selectedTypeName === 'Finished Good' ? 'font-semibold bg-muted' : ''} />
                        </div>
                        <div className="space-y-2">
                            <Label>Sales Price</Label>
                            <Input type="number" step="0.01" value={salesPrice} onChange={(e) => setSalesPrice(parseFloat(e.target.value) || 0)} />
                        </div>
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="stock">Stock</Label>
                            <Input id="stock" name="stock" type="number" step="1" defaultValue={productToEdit.stock} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="unit">Unit</Label>
                            <Select name="unit" defaultValue={productToEdit.unit}>
                                <SelectTrigger><SelectValue placeholder="Select a unit" /></SelectTrigger>
                                <SelectContent>
                                    {allUoms.map((uom) => (
                                      <SelectItem key={uom.id} value={uom.baseUnit}>
                                        {uom.name} ({uom.baseUnit})
                                      </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="reorderLevel">Reorder Level</Label>
                        <Input id="reorderLevel" name="reorderLevel" type="number" step="1" defaultValue={productToEdit.reorderLevel} />
                    </div>
                </div>
              )}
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

