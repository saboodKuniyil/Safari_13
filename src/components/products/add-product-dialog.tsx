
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
  SelectGroup,
  SelectLabel,
} from '@/components/ui/select';
import { PlusCircle, Plus, X, Trash2, Upload } from 'lucide-react';
import { createProduct, getNextProductId } from '@/app/products/actions';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import type { ProductCategory, Subcategory, Unit, UnitOfMeasure } from '@/lib/db';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { getProductCategories, getProducts as fetchProducts, getUnits } from '@/lib/db';
import { Skeleton } from '../ui/skeleton';
import type { Product } from './products-list';
import { Card } from '../ui/card';
import { useModules } from '@/context/modules-context';
import Image from 'next/image';
import { CategoryDialog } from '../settings/product-preferences';

const initialState = { message: '', errors: [] };

const productTypes: { name: ProductCategory['productType']; abbreviation: string }[] = [
    { name: 'Raw Material', abbreviation: 'RM' },
    { name: 'Consumables', abbreviation: 'MISC' },
    { name: 'Finished Good', abbreviation: 'FG' },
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
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onProductCreated?: () => void;
}

export function AddProductDialog({ isOpen, setIsOpen, onProductCreated }: AddProductDialogProps) {
  const [state, dispatch] = useActionState(createProduct, initialState);
  const [nextId, setNextId] = React.useState('');
  const [selectedTypeName, setSelectedTypeName] = React.useState<ProductCategory['productType'] | ''>('');
  const [selectedCategoryName, setSelectedCategoryName] = React.useState('');
  const [availableCategories, setAvailableCategories] = React.useState<ProductCategory[]>([]);
  const [subcategories, setSubcategories] = React.useState<Subcategory[]>([]);
  
  const [categories, setCategories] = React.useState<ProductCategory[]>([]);
  const [allProducts, setAllProducts] = React.useState<Product[]>([]);
  const [allUoms, setAllUoms] = React.useState<UnitOfMeasure[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const { currency } = useModules();

  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = React.useState(false);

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
        const [fetchedCategories, fetchedProducts, fetchedUoms] = await Promise.all([
            getProductCategories(),
            fetchProducts(),
            getUnits()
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
            onProductCreated?.();
        }
    }
  }, [state, toast, onProductCreated, setIsOpen]);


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
    setSubcategories(category?.subcategories || []);
    setNextId(''); // Reset ID when category changes
  }, [selectedCategoryName, availableCategories]);

  React.useEffect(() => {
    const type = productTypes.find(t => t.name === selectedTypeName);
    if (type) {
        let categoryAbbr = 'GEN'; // Default
        if (type.name === 'Raw Material' || type.name === 'Finished Good' || type.name === 'Consumables' || type.name === 'Service') {
            const category = availableCategories.find(c => c.name === selectedCategoryName);
            if (category) {
                categoryAbbr = category.abbreviation;
            } else {
                setNextId('');
                return; // Don't generate ID if category not yet selected
            }
        } else {
             categoryAbbr = type.abbreviation;
        }

        getNextProductId(type.abbreviation, categoryAbbr).then(setNextId);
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
                              <Label key={type.name} htmlFor={`type-${type.abbreviation}`} 
                                className={cn("flex items-center space-x-2 rounded-md border p-2 cursor-pointer transition-colors", 
                                selectedTypeName === type.name 
                                  ? "bg-green-100 border-green-700 text-green-900 dark:bg-green-900/30 dark:border-green-700 dark:text-green-200" 
                                  : "hover:bg-accent hover:text-accent-foreground"
                                )}
                              >
                                  <RadioGroupItem value={type.name} id={`type-${type.abbreviation}`} className="sr-only"/>
                                  <span>{type.name}</span>
                              </Label>
                          ))}
                          </RadioGroup>
                          {state.errors?.find(e => e.path.includes('type')) && (
                          <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('type'))?.message}</p>
                          )}
                      </div>
                      
                      {(selectedTypeName) && (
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
                              {state.errors?.find(e => e.path.includes('category')) && (
                              <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('category'))?.message}</p>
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
                                      <Button variant="ghost" className="w-full justify-start mt-1" type="button" onClick={() => setIsCategoryDialogOpen(true)} disabled={!selectedCategoryName}>
                                        <PlusCircle className="mr-2 h-4 w-4" /> Create new subcategory...
                                      </Button>
                                  </SelectContent>
                              </Select>
                              {state.errors?.find(e => e.path.includes('subcategory')) && (
                                  <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('subcategory'))?.message}</p>
                              )}
                          </div>
                      </div>
                      )}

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
                            {state.errors?.find(e => e.path.includes('imageUrl')) && (
                              <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('imageUrl'))?.message}</p>
                            )}
                        </div>
                        <div className="space-y-2">
                          <div className="space-y-2">
                              <Label htmlFor="name">Product Name</Label>
                              <Input id="name" name="name" />
                              {state.errors?.find(e => e.path.includes('name')) && (
                              <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('name'))?.message}</p>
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
                                               <Button variant="ghost" className="w-full justify-start mt-1" type="button" onClick={() => {
                                                  // This would ideally open another 'Add Product' dialog pre-filled for Raw Material
                                                  toast({title: "Info", description: "Please create new raw materials from the main products page."});
                                               }}>
                                                  <PlusCircle className="mr-2 h-4 w-4" /> Add new raw material...
                                              </Button>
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
                                  {state.errors?.find(e => e.path.includes('billOfMaterials')) && (
                                      <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('billOfMaterials'))?.message}</p>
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
                                  {state.errors?.find(e => e.path.includes('billOfServices')) && (
                                      <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('billOfServices'))?.message}</p>
                                  )}
                              </Card>
                          </>
                      )}
                      {selectedTypeName !== 'Service' && (
                        <>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                              <Label htmlFor="unit">Unit</Label>
                              <Select name="unit" value={selectedUnit} onValueChange={setSelectedUnit}>
                                  <SelectTrigger>
                                      <SelectValue placeholder="Select a unit" />
                                  </SelectTrigger>
                                  <SelectContent>
                                      {allUoms.map((uom) => (
                                        <SelectItem key={uom.id} value={uom.baseUnit}>
                                          {uom.name} ({uom.baseUnit})
                                        </SelectItem>
                                      ))}
                                  </SelectContent>
                              </Select>
                              {state.errors?.find(e => e.path.includes('unit')) && (
                                  <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('unit'))?.message}</p>
                              )}
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="stock">Opening Stock</Label>
                            <Input id="stock" name="stock" type="number" step="1" />
                            {state.errors?.find(e => e.path.includes('stock')) && (
                              <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('stock'))?.message}</p>
                            )}
                          </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="reorderLevel">Reorder Level</Label>
                            <Input id="reorderLevel" name="reorderLevel" type="number" step="1" placeholder="e.g., 10" />
                            {state.errors?.find(e => e.path.includes('reorderLevel')) && (
                              <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('reorderLevel'))?.message}</p>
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
                                {state.errors?.find(e => e.path.includes('purchasePrice')) && (
                                    <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('purchasePrice'))?.message}</p>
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
                                {state.errors?.find(e => e.path.includes('salesPrice')) && (
                                    <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('salesPrice'))?.message}</p>
                                )}
                            </div>
                        </div>
                        </>
                      )}
                       {selectedTypeName === 'Service' && (
                            <>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="unit">Unit</Label>
                                        <Select name="unit" value={selectedUnit} onValueChange={setSelectedUnit}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select a unit" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {allUoms.filter(uom => uom.name === 'Time').flatMap(uom => uom.units).map((unit: Unit) => (
                                                    <SelectItem key={unit.id} value={unit.name}>
                                                        {unit.name} ({unit.abbreviation})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {state.errors?.find(e => e.path.includes('unit')) && (
                                            <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('unit'))?.message}</p>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="salesPriceDisplay">Rate</Label>
                                        <Input
                                            id="salesPriceDisplay"
                                            name="salesPrice"
                                            type="number"
                                            step="0.01"
                                            value={salesPrice}
                                            onChange={(e) => setSalesPrice(parseFloat(e.target.value) || 0)}
                                        />
                                        {state.errors?.find(e => e.path.includes('salesPrice')) && (
                                            <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('salesPrice'))?.message}</p>
                                        )}
                                    </div>
                                </div>
                                <input type="hidden" name="purchasePrice" value="0" />
                                <input type="hidden" name="stock" value="0" />
                                <input type="hidden" name="reorderLevel" value="0" />
                            </>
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
            categoryToEdit={availableCategories.find(c => c.name === selectedCategoryName)}
            onSuccess={fetchData}
        />
      )}
    </>
  );
}

    