

'use client';

import * as React from 'react';
import { CaretSortIcon, ChevronDownIcon, DotsHorizontalIcon } from '@radix-ui/react-icons';
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';

import { Button, buttonVariants } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { useModules } from '@/context/modules-context';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { Badge } from '../ui/badge';
import type { Invoice, SalesOrder, Product } from '@/lib/db';
import { CreateInvoiceDialog } from './create-invoice-dialog';
import { PlusCircle } from 'lucide-react';
import { DeleteInvoiceDialog } from './delete-invoice-dialog';
import { EditInvoiceDialog } from './edit-invoice-dialog';

interface InvoicesListProps {
  data: Invoice[];
  salesOrders: SalesOrder[];
  products: Product[];
}

const statusColors: Record<Invoice['status'], string> = {
    draft: 'bg-gray-500/20 text-gray-700 dark:text-gray-300',
    sent: 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
    paid: 'bg-green-500/20 text-green-700 dark:text-green-300',
    overdue: 'bg-red-500/20 text-red-700 dark:text-red-300',
    'partially-paid': 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300',
};

export function InvoicesList({ data, salesOrders, products }: InvoicesListProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [selectedInvoice, setSelectedInvoice] = React.useState<Invoice | null>(null);

  const { currency } = useModules();

  const totalInvoicesValue = React.useMemo(() => data.reduce((acc, inv) => acc + inv.totalAmount, 0), [data]);

  const handleEdit = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setIsEditDialogOpen(true);
  };

  const handleDelete = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setIsDeleteDialogOpen(true);
  };

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const columns: ColumnDef<Invoice>[] = React.useMemo(() => [
    {
      accessorKey: 'id',
      header: 'Invoice ID',
      cell: ({ row }) => (
         <Link href={`/sales/invoices/${row.original.id}`} className="font-medium hover:underline text-primary">
          {row.original.id}
        </Link>
      ),
    },
    {
      accessorKey: 'title',
      header: 'Title',
       cell: ({ row }) => (
         <Link href={`/sales/invoices/${row.original.id}`} className="font-medium hover:underline">
          {row.original.title}
        </Link>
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
      accessorKey: 'totalAmount',
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
          Amount
          <CaretSortIcon className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <div className="font-medium text-right">{formatCurrency(row.getValue('totalAmount'))}</div>,
    },
    {
      accessorKey: 'invoiceDate',
      header: 'Invoice Date',
    },
    {
      accessorKey: 'dueDate',
      header: 'Due Date',
    },
    {
      accessorKey: 'salesOrderId',
      header: 'Sales Order ID',
      cell: ({ row }) => (
        row.original.salesOrderId ? (
        <Link href={`/sales/sales-orders/${row.original.salesOrderId}`} className="font-medium hover:underline text-primary">
          {row.original.salesOrderId}
        </Link>
        ) : <span className="text-muted-foreground">N/A</span>
      ),
    },
    {
      id: 'actions',
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger className={cn(buttonVariants({ variant: "ghost" }), "h-8 w-8 p-0")}>
            <span className="sr-only">Open menu</span>
            <DotsHorizontalIcon className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem asChild><Link href={`/sales/invoices/${row.original.id}`}>View Invoice</Link></DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleEdit(row.original)}>Edit Invoice</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-red-600" onClick={() => handleDelete(row.original)}>Delete Invoice</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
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
    state: { sorting, columnFilters },
  });

  return (
    <>
    <Card>
       <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle>Invoices</CardTitle>
                <CardDescription>A list of all invoices issued to customers.</CardDescription>
            </div>
             <div className="text-right">
                <p className="text-sm text-muted-foreground">Total Invoiced Amount</p>
                <p className="text-2xl font-bold">{formatCurrency(totalInvoicesValue)}</p>
            </div>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="w-full">
          <div className="flex items-center justify-between py-2">
            <Input
              placeholder="Filter by title..."
              value={(table.getColumn('title')?.getFilterValue() as string) ?? ''}
              onChange={(event) => table.getColumn('title')?.setFilterValue(event.target.value)}
              className="max-w-sm h-8"
            />
            <div className="flex gap-2">
                 <Button asChild>
                    <Link href="/sales/invoices/new">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Create Manual Invoice
                    </Link>
                </Button>
                <CreateInvoiceDialog salesOrders={salesOrders} />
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
                    <TableRow key={row.id}>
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
                      No invoices found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="flex items-center justify-end space-x-2 py-2">
            <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
              Previous
            </Button>
            <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
              Next
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
    {selectedInvoice && (
      <>
        <EditInvoiceDialog 
          isOpen={isEditDialogOpen}
          setIsOpen={setIsEditDialogOpen}
          invoice={selectedInvoice}
          products={products}
        />
        <DeleteInvoiceDialog 
          isOpen={isDeleteDialogOpen}
          setIsOpen={setIsDeleteDialogOpen}
          invoice={selectedInvoice}
        />
      </>
    )}
    </>
  );
}
