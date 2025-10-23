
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
import { AddProductDialog } from './add-product-dialog';
import { useModules } from '@/context/modules-context';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import Image from 'next/image';
import { Package, X, LayoutGrid, List } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { useRouter } from 'next/navigation';
import type { Unit, Product, ProductCategory } from '@/lib/db';
import { getUnits } from '@/lib/db';
import { EditProductDialog } from './edit-product-dialog';
import { DeleteProductDialog } from './delete-product-dialog';

const productTypes = ["Raw Material", "Finished Good", "Miscellaneous Product", "Service"];
const MISC_STOCK_POOL_ID = 'RM_MISC_0001';


interface ProductsListProps {
  data: Product[];
  categories: ProductCategory[];
}

const getStockColor = (stock: number, reorderLevel?: number) => {
    if (stock === 0) return 'bg-red-500/20 text-red-700 dark:text-red-300';
    if (reorderLevel && stock < reorderLevel) return 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300';
    return 'bg-green-500/20 text-green-700 dark:text-green-300';
}

// Function to convert a quantity to its base unit equivalent.
const convertToBase = (fromUnitName: string, quantity: number, allUnits: Unit[]): { baseUnitName: string | null, baseQuantity: number } => {
    let currentUnit = allUnits.find(u => u.name === fromUnitName);
    let convertedQuantity = quantity;

    if (!currentUnit) {
        return { baseUnitName: null, baseQuantity: quantity };
    }

    while (currentUnit && !currentUnit.isBaseUnit && currentUnit.parentUnit) {
        convertedQuantity *= (currentUnit.conversionFactor || 1);
        const parent = allUnits.find(u => u.name === currentUnit!.parentUnit);
        if (!parent) {
          // Reached the top of this branch without finding a base unit.
          return { baseUnitName: currentUnit.name, baseQuantity: convertedQuantity };
        }
        currentUnit = parent;
    }

    return { baseUnitName: currentUnit?.name ?? null, baseQuantity: convertedQuantity };
};

// Function to find the smallest sub-unit and its conversion factor from the base.
const findSmallestSubUnit = (baseUnitName: string, allUnits: Unit[]): { unit: Unit, factor: number } | null => {
    const directChildren = allUnits.filter(u => u.parentUnit === baseUnitName);
    if (directChildren.length === 0) return null;

    let smallestSubUnit: { unit: Unit, factor: number } | null = null;

    for (const child of directChildren) {
        const smallestOfChild = findSmallestSubUnit(child.name, allUnits);
        
        let currentSmallestFactor = child.conversionFactor || 1;
        let currentSmallestUnit = child;

        if (smallestOfChild) {
            currentSmallestFactor *= smallestOfChild.factor;
            currentSmallestUnit = smallestOfChild.unit;
        }

        if (!smallestSubUnit || currentSmallestFactor > smallestSubUnit.factor) {
            smallestSubUnit = { unit: currentSmallestUnit, factor: currentSmallestFactor };
        }
    }
    return smallestSubUnit;
};


