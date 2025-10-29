
'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ColumnDef,
} from '@tanstack/react-table';
import { ChevronDownIcon } from '@radix-ui/react-icons';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';

import { Badge } from '@/components/ui/badge';
import { Card } from '../ui/card';
import { AddProductDialog } from '../products/add-product-dialog';
import { useModules } from '@/context/modules-context';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import Image from 'next/image';
import { Package, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import type { Unit, Product, ProductCategory, UnitOfMeasure } from '@/lib/db';
import { getUnits } from '@/lib/db';
import { EditProductDialog } from '../products/edit-product-dialog';
import { DeleteProductDialog } from '../products/delete-product-dialog';

const productTypes = ["Raw Material", "Finished Good", "Consumables", "Service"];

interface ProductsListProps {
  data: Product[];
  categories: ProductCategory[];
}

const getStockColor = (stock: number, reorderLevel?: number) => {
    if (stock === 0) return 'bg-red-500/20 text-red-700 dark:text-red-300';
    if (reorderLevel && stock < reorderLevel) return 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300';
    return 'bg-green-500/20 text-green-700 dark:text-green-300';
}

function getEquivalentStock(product: Product, allUoms: UnitOfMeasure[], units: Unit[]): { parent?: string, child?: string } {
    const uomGroup = allUoms.find(uom => uom.baseUnit === product.unit);
    if (!uomGroup) return {};

    const unitInfo = uomGroup.units.find(u => u.name === product.unit || u.abbreviation === product.unit);

    if (!unitInfo) {
      const baseUnitAsUnit: Unit | undefined = uomGroup.units.find(u => u.abbreviation === uomGroup.baseUnit && u.isBaseUnit);
       if (baseUnitAsUnit) {
           const childUnit = uomGroup.units.find(u => u.parentUnit === baseUnitAsUnit.name);
           if (childUnit && childUnit.factor) {
               const childStock = product.stock * childUnit.factor;
               return { child: `${childStock.toFixed(0)} ${childUnit.name}`};
           }
       }
       return {};
    }

    if (!unitInfo.isBaseUnit && unitInfo.parentUnit && unitInfo.conversionFactor) {
        const parentStock = product.stock / unitInfo.conversionFactor;
        const parentUnitInfo = uomGroup.units.find(u => u.name === unitInfo.parentUnit);
        if (parentUnitInfo) {
            return { parent: `${parentStock.toFixed(2)} ${parentUnitInfo.name}` };
        }
    } else if (unitInfo.isBaseUnit) {
        const findSmallestChild = (parentName: string): { unit: Unit, factor: number } | null => {
            const child = uomGroup.units.find(u => u.parentUnit === parentName);
            if (!child) return null;
            
            const nextLevel = findSmallestChild(child.name);
            if (nextLevel && nextLevel.unit.conversionFactor) {
                return { unit: nextLevel.unit, factor: (child.conversionFactor || 1) * nextLevel.factor };
            }
            return { unit: child, factor: child.conversionFactor || 1 };
        };

        const smallestChildInfo = findSmallestChild(unitInfo.name);
        if (smallestChildInfo) {
             const childStock = product.stock * smallestChildInfo.factor;
             return { child: `${childStock.toFixed(0)} ${smallestChildInfo.unit.name}`};
        }
    }

    return {};
}

function ProductCard({ 
    product, 
    formatCurrency, 
    allUoms,
    units
}: { 
    product: Product, 
    formatCurrency: (amount: number) => string,
    allUoms: UnitOfMeasure[];
    units: Unit[];
}) {
    const stockValue = product.stock * product.purchasePrice;
    const { parent: parentStockDisplay, child: childStockDisplay } = getEquivalentStock(product, allUoms, units);

    return (
        <Card className="flex flex-col overflow-hidden transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
             <Link href={`/purchase/products/${product.id}`} className="block relative aspect-square w-full">
                {product.imageUrl ? (
                    <Image src={product.imageUrl} alt={product.name} fill className="object-cover" data-ai-hint="product image" />
                ) : (
                    <div className="h-full w-full bg-muted flex items-center justify-center">
                        <Package className="h-16 w-16 text-muted-foreground/50" />
                    </div>
                )}
                 <Badge className="absolute top-2 right-2" variant="secondary">{product.type}</Badge>
            </Link>
            <div className="p-4 flex-1 flex flex-col">
                <h3 className="font-semibold text-lg leading-tight truncate" title={product.name}>
                     <Link href={`/purchase/products/${product.id}`}>{product.name}</Link>
                </h3>
                <p className="text-xs text-muted-foreground mt-1">{product.id}</p>
                 <div className="flex gap-1 mt-1">
                    {product.category && <Badge variant="outline">{product.category}</Badge>}
                    {product.subcategory && <Badge variant="outline">{product.subcategory}</Badge>}
                </div>
                <p className="text-sm text-muted-foreground mt-2 flex-1">{product.description}</p>
                 <div className="text-right mt-2">
                    <p className="font-mono text-sm font-semibold">{formatCurrency(stockValue)}</p>
                    <p className="text-xs text-muted-foreground">Stock Value</p>
                </div>
                <div className="flex justify-between items-center text-sm mt-4">
                     <Badge variant="outline" className={cn("flex flex-col items-start h-auto", getStockColor(product.stock, product.reorderLevel))}>
                        <span>Stock: {Number.isInteger(product.stock) ? product.stock : product.stock.toFixed(2)} {product.unit}</span>
                         {parentStockDisplay && <span className="text-xs font-normal">({parentStockDisplay})</span>}
                         {childStockDisplay && <span className="text-xs font-normal">({childStockDisplay})</span>}
                    </Badge>
                    <div className="text-right">
                        <p className="font-mono text-xs text-muted-foreground">Buy: {formatCurrency(product.purchasePrice)}</p>
                        <p className="font-mono font-semibold">Sell: {formatCurrency(product.salesPrice)}</p>
                    </div>
                </div>
            </div>
             <div className="p-2 bg-muted/50 border-t flex justify-end">
                 <Button className="bg-green-500/20 text-green-700 hover:bg-green-500/30" asChild>
                    <Link href={`/purchase/products/${product.id}`}>View</Link>
                </Button>
            </div>
        </Card>
    )
}

export function ProductsList({ data, categories }: ProductsListProps) {
  const [searchTerm, setSearchTerm] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState<string>('all');
  
  const [allUoms, setAllUoms] = React.useState<UnitOfMeasure[]>([]);
  const [units, setUnits] = React.useState<Unit[]>([]);

  const { currency } = useModules();

   React.useEffect(() => {
    async function fetchUnitsData() {
        const uoms = await getUnits();
        setAllUoms(uoms);
        const allUnits = uoms.flatMap(uom => uom.units);
        const uniqueUnits = Array.from(new Map(allUnits.map(item => [item['name'], item])).values());
        setUnits(uniqueUnits);
    }
    fetchUnitsData();
  }, []);

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);
  
  const filteredData = React.useMemo(() => {
    let filtered = data;

    if (typeFilter !== 'all') {
      filtered = data.filter(p => p.type === typeFilter);
    }

    if (searchTerm) {
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    return filtered;
  }, [data, searchTerm, typeFilter]);

  const totalStockValue = React.useMemo(() => {
    return data.reduce((total, product) => {
      return total + (product.stock * product.purchasePrice);
    }, 0);
  }, [data]);

  return (
    <div className="w-full">
        <div className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div className="flex items-center gap-2">
                <Input
                    placeholder="Filter products by name or ID..."
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    className="max-w-sm h-9"
                />
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="w-[180px] h-9">
                        <SelectValue placeholder="Filter by type" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        {productTypes.map((type) => (
                            <SelectItem key={type} value={type}>{type}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                 {(searchTerm || typeFilter !== 'all') && (
                    <Button variant="ghost" size="sm" onClick={() => { setSearchTerm(''); setTypeFilter('all'); }}>
                        <X className="mr-2 h-4 w-4" /> Clear
                    </Button>
                )}
            </div>
             <div className="flex items-center gap-4">
                <div className="text-right">
                    <p className="text-sm font-semibold">Total Stock Value</p>
                    <p className="text-lg font-bold text-primary">{formatCurrency(totalStockValue)}</p>
                </div>
                 <AddProductDialog isOpen={false} setIsOpen={() => {}} />
             </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredData.map(product => (
              <ProductCard key={product.id} product={product} formatCurrency={formatCurrency} allUoms={allUoms} units={units} onEdit={()=>{}} onDelete={()=>{}}/>
          ))}
        </div>
        {filteredData.length === 0 && (
            <div className="text-center text-muted-foreground py-20">
                <p>No products found.</p>
            </div>
        )}
    </div>
  );
}

    