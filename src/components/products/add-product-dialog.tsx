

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
import { PlusCircle, Plus, X, Trash2, Upload } from 'lucide-react';
import { createProduct, getNextProductId } from '@/app/products/actions';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import type { ProductCategory, Subcategory } from '../settings/product-preferences';
import type { Unit } from './products-list';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { getProductCategories, getUnits, getProducts as fetchProducts } from '@/lib/db';
import { Skeleton } from '../ui/skeleton';
import type { Product } from './products-list';
import { Card } from '../ui/card';
import { useModules } from '@/context/modules-context';
import Image from 'next/image';
import { CategoryDialog } from '../settings/product-preferences';
import { UnitFormDialog } from '../settings/units-management';

const initialState = { message: '', errors: {} };

const productTypes: { name: ProductCategory['productType']; abbreviation: string }[] = [
    { name: 'Raw Material', abbreviation: 'RM' },
    { name: 'Finished Good', abbreviation: 'FG' },
    { name: 'Miscellaneous Product', abbreviation: 'MISC' },
    { name: 'Service', abbreviation: 'SVC' },
];

const formatFileSize = (bytes: number | null) => {
    if (bytes === null || bytes === undefined) return '';
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

type BillOfMaterialItem = {
    productId: string;
    quantity: number;
};

type BillOfServiceItem = {
    productId: string;
    quantity: number;
};

interface EquivalentPrice {
    unit: string;
    purchasePrice: number;
    salesPrice: number;
}

interface AddProductDialogProps {
  onProductCreated?: () => void;
}

export function AddProductDialog({ onProductCreated }: AddProductDialogProps) {
  const [state, dispatch] = useActionState(createProduct, initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const [nextId, setNextId] = React.useState('');
  const [selectedTypeName, setSelectedTypeName] = React.useState<ProductCategory['productType'] | ''>('');
  const [selectedCategoryName, setSelectedCategoryName] = React.useState('');
  const [availableCategories, setAvailableCategories] = React.useState<ProductCategory[]>([]);
  const [subcategories, setSubcategories] = React.useState<Subcategory[]>([]);
  
  const [categories, setCategories] = React.useState<ProductCategory[]>([]);
  const [units, setUnits] = React.useState<Unit[]>([]);
  const [allProducts, setAllProducts] = React.useState<Product[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const { currency } = useModules();

  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = React.useState(false);
  const [isUnitDialogOpen, setIsUnitDialogOpen] = React.useState(false);

  // Image state
  const [imagePreview, setImagePreview] = React.useState<string | null>(null);
  const [imageData, setImageData] = React.useState<string | null>(null);
  const [imageSize, setImageSize] = React.useState<number | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // BOM state
  const [bom, setBom] = React.useState<BillOfMaterialItem[]>([]);
  const [selectedBomProduct, setSelectedBomProduct] = React.useState('');
  const [selectedBomQuantity, setSelectedBomQuantity] = React.useState(1);
  
  // BOS state
  const [bos, setBos] = React.useState<BillOfServiceItem[]>([]);
  const [selectedBosProduct, setSelectedBosProduct] = React.useState('');
  const [selectedBosQuantity, setSelectedBosQuantity] = React.useState(1);

  const [purchasePrice, setPurchasePrice] = React.useState(0);
  const [salesPrice, setSalesPrice] = React.useState(0);
  const [selectedUnit, setSelectedUnit] = React.useState('');
  const [equivalentPrices, setEquivalentPrices] = React.useState<EquivalentPrice[]>([]);


  const rawMaterials = React.useMemo(() => allProducts.filter(p => p.type === 'Raw Material'), [allProducts]);
  const services = React.useMemo(() => allProducts.filter(p => p.type === 'Service'), [allProducts]);
  const childUnits = React.useMemo(() => {
    if (!units) return [];
    const parentUnits = new Set(units.map(u => u.parentUnit).filter(Boolean));
    return units.filter(u => !u.isBaseUnit && !parentUnits.has(u.name));
  }, [units]);
  
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
        }).format(amount);
    }
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency.code,
        currencyDisplay: 'narrowSymbol'
    }).format(amount);
  }, [currency]);

  const fetchData = React.useCallback(async () => {
    setIsLoading(true);
    try {
        const [fetchedCategories, fetchedUnits, fetchedProducts] = await Promise.all([
            getProductCategories(),
            getUnits(),
            fetchProducts()
        ]);
        setCategories(fetchedCategories);
        setUnits(fetchedUnits);
        setAllProducts(fetchedProducts);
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

  const resetFormState = React.useCallback(() => {
    formRef.current?.reset();
    setSelectedTypeName('');
    setSelectedCategoryName('');
    setAvailableCategories([]);
    setSubcategories([]);
    setNextId('');
    setBom([]);
    setBos([]);
    setPurchasePrice(0);
    setSalesPrice(0);
    setImagePreview(null);
    setImageData(null);
    setImageSize(null);
    setSelectedUnit('');
    setEquivalentPrices([]);
  }, []);

  React.useEffect(() => {
    if (state.message && (state.errors || state.message.includes('Success'))) {
        if (state.errors && Object.keys(state.errors).length > 0) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: state.message,
            });
        } else if (state.message) {
            toast({
                title: 'Success',
                description: state.message,
                variant: 'success',
            });
            setIsOpen(false);
            onProductCreated?.();
        }
    }
  }, [state, toast, onProductCreated]);


   React.useEffect(() => {
    if (!isOpen) {
      resetFormState();
    }
  }, [isOpen, resetFormState]);


  React.useEffect(() => {
    if (selectedTypeName) {
      const filteredCategories = categories.filter(c => c.productType === selectedTypeName);
      setAvailableCategories(filteredCategories);
    } else {
      setAvailableCategories([]);
    }
    setSelectedCategoryName('');
    setSubcategories([]);
    setNextId('');
  }, [selectedTypeName, categories]);
  
  React.useEffect(() => {
    const category = availableCategories.find(c => c.name === selectedCategoryName);
    setSubcategories(category ? category.subcategories : []);
    setNextId(''); // Reset ID when category changes
  }, [selectedCategoryName, availableCategories]);

  React.useEffect(() => {
      if(selectedTypeName && selectedCategoryName) {
        const type = productTypes.find(t => t.name === selectedTypeName);
        const category = availableCategories.find(c => c.name === selectedCategoryName);
        if (type && category) {
            getNextProductId(type.abbreviation, category.abbreviation).then(setNextId);
        }
      } else {
        setNextId('');
      }
  }, [selectedTypeName, selectedCategoryName, availableCategories]);

  React.useEffect(() => {
    if (selectedTypeName === 'Finished Good') {
        const bomCost = bom.reduce((acc, item) => {
            const product = rawMaterials.find(p => p.id === item.productId);
            return acc + (product ? product.purchasePrice * item.quantity : 0);
        }, 0);
        const bosCost = bos.reduce((acc, item) => {
            const service = services.find(s => s.id === item.productId);
            return acc + (service ? service.purchasePrice * item.quantity : 0);
        }, 0);
        const totalCost = parseFloat((bomCost + bosCost).toFixed(2));
        setPurchasePrice(totalCost);
    }
  }, [bom, bos, rawMaterials, services, selectedTypeName]);

  React.useEffect(() => {
    if (childUnits.length > 0 && !selectedUnit) {
      if(childUnits[childUnits.length - 1]){
        setSelectedUnit(childUnits[childUnits.length - 1].name);
      }
    }
  }, [units, childUnits, selectedUnit]);

  const getFamilyUnits = React.useCallback((unitName: string, allUnits: Unit[]): Unit[] => {
      let currentUnit = allUnits.find(u => u.name === unitName);
      if (!currentUnit) return [];

      // Find the root/base unit of the family
      while (currentUnit && !currentUnit.isBaseUnit && currentUnit.parentUnit) {
          currentUnit = allUnits.find(u => u.name === currentUnit!.parentUnit);
      }
      
      if (!currentUnit) return []; // Should not happen if data is consistent

      const family: Unit[] = [];
      const toProcess: Unit[] = [currentUnit]; // Start with the root
      const visited = new Set<string>();

      while (toProcess.length > 0) {
          const unit = toProcess.pop()!;
          if (visited.has(unit.name)) continue;

          visited.add(unit.name);
          family.push(unit);
          
          const children = allUnits.filter(u => u.parentUnit === unit.name);
          toProcess.push(...children);
      }
      
      return family;
  }, []);
  
  const getPriceInBase = React.useCallback((price: number, unitName: string, allUnits: Unit[]) => {
      const unit = allUnits.find(u => u.name === unitName);
      if(!unit) return price;
      if(unit.isBaseUnit) return price;
      
      let basePrice = price;
      let currentUnit = unit;
      while(currentUnit && !currentUnit.isBaseUnit && currentUnit.parentUnit){
          basePrice /= (currentUnit.conversionFactor || 1);
          currentUnit = allUnits.find(u => u.name === currentUnit!.parentUnit);
      }
      return basePrice;
  }, []);

  React.useEffect(() => {
    const calculatePrices = () => {
        if (!selectedUnit || purchasePrice === 0 || !units || units.length === 0) {
            setEquivalentPrices([]);
            return;
        }

        const pricePerSelectedUnit = getPriceInBase(purchasePrice, selectedUnit, units);
        const salesPricePerSelectedUnit = getPriceInBase(salesPrice, selectedUnit, units);

        const family = getFamilyUnits(selectedUnit, units);
        const prices: EquivalentPrice[] = [];
        
        for (const familyUnit of family) {
            if (familyUnit.name === selectedUnit) continue;
            
            let purchase = pricePerSelectedUnit;
            let sales = salesPricePerSelectedUnit;

            let currentUnit = familyUnit;
            while(currentUnit && !currentUnit.isBaseUnit && currentUnit.parentUnit){
                purchase *= (currentUnit.conversionFactor || 1);
                sales *= (currentUnit.conversionFactor || 1);
                currentUnit = units.find(u => u.name === currentUnit!.parentUnit)!;
            }
            
            prices.push({
                unit: familyUnit.name,
                purchasePrice: purchase,
                salesPrice: sales,
            });
        }
        setEquivalentPrices(prices);
    };

    calculatePrices();
  }, [selectedUnit, purchasePrice, salesPrice, units, getFamilyUnits, getPriceInBase]);


  const handleAddBomItem = () => {
    if (selectedBomProduct && selectedBomQuantity > 0 && !bom.find(item => item.productId === selectedBomProduct)) {
      setBom([...bom, { productId: selectedBomProduct, quantity: selectedBomQuantity }]);
      setSelectedBomProduct('');
      setSelectedBomQuantity(1);
    }
  };

  const handleRemoveBomItem = (productId: string) => {
    setBom(bom.filter(item => item.productId !== productId));
  };
  
  const handleAddBosItem = () => {
    if (selectedBosProduct && selectedBosQuantity > 0 && !bos.find(item => item.productId === selectedBosProduct)) {
      setBos([...bos, { productId: selectedBosProduct, quantity: selectedBosQuantity }]);
      setSelectedBosProduct('');
      setSelectedBosQuantity(1);
    }
  };

  const handleRemoveBosItem = (productId: string) => {
    setBos(bos.filter(item => item.productId !== productId));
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

          fetch(compressedDataUrl)
            .then(res => res.blob())
            .then(blob => {
              setImageSize(blob.size);
            });
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const formData = new FormData(formRef.current!);
      dispatch(formData);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon">
              <PlusCircle className="h-5 w-5" />
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
            <DialogTitle>Add New Product</DialogTitle>
            <DialogDescription>
                Fill in the details below to create a new product.
            </DialogDescription>
            </DialogHeader>
            <form ref={formRef} action={(formData) => {
              formData.set('billOfMaterials', JSON.stringify(bom));
              formData.set('billOfServices', JSON.stringify(bos));
              formData.set('purchasePrice', String(purchasePrice));
              formData.set('salesPrice', String(salesPrice));
              formData.set('imageUrl', imageData || '');
              dispatch(formData);
            }}>
              <ScrollArea className="h-[70vh] pr-4">
                {isLoading ? (
                    <div className="space-y-4 py-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-8 w-1/2" />
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-20 w-full" />
                        <div className="grid grid-cols-2 gap-4">
                          <Skeleton className="h-10 w-full" />
                          <Skeleton className="h-10 w-full" />
                        </div>
                    </div>
                ) : (
                  <div className="grid gap-4 py-4">
                      <input type="hidden" name="id" value={nextId} />
                      <div className="space-y-2">
                          <Label>Type</Label>
                          <RadioGroup name="type" onValueChange={(value) => setSelectedTypeName(value as ProductCategory['productType'])} className="flex gap-2 flex-wrap">
                          {productTypes.map((type) => (
                              <Label key={type.name} htmlFor={`type-${type.abbreviation}`} className={cn("flex items-center space-x-2 rounded-md border p-2 cursor-pointer", selectedTypeName === type.name && "border-primary")}>
                              <RadioGroupItem value={type.name} id={`type-${type.abbreviation}`} className="sr-only"/>
                              <span>{type.name}</span>
                              </Label>
                          ))}
                          </RadioGroup>
                          {state.errors?.type && (
                          <p className="text-red-500 text-xs">{state.errors.type[0]}</p>
                          )}
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                              <Label htmlFor="category">Category</Label>
                              <Select name="category" onValueChange={setSelectedCategoryName} value={selectedCategoryName} disabled={!selectedTypeName}>
                              <SelectTrigger>
                                  <SelectValue placeholder={selectedTypeName ? "Select a category" : "Select a type first"} />
                              </SelectTrigger>
                              <SelectContent>
                                  {availableCategories.map((category) => (
                                  <SelectItem key={category.name} value={category.name}>
                                      {category.name}
                                  </SelectItem>
                                  ))}
                                   <Button variant="ghost" className="w-full justify-start mt-1" type="button" onClick={() => setIsCategoryDialogOpen(true)} disabled={!selectedTypeName}>
                                      <PlusCircle className="mr-2 h-4 w-4" /> Create new category...
                                  </Button>
                              </SelectContent>
                              </Select>
                              {state.errors?.category && (
                              <p className="text-red-500 text-xs">{state.errors.category[0]}</p>
                              )}
                          </div>
                          
                          <div className="space-y-2">
                              <Label htmlFor="subcategory">Subcategory</Label>
                              <Select name="subcategory" disabled={!selectedCategoryName}>
                                  <SelectTrigger>
                                      <SelectValue placeholder={selectedCategoryName ? "Select a subcategory" : "Select a category first"} />
                                  </SelectTrigger>
                                  <SelectContent>
                                      {subcategories.map((subcategory) => (
                                          <SelectItem key={subcategory.name} value={subcategory.name}>
                                              {subcategory.name}
                                          </SelectItem>
                                      ))}
                                  </SelectContent>
                              </Select>
                              {state.errors?.subcategory && (
                                  <p className="text-red-500 text-xs">{state.errors.subcategory[0]}</p>
                              )}
                          </div>
                      </div>

                      <div className="space-y-2">
                          <Label htmlFor="id-display">Product ID</Label>
                          <Input id="id-display" value={nextId} readOnly className="font-mono bg-muted" />
                      </div>
                      <div className="grid grid-cols-[120px_1fr] gap-4 items-start">
                        <div className="space-y-2">
                          <Label>Image</Label>
                          <div 
                            className="aspect-square w-full border border-dashed rounded-lg flex items-center justify-center cursor-pointer relative overflow-hidden bg-muted"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            {imagePreview ? (
                              <Image src={imagePreview} alt="Product preview" fill className="object-cover" data-ai-hint="product image" />
                            ) : (
                              <div className="text-center text-muted-foreground">
                                <Upload className="mx-auto h-8 w-8" />
                                <p className="text-xs mt-1">Click to upload</p>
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
                            {imageSize !== null && (
                                <div className="text-xs text-muted-foreground text-center">
                                    Size: {formatFileSize(imageSize)}
                                </div>
                            )}
                            {state.errors?.imageUrl && (
                              <p className="text-red-500 text-xs">{state.errors.imageUrl[0]}</p>
                            )}
                        </div>
                        <div className="space-y-2">
                          <div className="space-y-2">
                              <Label htmlFor="name">Product Name</Label>
                              <Input id="name" name="name" />
                              {state.errors?.name && (
                              <p className="text-red-500 text-xs">{state.errors.name[0]}</p>
                              )}
                          </div>
                          <div className="space-y-2">
                              <Label htmlFor="description">Description</Label>
                              <Textarea id="description" name="description" rows={4} />
                          </div>
                        </div>
                      </div>

                      {selectedTypeName === 'Finished Good' && (
                          <>
                              <Card className="p-4 space-y-4">
                                  <Label>Bill of Materials</Label>
                                  <div className="flex gap-2">
                                      <Select onValueChange={setSelectedBomProduct} value={selectedBomProduct}>
                                          <SelectTrigger>
                                              <SelectValue placeholder="Select a raw material" />
                                          </SelectTrigger>
                                          <SelectContent>
                                              {rawMaterials.map(product => (
                                                  <SelectItem key={product.id} value={product.id}>{product.name}</SelectItem>
                                              ))}
                                          </SelectContent>
                                      </Select>
                                      <Input type="number" value={selectedBomQuantity} onChange={e => setSelectedBomQuantity(Number(e.target.value))} className="w-24" min="1" />
                                      <Button type="button" size="icon" onClick={handleAddBomItem}><Plus className="h-4 w-4" /></Button>
                                  </div>
                                  <div className="space-y-2">
                                      {bom.length > 0 && (
                                          <div className="grid grid-cols-[1fr_80px_80px_80px_40px] items-center gap-x-4 px-2 text-xs text-muted-foreground font-medium">
                                              <span>Material</span>
                                              <span className="text-right">Qty</span>
                                              <span className="text-right">Rate</span>
                                              <span className="text-right">Total</span>
                                              <span></span>
                                          </div>
                                      )}
                                      {bom.map(item => {
                                          const product = rawMaterials.find(p => p.id === item.productId);
                                          if (!product) return null;
                                          const totalItemCost = product.purchasePrice * item.quantity;
                                          return (
                                              <div key={item.productId} className="grid grid-cols-[1fr_80px_80px_80px_40px] items-center gap-x-4 p-2 border rounded-md text-sm">
                                                  <span className="truncate" title={product.name}>{product.name}</span>
                                                  <span className="text-right">{item.quantity} {product?.unit}</span>
                                                  <span className="text-right">{formatCurrency(product.purchasePrice)}</span>
                                                  <span className="text-right font-semibold">{formatCurrency(totalItemCost)}</span>
                                                  <Button type="button" variant="ghost" size="icon" className="h-6 w-6 justify-self-end" onClick={() => handleRemoveBomItem(item.productId)}>
                                                      <Trash2 className="h-4 w-4 text-destructive" />
                                                  </Button>
                                              </div>
                                          )
                                      })}
                                  </div>
                                  {state.errors?.billOfMaterials && (
                                      <p className="text-red-500 text-xs">{state.errors.billOfMaterials[0]}</p>
                                  )}
                              </Card>
                              
                              <Card className="p-4 space-y-4">
                                  <Label>Bill of Services</Label>
                                  <div className="flex gap-2">
                                      <Select onValueChange={setSelectedBosProduct} value={selectedBosProduct}><SelectTrigger><SelectValue placeholder="Select a service" /></SelectTrigger><SelectContent>{services.map(service => (<SelectItem key={service.id} value={service.id}>{service.name}</SelectItem>))}</SelectContent></Select>
                                      <Input type="number" value={selectedBosQuantity} onChange={e => setSelectedBosQuantity(Number(e.target.value))} className="w-24" min="1" />
                                      <Button type="button" size="icon" onClick={handleAddBosItem}><Plus className="h-4 w-4" /></Button>
                                  </div>
                                  <div className="space-y-2">
                                      {bos.length > 0 && (
                                          <div className="grid grid-cols-[1fr_80px_80px_80px_40px] items-center gap-x-4 px-2 text-xs text-muted-foreground font-medium">
                                              <span>Service</span>
                                              <span className="text-right">Qty</span>
                                              <span className="text-right">Rate</span>
                                              <span className="text-right">Total</span>
                                              <span></span>
                                          </div>
                                      )}
                                      {bos.map(item => {
                                          const service = services.find(s => s.id === item.productId);
                                          if (!service) return null;
                                          const totalItemCost = service.purchasePrice * item.quantity;
                                          return (
                                              <div key={item.productId} className="grid grid-cols-[1fr_80px_80px_80px_40px] items-center gap-x-4 p-2 border rounded-md text-sm">
                                                  <span className="truncate" title={service.name}>{service.name}</span>
                                                  <span className="text-right">{item.quantity} {service?.unit}</span>
                                                  <span className="text-right">{formatCurrency(service.purchasePrice)}</span>
                                                  <span className="text-right font-semibold">{formatCurrency(totalItemCost)}</span>
                                                  <Button type="button" variant="ghost" size="icon" className="h-6 w-6 justify-self-end" onClick={() => handleRemoveBosItem(item.productId)}>
                                                      <Trash2 className="h-4 w-4 text-destructive" />
                                                  </Button>
                                              </div>
                                          )
                                      })}
                                  </div>
                                  {state.errors?.billOfServices && (
                                      <p className="text-red-500 text-xs">{state.errors.billOfServices[0]}</p>
                                  )}
                              </Card>
                          </>
                      )}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="unit">Unit</Label>
                            <div className="flex items-center gap-2">
                                <Select name="unit" value={selectedUnit} onValueChange={setSelectedUnit}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a unit" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {childUnits.map((unit) => (
                                            <SelectItem key={unit.name} value={unit.name}>
                                                {unit.name} ({unit.abbreviation})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                 <Button variant="outline" size="icon" type="button" onClick={() => setIsUnitDialogOpen(true)}>
                                    <PlusCircle className="h-4 w-4" />
                                </Button>
                            </div>
                            {state.errors?.unit && (
                                <p className="text-red-500 text-xs">{state.errors.unit[0]}</p>
                            )}
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="stock">Opening Stock</Label>
                          <Input id="stock" name="stock" type="number" step="1" />
                          {state.errors?.stock && (
                            <p className="text-red-500 text-xs">{state.errors.stock[0]}</p>
                          )}
                        </div>
                      </div>
                       <div className="space-y-2">
                          <Label htmlFor="reorderLevel">Reorder Level</Label>
                          <Input id="reorderLevel" name="reorderLevel" type="number" step="1" placeholder="e.g., 10" />
                          {state.errors?.reorderLevel && (
                            <p className="text-red-500 text-xs">{state.errors.reorderLevel[0]}</p>
                          )}
                        </div>
                      <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                              <Label htmlFor="purchasePriceDisplay">Purchase Price</Label>
                              <Input
                                  id="purchasePriceDisplay"
                                  type="number"
                                  step="0.01"
                                  value={purchasePrice}
                                  onChange={(e) => setPurchasePrice(parseFloat(e.target.value) || 0)}
                                  readOnly={selectedTypeName === 'Finished Good'}
                                  className={selectedTypeName === 'Finished Good' ? 'font-semibold bg-muted' : ''}
                              />
                              {state.errors?.purchasePrice && (
                                  <p className="text-red-500 text-xs">{state.errors.purchasePrice[0]}</p>
                              )}
                          </div>
                          <div className="space-y-2">
                              <Label htmlFor="salesPriceDisplay">Sales Price</Label>
                              <Input
                                  id="salesPriceDisplay"
                                  type="number"
                                  step="0.01"
                                  value={salesPrice}
                                  onChange={(e) => setSalesPrice(parseFloat(e.target.value) || 0)}
                              />
                               {state.errors?.salesPrice && (
                                  <p className="text-red-500 text-xs">{state.errors.salesPrice[0]}</p>
                              )}
                          </div>
                      </div>
                       {equivalentPrices.length > 0 && (
                        <div className="space-y-2 rounded-md border p-3 bg-green-500/10 text-green-900 dark:text-green-200">
                            <h4 className="font-semibold text-sm">Equivalent Prices</h4>
                            {equivalentPrices.map(ep => (
                                <div key={ep.unit} className="flex justify-between text-xs">
                                    <span>Per {ep.unit}:</span>
                                    <div className="font-mono flex gap-4">
                                        <span>Buy: {formatCurrency(ep.purchasePrice)}</span>
                                        <span>Sell: {formatCurrency(ep.salesPrice)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                  </div>
                )}
              </ScrollArea>
              <DialogFooter>
                  <DialogClose asChild><Button variant="outline" type="button" onClick={resetFormState}>Cancel</Button></DialogClose>
                  <Button type="submit">Create Product</Button>
              </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>
       {selectedTypeName && (
        <CategoryDialog
            isOpen={isCategoryDialogOpen}
            setIsOpen={setIsCategoryDialogOpen}
            productType={selectedTypeName}
            onSuccess={fetchData}
        />
      )}
       <UnitFormDialog
        isOpen={isUnitDialogOpen}
        setIsOpen={setIsUnitDialogOpen}
        baseUnits={units.filter(u => u.isBaseUnit)}
        onSuccess={fetchData}
      />
    </>
  );
}
