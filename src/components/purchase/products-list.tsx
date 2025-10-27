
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
import { Package, X, LayoutGrid, List, ChevronRight } from 'lucide-react';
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

const productTypes = ["Raw Material", "Finished Good", "Consumables", "Service"];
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
            if (nextLevel) {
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
    onEdit, 
    onDelete,
    allUoms,
    units
}: { 
    product: Product, 
    formatCurrency: (amount: number) => string,
    onEdit: (product: Product) => void;
    onDelete: (product: Product) => void;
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
                 {product.type === 'Consumables' && (
                    <div className="flex gap-1 mt-1">
                        <Badge variant="outline">{product.category}</Badge>
                        <Badge variant="outline">{product.subcategory}</Badge>
                    </div>
                )}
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

type GroupedConsumable = {
    isGroup: true;
    type: 'Consumables';
    category: string;
    items: Product[];
    totalStockValue: number;
    id: string;
};

type GroupedService = {
    isGroup: true;
    type: 'Service';
    category: string;
    items: Product[];
    totalStockValue: number; // Will be 0 for services
    id: string;
};


type ListItem = Product | GroupedConsumable | GroupedService;

export function ProductsList({ data, categories }: ProductsListProps) {
  const [searchTerm, setSearchTerm] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState<string>('all');
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({
        reorderLevel: false,
    });
  const [expanded, setExpanded] = React.useState<ExpandedState>({});
  const [expandedGroups, setExpandedGroups] = React.useState<Set<string>>(new Set());
  
  const [allUoms, setAllUoms] = React.useState<UnitOfMeasure[]>([]);
  const [units, setUnits] = React.useState<Unit[]>([]);
  const router = useRouter();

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
  
  const processedData = React.useMemo(() => {
    const services = data.filter(p => p.type === 'Service');
    const consumables = data.filter(p => p.type === 'Consumables');
    const otherProducts = data.filter(p => p.type !== 'Consumables' && p.type !== 'Service');
    
    let serviceGroup: GroupedService[] = [];
    if (services.length > 0) {
        serviceGroup.push({
            isGroup: true,
            type: 'Service',
            id: 'group-services',
            category: 'Services',
            items: services,
            totalStockValue: 0
        });
    }

    const groupedConsumables = Object.values(consumables.reduce((acc, product) => {
        const category = product.category || 'Uncategorized';
        if (!acc[category]) {
            acc[category] = {
                isGroup: true,
                type: 'Consumables',
                id: `group-${category}`,
                category: category,
                items: [],
                totalStockValue: 0
            };
        }
        acc[category].items.push(product);
        acc[category].totalStockValue += product.stock * product.purchasePrice;
        return acc;
    }, {} as Record<string, GroupedConsumable>));
    
    let list: ListItem[] = [ ...serviceGroup, ...groupedConsumables, ...otherProducts ];

    if (typeFilter !== 'all') {
        list = list.filter(item => {
            const itemType = 'isGroup' in item ? item.type : item.type;
            if (typeFilter === 'Raw Material') {
                return itemType === 'Raw Material';
            }
             if (typeFilter === 'Consumables') {
                return itemType === 'Consumables';
            }
             if (typeFilter === 'Service') {
                return itemType === 'Service';
            }
            return itemType === typeFilter;
        });
    }

    if (searchTerm) {
        list = list.filter(item => {
            const name = 'isGroup' in item ? item.category : item.name;
            const searchMatches = name.toLowerCase().includes(searchTerm.toLowerCase()) 
                || ('items' in item && item.items.some(p => p.name.toLowerCase().includes(searchTerm.toLowerCase())));
            return searchMatches;
        });
    }

    return list;
  }, [data, searchTerm, typeFilter]);
  
  const toggleGroup = (groupId: string) => {
    setExpandedGroups(prev => {
        const newSet = new Set(prev);
        if (newSet.has(groupId)) {
            newSet.delete(groupId);
        } else {
            newSet.add(groupId);
        }
        return newSet;
    });
  };

  const columns: ColumnDef<ListItem>[] = React.useMemo(() => [
     {
        id: 'expander',
        header: () => null,
        cell: ({ row }) => {
            const item = row.original;
            if ('isGroup' in item) {
                 return (
                    <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); row.toggleExpanded(); }} className="h-6 w-6">
                        <ChevronRight className={cn("h-4 w-4 transition-transform", row.getIsExpanded() && "rotate-90")} />
                    </Button>
                )
            }
            return null;
        }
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
        cell: ({ row }) => {
            const item = row.original;
            if ('isGroup' in item) {
                return <div className="font-bold text-base pl-2">{item.category}</div>
            }
            return (
                <div className="flex items-center gap-4">
                    <div className="relative h-12 w-12 rounded-md overflow-hidden bg-muted">
                        {item.imageUrl ? (
                            <Image src={item.imageUrl} alt={item.name} fill className="object-cover" data-ai-hint="product image" />
                        ) : (
                            <div className="h-full w-full flex items-center justify-center">
                                <Package className="h-6 w-6 text-muted-foreground/50" />
                            </div>
                        )}
                    </div>
                    <div>
                        <Link href={`/purchase/products/${item.id}`} className="font-medium hover:underline text-primary">
                          {item.name}
                        </Link>
                        <div className="text-xs text-muted-foreground font-mono">{item.id}</div>
                    </div>
                </div>
            )
        }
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
        cell: ({ row }) => {
            const item = row.original;
             if ('isGroup' in item) {
                return <Badge variant="secondary">{item.type}</Badge>
            }
            return <Badge variant="secondary">{item.type}</Badge>
        }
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
             const item = row.original;
            if ('isGroup' in item) return null;
            
            const { parent: parentStockDisplay, child: childStockDisplay } = getEquivalentStock(item, allUoms, units);

            return (
                 <Badge variant="outline" className={cn("flex flex-col items-start h-auto", getStockColor(item.stock, item.reorderLevel))}>
                    <span>{Number.isInteger(item.stock) ? item.stock : item.stock.toFixed(2)} {item.unit}</span>
                     {parentStockDisplay && <span className="text-xs font-normal">({parentStockDisplay})</span>}
                     {childStockDisplay && <span className="text-xs font-normal">({childStockDisplay})</span>}
                </Badge>
            )
        }
    },
     {
        id: 'stockValue',
        header: 'Stock Value',
        cell: ({ row }) => {
            const item = row.original;
            const stockValue = 'isGroup' in item ? item.totalStockValue : item.stock * item.purchasePrice;
            return <div className="text-right font-mono font-semibold">{formatCurrency(stockValue)}</div>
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
        cell: ({ row }) => {
            const item = row.original;
            if ('isGroup' in item) return null;
            return (
                <div className="text-right font-mono">
                    <span>{formatCurrency(item.purchasePrice)}</span>
                </div>
            )
        }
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
        cell: ({ row }) => {
            const item = row.original;
            if ('isGroup' in item) return null;
            return <div className="text-right font-mono font-semibold">{formatCurrency(item.salesPrice)}</div>
        }
    },
    {
      id: 'actions',
      cell: () => (
          <div className="text-right">
              <Button variant="ghost" size="icon"><DotsHorizontalIcon className="h-4 w-4" /></Button>
          </div>
      )
    }
  ], [formatCurrency, units, allUoms]);
  
   const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 10,
  });

   const table = useReactTable({
    data: processedData,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    getExpandedRowModel: getExpandedRowModel(),
    onExpandedChange: setExpanded,
    getRowCanExpand: row => 'isGroup' in row.original,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      pagination,
      expanded,
    },
  });

  const totalStockValue = React.useMemo(() => {
    return data.reduce((total, product) => {
      return total + (product.stock * product.purchasePrice);
    }, 0);
  }, [data]);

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
                 <div className="flex items-center gap-4">
                    <div className="text-right">
                        <p className="text-sm font-semibold">Total Stock Value</p>
                        <p className="text-lg font-bold text-primary">{formatCurrency(totalStockValue)}</p>
                    </div>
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
                {processedData.map(item => (
                    'isGroup' in item ? (
                        <Card key={item.id} className="flex flex-col col-span-full overflow-hidden">
                           <button onClick={() => toggleGroup(item.id)} className="w-full text-left">
                                <div className="p-4 bg-muted/50 border-b flex justify-between items-center">
                                    <h3 className="font-semibold text-lg">{item.category} ({item.items.length} items)</h3>
                                    <div className="text-right">
                                        <p className="font-mono text-sm font-semibold">{formatCurrency(item.totalStockValue)}</p>
                                        <p className="text-xs text-muted-foreground">Stock Value</p>
                                    </div>
                                </div>
                            </button>
                            {expandedGroups.has(item.id) && (
                                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                                    {item.items.map(product => (
                                        <ProductCard key={product.id} product={product} formatCurrency={formatCurrency} onEdit={() => {}} onDelete={() => {}} units={units} allUoms={allUoms}/>
                                    ))}
                                </div>
                            )}
                        </Card>
                    ) : (
                        <ProductCard key={item.id} product={item} formatCurrency={formatCurrency} onEdit={() => {}} onDelete={() => {}} units={units} allUoms={allUoms} />
                    )
                ))}
                </div>
                {processedData.length === 0 && (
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
                              <React.Fragment key={row.id}>
                                <TableRow
                                    data-state={row.getIsSelected() && 'selected'}
                                    className={'isGroup' in row.original ? 'bg-muted/50 font-bold' : ''}
                                    onClick={(e) => {
                                        const item = row.original;
                                        if (!('isGroup' in item)) {
                                             if (!(e.target as HTMLElement).closest('button, a, [role="menu"]')) {
                                                router.push(`/purchase/products/${item.id}`);
                                            }
                                        }
                                    }}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                    <TableCell key={cell.id} className="py-1 p-2" onClick={(e) => {
                                        if (cell.column.id === 'expander') {
                                            e.stopPropagation();
                                            row.getToggleExpandedHandler()();
                                        }
                                    }}>
                                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </TableCell>
                                    ))}
                                </TableRow>
                                {row.getIsExpanded() && 'items' in row.original && (
                                    <TableRow className="bg-background hover:bg-background">
                                        <TableCell colSpan={columns.length} className="p-0">
                                            <div className="p-2 pl-12">
                                                <Table>
                                                    <TableBody>
                                                    {row.original.items.map(subItem => (
                                                        <TableRow key={subItem.id} className="hover:bg-muted/20">
                                                            <TableCell className="w-10"></TableCell>
                                                            <TableCell className="w-[400px]">
                                                                <div className="flex items-center gap-4">
                                                                    <div className="relative h-10 w-10 rounded-md overflow-hidden bg-muted/50">
                                                                        {subItem.imageUrl ? (
                                                                            <Image src={subItem.imageUrl} alt={subItem.name} fill className="object-cover" data-ai-hint="product image" />
                                                                        ) : (
                                                                            <div className="h-full w-full flex items-center justify-center">
                                                                                <Package className="h-5 w-5 text-muted-foreground/50" />
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                    <div>
                                                                        <Link href={`/purchase/products/${subItem.id}`} className="font-medium hover:underline text-primary text-xs">
                                                                          {subItem.name}
                                                                        </Link>
                                                                        <div className="text-xs text-muted-foreground font-mono">{subItem.id}</div>
                                                                    </div>
                                                                </div>
                                                            </TableCell>
                                                            <TableCell><Badge variant="secondary">{subItem.type}</Badge></TableCell>
                                                            <TableCell>
                                                                <Badge variant="outline" className={cn("flex flex-col items-start h-auto text-xs", getStockColor(subItem.stock, subItem.reorderLevel))}>
                                                                    <span>{Number.isInteger(subItem.stock) ? subItem.stock : subItem.stock.toFixed(2)} {subItem.unit}</span>
                                                                </Badge>
                                                            </TableCell>
                                                             <TableCell className="text-right font-mono text-xs">{formatCurrency(subItem.stock * subItem.purchasePrice)}</TableCell>
                                                             <TableCell>{formatCurrency(subItem.purchasePrice)}</TableCell>
                                                             <TableCell>{formatCurrency(subItem.salesPrice)}</TableCell>
                                                            <TableCell className="text-right"><Button variant="ghost" size="icon" className="h-6 w-6"><DotsHorizontalIcon className="h-4 w-4" /></Button></TableCell>
                                                        </TableRow>
                                                    ))}
                                                    </TableBody>
                                                </Table>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}
                              </React.Fragment>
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
