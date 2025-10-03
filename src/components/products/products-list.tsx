'use client';

import * as React from 'react';
import {
  CaretSortIcon,
  ChevronDownIcon,
  DotsHorizontalIcon,
} from '@radix-ui/react-icons';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { AddProductDialog } from './add-product-dialog';
import { useModules } from '@/context/modules-context';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import Image from 'next/image';
import { Package, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"


export type BillOfMaterialItem = {
    productId: string;
    quantity: number;
};

export type BillOfServiceItem = {
    productId: string;
    quantity: number;
};

export type Unit = {
    name: string;
    abbreviation: string;
};

export type Product = {
  id: string;
  name: string;
  description?: string;
  type: string;
  category: string;
  subcategory: string;
  purchasePrice: number;
  salesPrice: number;
  stock: number;
  unit: string;
  billOfMaterials?: BillOfMaterialItem[];
  billOfServices?: BillOfServiceItem[];
  imageUrl?: string;
};

const productTypes = ["Raw Material", "Finished Good", "Miscellaneous Product", "Service"];
const MISC_STOCK_POOL_ID = 'RM_MISC_0001';


interface ProductsListProps {
  data: Product[];
}

function ProductCard({ product, formatCurrency }: { product: Product, formatCurrency: (amount: number) => string }) {
    const getStockColor = (stock: number) => {
        if (stock === 0) return 'bg-red-500/20 text-red-700 dark:text-red-300';
        if (stock < 10) return 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300';
        return 'bg-green-500/20 text-green-700 dark:text-green-300';
    }

    return (
        <Card className="flex flex-col overflow-hidden transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
            <div className="relative aspect-square w-full">
                {product.imageUrl ? (
                    <Image src={product.imageUrl} alt={product.name} fill className="object-cover" data-ai-hint="product image" />
                ) : (
                    <div className="h-full w-full bg-muted flex items-center justify-center">
                        <Package className="h-16 w-16 text-muted-foreground/50" />
                    </div>
                )}
                 <Badge className="absolute top-2 right-2" variant="secondary">{product.type}</Badge>
            </div>
            <div className="p-4 flex-1 flex flex-col">
                <h3 className="font-semibold text-lg leading-tight truncate" title={product.name}>{product.name}</h3>
                <p className="text-xs text-muted-foreground mt-1">{product.id}</p>
                <p className="text-sm text-muted-foreground mt-2 flex-1">{product.description}</p>
                
                <div className="flex justify-between items-center text-sm mt-4">
                     <Badge variant="outline" className={getStockColor(product.stock)}>
                        Stock: {product.stock} {product.unit}
                    </Badge>
                    <div className="text-right">
                        <p className="font-mono text-xs text-muted-foreground">Buy: {formatCurrency(product.purchasePrice)}</p>
                        <p className="font-mono font-semibold">Sell: {formatCurrency(product.salesPrice)}</p>
                    </div>
                </div>
            </div>
             <div className="p-2 bg-muted/50 border-t flex justify-end">
                <Button variant="ghost" size="sm">Details</Button>
            </div>
        </Card>
    )
}

export function ProductsList({ data }: ProductsListProps) {
  const [searchTerm, setSearchTerm] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState<string>('all');
  
  const { currency } = useModules();

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);
  
  const filteredData = React.useMemo(() => {
    return data.filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) || product.id.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = typeFilter === 'all' || product.type === typeFilter;
        return matchesSearch && matchesType;
    });
  }, [data, searchTerm, typeFilter]);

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
            <AddProductDialog />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
           {filteredData.map(product => (
                <ProductCard key={product.id} product={product} formatCurrency={formatCurrency} />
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
