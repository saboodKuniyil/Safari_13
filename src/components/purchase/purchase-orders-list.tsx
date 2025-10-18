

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
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';

import { Button } from '@/components/ui/button';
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
import { useModules } from '@/context/modules-context';
import { Badge } from '../ui/badge';
import type { PurchaseOrder, Vendor, Product } from '@/lib/db';
import { AddPurchaseOrderDialog } from './add-purchase-order-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { EditPurchaseOrderDialog } from './edit-purchase-order-dialog';
import { DeletePurchaseOrderDialog } from './delete-purchase-order-dialog';
import Link from 'next/link';

interface PurchaseOrdersListProps {
  data: PurchaseOrder[];
  vendors: Vendor[];
  products: Product[];
}

const statusColors: Record<PurchaseOrder['status'], string> = {
  draft: 'bg-gray-500/20 text-gray-700 dark:text-gray-300',
  approved: 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300',
  ordered: 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
  'partially-received': 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300',
  received: 'bg-green-500/20 text-green-700 dark:text-green-300',
  canceled: 'bg-red-500/20 text-red-700 dark:text-red-300',
};

export function PurchaseOrdersList({ data, vendors, products }: PurchaseOrdersListProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const { currency } = useModules();

  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [selectedOrder, setSelectedOrder] = React.useState<PurchaseOrder | null>(null);

  const handleEdit = (order: PurchaseOrder) => {
    setSelectedOrder(order);
    setIsEditDialogOpen(true);
  };

  const handleDelete = (order: PurchaseOrder) => {
    setSelectedOrder(order);
    setIsDeleteDialogOpen(true);
  };

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const columns: ColumnDef<PurchaseOrder>[] = React.useMemo(() => [
    {
      accessorKey: 'id',
      header: 'PO Number',
       cell: ({ row }) => (
        <Link href={`/purchase/orders/${row.original.id}`} className="font-medium hover:underline text-primary">
          {row.original.id}
        </Link>
      ),
    },
    {
      accessorKey: 'vendorId',
      header: 'Vendor',
      cell: ({ row }) => {
        const vendor = vendors.find(v => v.id === row.original.vendorId);
        return vendor?.displayName || vendor?.name || row.original.vendorId;
      }
    },
    {
      accessorKey: 'orderDate',
      header: 'Order Date',
    },
     {
      accessorKey: 'expectedDeliveryDate',
      header: 'Expected Delivery',
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant="outline" className={`capitalize border-0 ${statusColors[row.original.status]}`}>
          {row.original.status.replace('-', ' ')}
        </Badge>
      ),
    },
    {
      accessorKey: 'totalAmount',
      header: ({ column }) => (
        <div className="text-right">
          <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
            Total Amount
            <CaretSortIcon className="ml-2 h-4 w-4" />
          </Button>
        </div>
      ),
      cell: ({ row }) => <div className="text-right font-medium">{formatCurrency(row.original.totalAmount)}</div>,
    },
    {
        id: 'actions',
        cell: ({ row }) => (
          <div className="text-right">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0">
                  <span className="sr-only">Open menu</span>
                  <DotsHorizontalIcon className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => handleEdit(row.original)}>Edit Order</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => handleDelete(row.original)} className="text-red-600">Delete Order</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
    }
  ], [formatCurrency, vendors]);

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      sorting,
      columnFilters,
    },
  });

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
              <div>
                  <CardTitle>Orders</CardTitle>
                  <CardDescription>A list of all purchase orders.</CardDescription>
              </div>
              <AddPurchaseOrderDialog vendors={vendors} products={products} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="w-full">
             <div className="flex items-center justify-between py-4">
                <Input
                    placeholder="Filter by PO number..."
                    value={(table.getColumn('id')?.getFilterValue() as string) ?? ''}
                    onChange={(event) => table.getColumn('id')?.setFilterValue(event.target.value)}
                    className="max-w-sm"
                  />
              </div>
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
                        No purchase orders found.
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
          </div>
        </CardContent>
      </Card>
      {selectedOrder && (
        <>
          <EditPurchaseOrderDialog 
            isOpen={isEditDialogOpen}
            setIsOpen={setIsEditDialogOpen}
            orderToEdit={selectedOrder}
            vendors={vendors}
            products={products}
          />
          <DeletePurchaseOrderDialog 
            isOpen={isDeleteDialogOpen}
            setIsOpen={setIsDeleteDialogOpen}
            orderToDelete={selectedOrder}
          />
        </>
      )}
    </>
  );
}
