
'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  CaretSortIcon,
  ChevronDownIcon,
  DotsHorizontalIcon,
} from '@radix-ui/react-icons';
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  getExpandedRowModel,
  ExpandedState,
  Row,
} from '@tanstack/react-table';
import { Upload, Download } from 'lucide-react';

import { Button, buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { AddProductDialog } from '../products/add-product-dialog';
import { useModules } from '@/context/modules-context';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import Image from 'next/image';
import { Package, X, LayoutGrid, List, ChevronsRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { useRouter } from 'next/navigation';
import type { Unit, Product, ProductCategory, UnitOfMeasure } from '@/lib/db';
import { getUnits } from '@/lib/db';
import { EditProductDialog } from '../products/edit-product-dialog';
import { DeleteProductDialog } from '../products/delete-product-dialog';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';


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
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({
        reorderLevel: false,
    });
  const [searchTerm, setSearchTerm] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState<string>('all');
  
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [selectedProduct, setSelectedProduct] = React.useState<Product | null>(null);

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
      filtered = filtered.filter(p => p.type === typeFilter);
    }
    if (searchTerm) {
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    return filtered;
  }, [data, searchTerm, typeFilter]);

  const groupedByCategory = React.useMemo(() => {
    const grouped: Record<string, Record<string, Product[]>> = {};

    filteredData.forEach(product => {
      const category = product.category || 'Uncategorized';
      const subcategory = product.subcategory || 'Uncategorized';
      if (!grouped[category]) {
        grouped[category] = {};
      }
      if (!grouped[category][subcategory]) {
        grouped[category][subcategory] = [];
      }
      grouped[category][subcategory].push(product);
    });
    return grouped;
  }, [filteredData]);


  const totalStockValue = React.useMemo(() => {
    return data.reduce((total, product) => {
      return total + (product.stock * product.purchasePrice);
    }, 0);
  }, [data]);
  
  const handleEdit = (product: Product) => {
    setSelectedProduct(product);
    setIsEditDialogOpen(true);
  };
  const handleDelete = (product: Product) => {
    setSelectedProduct(product);
    setIsDeleteDialogOpen(true);
  };

  const columns: ColumnDef<Product>[] = React.useMemo(() => [
    {
        accessorKey: 'name',
        header: 'Product',
        cell: ({ row }) => (
            <div className="flex items-center gap-4">
                <div className="relative h-12 w-12 rounded-md overflow-hidden bg-muted">
                    {row.original.imageUrl ? (
                        <Image src={row.original.imageUrl} alt={row.original.name} fill className="object-cover" />
                    ) : (
                        <div className="h-full w-full flex items-center justify-center">
                            <Package className="h-6 w-6 text-muted-foreground/50" />
                        </div>
                    )}
                </div>
                <div>
                    <Link href={`/purchase/products/${row.original.id}`} className="font-medium hover:underline text-primary">
                      {row.original.name}
                    </Link>
                    <div className="text-xs text-muted-foreground font-mono">{row.original.id}</div>
                </div>
            </div>
        )
    },
    {
        accessorKey: 'type',
        header: 'Type',
        cell: ({ row }) => <Badge variant="secondary">{row.original.type}</Badge>
    },
    {
        accessorKey: 'category',
        header: 'Category',
        cell: ({ row }) => <div className="space-y-1">{row.original.category && <Badge variant="outline">{row.original.category}</Badge>}{row.original.subcategory && <Badge variant="outline">{row.original.subcategory}</Badge>}</div>
    },
    {
        accessorKey: 'stock',
        header: 'Stock',
        cell: ({ row }) => <Badge variant="outline" className={cn("text-sm", getStockColor(row.original.stock, row.original.reorderLevel))}>{row.original.stock} {row.original.unit}</Badge>
    },
    {
        id: 'stockValue',
        header: 'Stock Value',
        cell: ({ row }) => <div className="text-right font-mono font-semibold">{formatCurrency(row.original.stock * row.original.purchasePrice)}</div>
    },
    {
        accessorKey: 'purchasePrice',
        header: 'Purchase Price',
        cell: ({ row }) => <div className="text-right font-mono">{formatCurrency(row.original.purchasePrice)}</div>
    },
    {
        accessorKey: 'salesPrice',
        header: 'Sales Price',
        cell: ({ row }) => <div className="text-right font-mono font-semibold">{formatCurrency(row.original.salesPrice)}</div>
    },
    {
        id: 'actions',
        cell: ({ row }) => (
            <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><DotsHorizontalIcon className="h-4 w-4" /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuItem asChild><Link href={`/purchase/products/${row.original.id}`}>View Details</Link></DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleEdit(row.original)}>Edit Product</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-red-600" onClick={() => handleDelete(row.original)}>Delete Product</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        )
    }
  ], [formatCurrency]);
  
  const table = useReactTable({
    data: filteredData,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    state: { sorting, columnFilters, columnVisibility },
  });

  return (
    <>
    <Card>
        <CardHeader>
            <CardTitle>Products</CardTitle>
            <CardDescription>Browse and manage all products in your inventory.</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="w-full">
                <Tabs defaultValue="grid">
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
                            <TabsList>
                                <TabsTrigger value="grid"><LayoutGrid className="h-4 w-4"/></TabsTrigger>
                                <TabsTrigger value="list"><List className="h-4 w-4"/></TabsTrigger>
                                <TabsTrigger value="category"><ChevronsRight className="h-4 w-4"/></TabsTrigger>
                            </TabsList>
                            <AddProductDialog />
                        </div>
                    </div>

                    <TabsContent value="grid">
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {filteredData.map(product => (
                            <ProductCard key={product.id} product={product} formatCurrency={formatCurrency} allUoms={allUoms} units={units} onEdit={handleEdit} onDelete={handleDelete} />
                        ))}
                        </div>
                        {filteredData.length === 0 && (
                            <div className="text-center text-muted-foreground py-20">
                                <p>No products found.</p>
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="list">
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                {table.getHeaderGroups().map((headerGroup) => (
                                    <TableRow key={headerGroup.id}>
                                    {headerGroup.headers.map((header) => (
                                        <TableHead key={header.id}>
                                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                                        </TableHead>
                                    ))}
                                    </TableRow>
                                ))}
                                </TableHeader>
                                <TableBody>
                                {table.getRowModel().rows?.length ? (
                                    table.getRowModel().rows.map((row) => (
                                    <TableRow key={row.id}>
                                        {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </TableCell>
                                        ))}
                                    </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                    <TableCell colSpan={columns.length} className="h-24 text-center">
                                        No results.
                                    </TableCell>
                                    </TableRow>
                                )}
                                </TableBody>
                            </Table>
                        </div>
                        <div className="flex items-center justify-end space-x-2 py-4">
                        <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
                            Previous
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
                            Next
                        </Button>
                        </div>
                    </TabsContent>
                    
                    <TabsContent value="category">
                        <Accordion type="multiple" className="w-full space-y-2">
                            {Object.entries(groupedByCategory).map(([categoryName, subcategories]) => (
                                <AccordionItem key={categoryName} value={categoryName} className="border rounded-md px-4">
                                    <AccordionTrigger className="text-lg font-semibold">{categoryName}</AccordionTrigger>
                                    <AccordionContent>
                                        <Accordion type="multiple" className="w-full space-y-1">
                                            {Object.entries(subcategories).map(([subcatName, products]) => (
                                                <AccordionItem key={subcatName} value={subcatName}>
                                                    <AccordionTrigger className="text-md font-medium pl-4">{subcatName}</AccordionTrigger>
                                                    <AccordionContent className="pl-8">
                                                        <div className="divide-y">
                                                        {products.map(product => (
                                                            <div key={product.id} className="py-2 flex justify-between items-center">
                                                                <div>
                                                                    <Link href={`/purchase/products/${product.id}`} className="font-medium hover:underline text-primary">{product.name}</Link>
                                                                    <p className="text-xs text-muted-foreground">{product.id}</p>
                                                                </div>
                                                                <Badge variant="outline" className={getStockColor(product.stock, product.reorderLevel)}>
                                                                    Stock: {product.stock} {product.unit}
                                                                </Badge>
                                                            </div>
                                                        ))}
                                                        </div>
                                                    </AccordionContent>
                                                </AccordionItem>
                                            ))}
                                        </Accordion>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    </TabsContent>
                </Tabs>
            </div>
        </CardContent>
    </Card>
     {selectedProduct && (
        <>
          <EditProductDialog isOpen={isEditDialogOpen} setIsOpen={setIsEditDialogOpen} productToEdit={selectedProduct} />
          <DeleteProductDialog isOpen={isDeleteDialogOpen} setIsOpen={setIsDeleteDialogOpen} productToDelete={selectedProduct} />
        </>
      )}
    </>
  );
}