function getEquivalentStock(product: Product, units: Unit[]): { parent?: string, child?: string } {
    const unitInfo = units.find(u => u.name === product.unit);
    if (!unitInfo) return {};

    // Find equivalent in parent unit if the current unit is a sub-unit
    if (!unitInfo.isBaseUnit) {
        const { baseUnitName, baseQuantity } = convertToBase(product.unit, 1, units);
        if (baseUnitName && baseUnitName !== product.unit) {
             const stockInBase = product.stock / baseQuantity;
             return { parent: `${stockInBase.toFixed(2)} ${baseUnitName}` };
        }
    } 
    // Find equivalent in smallest child unit if the current unit is a base unit
    else if (unitInfo.isBaseUnit) {
        const smallestChildInfo = findSmallestSubUnit(unitInfo.name, units);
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
    onEdit, 
    onDelete,
    units,
}: { 
    product: Product, 
    formatCurrency: (amount: number) => string,
    onEdit: (product: Product) => void;
    onDelete: (product: Product) => void;
    units: Unit[];
}) {
    const stockValue = product.stock * product.purchasePrice;
    const { parent: parentStockDisplay, child: childStockDisplay } = getEquivalentStock(product, units);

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
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({
        reorderLevel: false,
    });
  
  const [units, setUnits] = React.useState<Unit[]>([]);
  const router = useRouter();

  const { currency } = useModules();

   React.useEffect(() => {
    async function fetchUnits() {
        const fetchedUnits = await getUnits();
        setUnits(fetchedUnits);
    }
    fetchUnits();
  }, []);

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);
  
  const filteredData = React.useMemo(() => {
    return data.filter(product => {
        if(product.id === MISC_STOCK_POOL_ID) return false;
        const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) || product.id.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = typeFilter === 'all' || product.type === typeFilter;
        return matchesSearch && matchesType;
    });
  }, [data, searchTerm, typeFilter]);
  
  const columns: ColumnDef<Product>[] = React.useMemo(() => [
     {
        id: 'slNo',
        header: 'Sl. No.',
        cell: ({ row }) => <span>{row.index + 1}</span>,
        enableSorting: false,
        enableHiding: false,
    },
    {
        accessorKey: 'name',
        header: ({ column }) => (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              className="p-0 hover:bg-transparent"
            >
              Product
              <CaretSortIcon className="ml-2 h-4 w-4" />
            </Button>
        ),
        cell: ({ row }) => (
            <div className="flex items-center gap-4">
                <div className="relative h-12 w-12 rounded-md overflow-hidden bg-muted">
                    {row.original.imageUrl ? (
                        <Image src={row.original.imageUrl} alt={row.original.name} fill className="object-cover" data-ai-hint="product image" />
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
        header: ({ column }) => (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              className="p-0 hover:bg-transparent"
            >
              Type
              <CaretSortIcon className="ml-2 h-4 w-4" />
            </Button>
        ),
        cell: ({ row }) => <Badge variant="secondary">{row.original.type}</Badge>
    },
    {
        accessorKey: 'stock',
        header: ({ column }) => (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              className="p-0 hover:bg-transparent"
            >
              Stock
              <CaretSortIcon className="ml-2 h-4 w-4" />
            </Button>
        ),
        cell: ({ row }) => {
            const product = row.original;
            const { parent: parentStockDisplay, child: childStockDisplay } = getEquivalentStock(product, units);

            return (
                 <Badge variant="outline" className={cn("flex flex-col items-start h-auto", getStockColor(product.stock, product.reorderLevel))}>
                    <span>{Number.isInteger(product.stock) ? product.stock : product.stock.toFixed(2)} {product.unit}</span>
                    {parentStockDisplay && <span className="text-xs font-normal">({parentStockDisplay})</span>}
                    {childStockDisplay && <span className="text-xs font-normal">({childStockDisplay})</span>}
                </Badge>
            )
        }
    },
    {
      accessorKey: 'reorderLevel',
      header: 'Reorder Qty',
      cell: ({ row }) => <div>{row.original.reorderLevel}</div>,
    },
     {
        id: 'stockValue',
        header: ({ column }) => (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              className="p-0 hover:bg-transparent text-right w-full justify-end"
            >
              Stock Value
              <CaretSortIcon className="ml-2 h-4 w-4" />
            </Button>
        ),
        cell: ({ row }) => {
            const stockValue = row.original.stock * row.original.purchasePrice;
            return <div className="text-right font-mono">{formatCurrency(stockValue)}</div>
        }
    },
    {
        accessorKey: 'purchasePrice',
        header: ({ column }) => (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              className="p-0 hover:bg-transparent text-right w-full justify-end"
            >
              Purchase Price
              <CaretSortIcon className="ml-2 h-4 w-4" />
            </Button>
        ),
        cell: ({ row }) => (
            <div className="text-right font-mono">
                <span>{formatCurrency(row.original.purchasePrice)}</span>
            </div>
        )
    },
    {
        accessorKey: 'salesPrice',
        header: ({ column }) => (
            <Button
              variant="ghost"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              className="p-0 hover:bg-transparent text-right w-full justify-end"
            >
              Sales Price
              <CaretSortIcon className="ml-2 h-4 w-4" />
            </Button>
        ),
        cell: ({ row }) => <div className="text-right font-mono font-semibold">{formatCurrency(row.original.salesPrice)}</div>
    },
    {
      id: 'actions',
      cell: () => (
          <div className="text-right">
              <Button variant="ghost" size="icon"><DotsHorizontalIcon className="h-4 w-4" /></Button>
          </div>
      )
    }
  ], [formatCurrency, units]);
  
   const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 10,
  });

   const table = useReactTable({
    data: filteredData,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      pagination,
    },
  });
  
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [selectedProduct, setSelectedProduct] = React.useState<Product | null>(null);

  return (
    <div className="w-full">
        <Tabs defaultValue="list">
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
                 <div className="flex items-center gap-2">
                    <TabsList>
                        <TabsTrigger value="grid"><LayoutGrid className="h-4 w-4"/></TabsTrigger>
                        <TabsTrigger value="list"><List className="h-4 w-4"/></TabsTrigger>
                    </TabsList>
                     <AddProductDialog />
                     <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="ml-auto">
                          Columns <ChevronDownIcon className="ml-2 h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {table
                          .getAllColumns()
                          .filter((column) => column.getCanHide())
                          .map((column) => {
                            return (
                              <DropdownMenuCheckboxItem
                                key={column.id}
                                className="capitalize"
                                checked={column.getIsVisible()}
                                onCheckedChange={(value) =>
                                  column.toggleVisibility(!!value)
                                }
                              >
                                {column.id}
                              </DropdownMenuCheckboxItem>
                            );
                          })}
                      </DropdownMenuContent>
                    </DropdownMenu>
                 </div>
            </div>

            <TabsContent value="grid">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {filteredData.map(product => (
                        <ProductCard key={product.id} product={product} formatCurrency={formatCurrency} onEdit={() => {}} onDelete={() => {}} units={units} />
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
                            <TableRow key={headerGroup.id} className="bg-sky-900 hover:bg-sky-800">
                            {headerGroup.headers.map((header) => (
                                <TableHead key={header.id} className="p-2 h-10 text-white">
                                {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                                </TableHead>
                            ))}
                            </TableRow>
                        ))}
                        </TableHeader>
                        <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row, index) => (
                            <TableRow
                                key={row.id}
                                className={index % 2 === 0 ? 'bg-sky-100/50' : 'bg-gray-100/50'}
                            >
                                {row.getVisibleCells().map((cell) => (
                                <TableCell key={cell.id} className="py-1 p-2">
                                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                </TableCell>
                                ))}
                            </TableRow>
                            ))
                        ) : (
                            <TableRow>
                            <TableCell colSpan={columns.length} className="h-24 text-center">
                                No products found.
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
        </Tabs>
    </div>
  );
}
