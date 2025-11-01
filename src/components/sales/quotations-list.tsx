
'use client';

import * as React from 'react';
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import type { Product, Project } from '../purchase/products-list';
import { useModules } from '@/context/modules-context';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import type { Estimation, EstimationItem, Quotation } from '@/lib/db';
import { Badge } from '../ui/badge';
import { CreateQuotationDialog } from './create-quotation-dialog';
import { PlusCircle } from 'lucide-react';
import { DeleteQuotationDialog } from './delete-quotation-dialog';
import { EditQuotationDialog } from './edit-quotation-dialog';
import { getCustomers } from '@/lib/db';
import type { Customer } from '@/lib/db';

interface QuotationsListProps {
  data: Quotation[];
  estimations: Estimation[];
  products: Product[];
}

const statusColors: Record<Quotation['status'], string> = {
    draft: 'bg-gray-500/20 text-gray-700 dark:text-gray-300',
    sent: 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
    approved: 'bg-green-500/20 text-green-700 dark:text-green-300',
    rejected: 'bg-red-500/20 text-red-700 dark:text-red-300',
    converted: 'bg-purple-500/20 text-purple-700 dark:text-purple-300',
};

export function QuotationsList({ data, estimations, products }: QuotationsListProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [selectedQuotation, setSelectedQuotation] = React.useState<Quotation | null>(null);
  const [customers, setCustomers] = React.useState<Customer[]>([]);

  const { currency } = useModules();
  
  React.useEffect(() => {
    getCustomers().then(setCustomers);
  }, []);
  
  const totalQuotationsValue = React.useMemo(() => data.reduce((acc, q) => acc + q.totalCost, 0), [data]);

  const handleEdit = (quotation: Quotation) => {
    setSelectedQuotation(quotation);
    setIsEditDialogOpen(true);
  };
  
  const handleDelete = (quotation: Quotation) => {
    setSelectedQuotation(quotation);
    setIsDeleteDialogOpen(true);
  };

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
    }).format(amount);
  }, [currency]);

  const columns: ColumnDef<Quotation>[] = React.useMemo(() => [
  {
    accessorKey: 'id',
    header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          ID
          <CaretSortIcon className="ml-2 h-4 w-4" />
        </Button>
    ),
    cell: ({ row }) => (
      <Link href={`/sales/quotations/${row.original.id}`} className="font-medium hover:underline text-primary">
          {row.getValue('id')}
      </Link>
    ),
  },
  {
    accessorKey: 'title',
    header: 'Title',
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <Link href={`/sales/quotations/${row.original.id}`} className="font-medium hover:underline">
            {row.getValue('title')}
        </Link>
        {row.original.estimationId !== 'N/A' ? (
          <Badge variant="secondary" className="font-normal">From Estimation</Badge>
        ) : (
          <Badge variant="outline" className="font-normal border-gray-300 dark:border-gray-700 text-muted-foreground">Manual</Badge>
        )}
      </div>
    ),
  },
   {
    accessorKey: 'customer',
    header: 'Customer',
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => <Badge variant="outline" className={`capitalize border-0 ${statusColors[row.original.status]}`}>{row.original.status}</Badge>,
  },
  {
    accessorKey: 'totalCost',
    header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Total Cost
          <CaretSortIcon className="ml-2 h-4 w-4" />
        </Button>
    ),
    cell: ({ row }) => <div className="text-right">{formatCurrency(row.getValue('totalCost'))}</div>,
  },
  {
    accessorKey: 'createdDate',
    header: 'Date',
    cell: ({ row }) => <div>{row.getValue('createdDate')}</div>,
  },
  {
    id: 'actions',
    enableHiding: false,
    cell: ({ row }) => {
      const quotation = row.original;

      return (
        <DropdownMenu>
          <DropdownMenuTrigger className={cn(buttonVariants({ variant: "ghost" }), "h-8 w-8 p-0")}>
            <span className="sr-only">Open menu</span>
            <DotsHorizontalIcon className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem asChild>
                <Link href={`/sales/quotations/${quotation.id}`}>View Quotation</Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleEdit(quotation)}>Edit Quotation</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-red-600" onClick={() => handleDelete(quotation)}>
                Delete Quotation
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
], [formatCurrency]);

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  });

  return (
    <>
    <Card>
      <CardHeader className="p-2">
        <div className="flex justify-between items-start">
            <div>
                 <CardTitle>All Quotations</CardTitle>
                <CardDescription>A list of all sales quotations.</CardDescription>
            </div>
             <div className="text-right">
                <p className="text-sm text-muted-foreground">Total Value</p>
                <p className="text-2xl font-bold">{formatCurrency(totalQuotationsValue)}</p>
            </div>
        </div>
      </CardHeader>
      <CardContent className="p-2 pt-0">
        <div className="w-full">
          <div className="flex items-center justify-between py-2">
            <Input
              placeholder="Filter quotations by title..."
              value={(table.getColumn('title')?.getFilterValue() as string) ?? ''}
              onChange={(event) => table.getColumn('title')?.setFilterValue(event.target.value)}
              className="max-w-sm h-8"
            />
            <div className="flex space-x-2">
              <Button asChild>
                  <Link href="/sales/quotations/new">
                      <PlusCircle className="mr-2 h-4 w-4" />
                      Create Quotation
                  </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="ml-auto h-8">
                    Columns <ChevronDownIcon className="ml-2 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {table.getAllColumns().filter((column) => column.getCanHide()).map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      className="capitalize"
                      checked={column.getIsVisible()}
                      onCheckedChange={(value) => column.toggleVisibility(!!value)}
                    >
                      {column.id}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id} className="p-2">
                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id} data-state={row.getIsSelected() && 'selected'}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className="p-2">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="h-24 text-center">
                      No quotations found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="flex items-center justify-end space-x-2 py-2">
            <div className="flex-1 text-sm text-muted-foreground">
              {table.getFilteredRowModel().rows.length} row(s)
            </div>
            <div className="space-x-2">
              <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
                Previous
              </Button>
              <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
                Next
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
    {selectedQuotation && (
      <DeleteQuotationDialog
        isOpen={isDeleteDialogOpen}
        setIsOpen={setIsDeleteDialogOpen}
        quotation={selectedQuotation}
      />
    )}
    {selectedQuotation && (
        <EditQuotationDialog
            isOpen={isEditDialogOpen}
            setIsOpen={setIsEditDialogOpen}
            quotation={selectedQuotation}
            products={products}
            customers={customers}
        />
    )}
    </>
  );
}
