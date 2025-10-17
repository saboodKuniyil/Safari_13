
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
import { Plus, Trash2, Upload } from 'lucide-react';
import { updateProduct } from '@/app/products/actions';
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

const initialState = { message: '', errors: {} };

const productTypes: { name: ProductCategory['productType']; abbreviation: string }[] = [
    { name: 'Raw Material', abbreviation: 'RM' },
    { name: 'Finished Good', abbreviation: 'FG' },
    { name: 'Miscellaneous Product', abbreviation: 'MISC' },
];

function SubmitButton() {
    return <Button type="submit">Save Changes</Button>;
}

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

interface EditProductDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  productToEdit: Product;
}

export function EditProductDialog({ isOpen, setIsOpen, productToEdit }: EditProductDialogProps) {
  const [state, dispatch] = useActionState(updateProduct, initialState);
  const [selectedTypeName, setSelectedTypeName] = React.useState<ProductCategory['productType'] | ''>(productToEdit.type);
  const [selectedCategoryName, setSelectedCategoryName] = React.useState(productToEdit.category);
  const [selectedSubcategory, setSelectedSubcategory] = React.useState(productToEdit.subcategory);
  const [availableCategories, setAvailableCategories] = React.useState<ProductCategory[]>([]);
  const [subcategories, setSubcategories] = React.useState<Subcategory[]>([]);
  
  const [categories, setCategories] = React.useState<ProductCategory[]>([]);
  const [units, setUnits] = React.useState<Unit[]>([]);
  const [allProducts, setAllProducts] = React.useState<Product[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const { currency } = useModules();

  // Image state
  const [imagePreview, setImagePreview] = React.useState<string | null>(productToEdit.imageUrl || null);
  const [imageData, setImageData] = React.useState<string | null>(productToEdit.imageUrl || null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // BOM state
  const [bom, setBom] = React.useState<BillOfMaterialItem[]>(productToEdit.billOfMaterials || []);
  const [selectedBomProduct, setSelectedBomProduct] = React.useState('');
  const [selectedBomQuantity, setSelectedBomQuantity] = React.useState(1);
  
  // BOS state
  const [bos, setBos] = React.useState<BillOfServiceItem[]>(productToEdit.billOfServices || []);
  const [selectedBosProduct, setSelectedBosProduct] = React.useState('');
  const [selectedBosQuantity, setSelectedBosQuantity] = React.useState(1);

  const [purchasePrice, setPurchasePrice] = React.useState(productToEdit.purchasePrice);
  const [salesPrice, setSalesPrice] = React.useState(productToEdit.salesPrice);
  const [marginPercent, setMarginPercent] = React.useState(0);
  const [marginAmount, setMarginAmount] = React.useState(0);

  const rawMaterials = React.useMemo(() => allProducts.filter(p => p.type === 'Raw Material'), [allProducts]);
  const services = React.useMemo(() => allProducts.filter(p => p.type === 'Service'), [allProducts]);
  
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);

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
        }
    }
    fetchData();
  }, [isOpen, toast]);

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
    if (productToEdit && categories.length > 0) {
        const type = productToEdit.type as ProductCategory['productType'];
        setSelectedTypeName(type);
        const filtered = categories.filter(c => c.productType === type);
        setAvailableCategories(filtered);
        setSelectedCategoryName(productToEdit.category);
        const cat = filtered.find(c => c.name === productToEdit.category);
        setSubcategories(cat?.subcategories || []);
        setSelectedSubcategory(productToEdit.subcategory);
    }
}, [productToEdit, categories]);


  // Cost Calculation Effect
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
  
  // Initialize margin from existing prices
  React.useEffect(() => {
    if (productToEdit.purchasePrice > 0) {
        const marginAmt = productToEdit.salesPrice - productToEdit.purchasePrice;
        const marginPct = (marginAmt / productToEdit.purchasePrice) * 100;
        setMarginAmount(parseFloat(marginAmt.toFixed(2)));
        setMarginPercent(parseFloat(marginPct.toFixed(2)));
    }
  }, [productToEdit]);


  // Update sales price when purchase price or margin changes
  React.useEffect(() => {
      const newMarginAmount = purchasePrice * (marginPercent / 100);
      setMarginAmount(parseFloat(newMarginAmount.toFixed(2)));
      setSalesPrice(parseFloat((purchasePrice + newMarginAmount).toFixed(2)));
  }, [purchasePrice, marginPercent]);


  const handleMarginPercentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const percent = parseFloat(e.target.value) || 0;
    setMarginPercent(percent);
  };

  const handleMarginAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const amount = parseFloat(e.target.value) || 0;
      setMarginAmount(amount);
      if (purchasePrice > 0) {
          const newMarginPercent = (amount / purchasePrice) * 100;
          setMarginPercent(parseFloat(newMarginPercent.toFixed(2)));
      } else {
          setMarginPercent(0);
      }
       setSalesPrice(parseFloat((purchasePrice + amount).toFixed(2)));
  };
  
  const handleSalesPriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newSalesPrice = parseFloat(e.target.value) || 0;
    setSalesPrice(newSalesPrice);
    const newMarginAmount = newSalesPrice - purchasePrice;
    setMarginAmount(parseFloat(newMarginAmount.toFixed(2)));
     if (purchasePrice > 0) {
        const newMarginPercent = (newMarginAmount / purchasePrice) * 100;
        setMarginPercent(parseFloat(newMarginPercent.toFixed(2)));
    } else {
        setMarginPercent(0);
    }
  };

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
          const dataUrl = event.target?.result as string;
          setImagePreview(dataUrl);
          setImageData(dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
          <DialogTitle>Edit Product</DialogTitle>
          <DialogDescription>
              Update the details for "{productToEdit.name}".
          </DialogDescription>
          </DialogHeader>
          <form ref={formRef} action={dispatch}>
            <input type="hidden" name="id" value={productToEdit.id} />
            <input type="hidden" name="billOfMaterials" value={JSON.stringify(bom)} />
            <input type="hidden" name="billOfServices" value={JSON.stringify(bos)} />
            <input type="hidden" name="purchasePrice" value={purchasePrice} />
            <input type="hidden" name="salesPrice" value={salesPrice} />
            <input type="hidden" name="imageUrl" value={imageData || ''} />

            <ScrollArea className="h-[70vh] pr-4">
              {isLoading ? (
                  <div className="space-y-4 py-4"><Skeleton className="h-40 w-full" /></div>
              ) : (
                <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                        <Label>Type</Label>
                        <Input readOnly value={productToEdit.type} className="bg-muted" />
                        <input type="hidden" name="type" value={productToEdit.type} />
                    </div>
                    
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="category">Category</Label>
                            <Input readOnly value={productToEdit.category} className="bg-muted" />
                            <input type="hidden" name="category" value={productToEdit.category} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="subcategory">Subcategory</Label>
                            <Input readOnly value={productToEdit.subcategory} className="bg-muted" />
                             <input type="hidden" name="subcategory" value={productToEdit.subcategory} />
                        </div>
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="id">Product ID</Label>
                        <Input id="id" name="id" value={productToEdit.id} readOnly className="font-mono bg-muted" />
                    </div>

                    <div className="grid grid-cols-[120px_1fr] gap-4 items-start">
                      <div className="space-y-2">
                        <Label>Image</Label>
                        <div 
                          className="aspect-square w-full border-2 border-dashed rounded-lg flex items-center justify-center cursor-pointer relative overflow-hidden bg-muted"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {imagePreview ? (
                            <Image src={imagePreview} alt="Product preview" fill className="object-cover" />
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
                        <>
                            <Card className="p-4 space-y-4">
                                <Label>Bill of Materials</Label>
                                <div className="flex gap-2">
                                    <Select onValueChange={setSelectedBomProduct} value={selectedBomProduct}>
                                        <SelectTrigger><SelectValue placeholder="Select a raw material" /></SelectTrigger>
                                        <SelectContent>{rawMaterials.map(product => (<SelectItem key={product.id} value={product.id}>{product.name}</SelectItem>))}</SelectContent>
                                    </Select>
                                    <Input type="number" value={selectedBomQuantity} onChange={e => setSelectedBomQuantity(Number(e.target.value))} className="w-24" min="1" />
                                    <Button type="button" size="icon" onClick={handleAddBomItem}><Plus className="h-4 w-4" /></Button>
                                </div>
                                <div className="space-y-2">
                                    {bom.map(item => {
                                        const product = rawMaterials.find(p => p.id === item.productId);
                                        return (
                                            <div key={item.productId} className="flex items-center justify-between p-2 border rounded-md text-sm">
                                                <span>{product?.name}</span>
                                                <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveBomItem(item.productId)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                            </div>
                                        )
                                    })}
                                </div>
                            </Card>
                            <Card className="p-4 space-y-4">
                                <Label>Bill of Services</Label>
                                <div className="flex gap-2">
                                    <Select onValueChange={setSelectedBosProduct} value={selectedBosProduct}><SelectTrigger><SelectValue placeholder="Select a service" /></SelectTrigger><SelectContent>{services.map(service => (<SelectItem key={service.id} value={service.id}>{service.name}</SelectItem>))}</SelectContent></Select>
                                    <Input type="number" value={selectedBosQuantity} onChange={e => setSelectedBosQuantity(Number(e.target.value))} className="w-24" min="1" />
                                    <Button type="button" size="icon" onClick={handleAddBosItem}><Plus className="h-4 w-4" /></Button>
                                </div>
                                <div className="space-y-2">
                                    {bos.map(item => {
                                        const service = services.find(s => s.id === item.productId);
                                        return (
                                            <div key={item.productId} className="flex items-center justify-between p-2 border rounded-md text-sm">
                                                <span>{service?.name}</span>
                                                <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => handleRemoveBosItem(item.productId)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                            </div>
                                        )
                                    })}
                                </div>
                            </Card>
                        </>
                    )}
                    <div className="grid grid-cols-[1fr_1fr_1fr_1fr] gap-2 items-end">
                        <div className="space-y-2">
                            <Label>Purchase Price</Label>
                            <Input type="number" step="0.01" value={purchasePrice} onChange={(e) => setPurchasePrice(parseFloat(e.target.value) || 0)} readOnly={selectedTypeName === 'Finished Good'} />
                        </div>
                         <div className="space-y-2">
                            <Label>Margin %</Label>
                            <Input type="number" value={marginPercent} onChange={handleMarginPercentChange}/>
                        </div>
                        <div className="space-y-2">
                            <Label>Margin Amount</Label>
                            <Input type="number" value={marginAmount} onChange={handleMarginAmountChange}/>
                        </div>
                        <div className="space-y-2">
                            <Label>Sales Price</Label>
                            <Input type="number" step="0.01" value={salesPrice} onChange={handleSalesPriceChange} />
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
                                <SelectContent>{units.map((unit) => (<SelectItem key={unit.name} value={unit.name}>{unit.name}</SelectItem>))}</SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>
              )}
            </ScrollArea>
            <DialogFooter>
                <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                <SubmitButton />
            </DialogFooter>
          </form>
      </DialogContent>
    </Dialog>
  );
}

    