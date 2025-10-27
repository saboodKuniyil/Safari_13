

'use client';

import * as React from 'react';
import {
  CaretSortIcon,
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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { useModules } from '@/context/modules-context';
import { Badge } from '../ui/badge';
import type { Bill, Vendor, Product, PurchaseOrder, Account, GoodsReceivedNote } from '@/lib/db';
import { AddBillDialog } from './add-bill-dialog';
import { DotsHorizontalIcon } from '@radix-ui/react-icons';
import { PlusCircle, Receipt, Truck } from 'lucide-react';
import Link from 'next/link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';
import { EditBillDialog } from './edit-bill-dialog';
import { DeleteBillDialog } from './delete-bill-dialog';
import { useRouter } from 'next/navigation';
import { getGoodsReceivedNotes } from '@/lib/db';

const statusColors: Record<Bill['status'], string> = {
  draft: 'bg-gray-500/20 text-gray-700 dark:text-gray-300',
  open: 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
  'partially-paid': 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300',
  paid: 'bg-green-500/20 text-green-700 dark:text-green-300',
  void: 'bg-red-500/20 text-red-700 dark:text-red-300',
  verified: 'bg-teal-500/20 text-teal-700 dark:text-teal-300',
  'pending-verification': 'bg-orange-500/20 text-orange-700 dark:text-orange-300',
  'partially-received': 'bg-amber-500/20 text-amber-700 dark:text-amber-300',
};

interface BillsListProps {
  bills: Bill[];
  vendors: Vendor[];
  products: Product[];
  purchaseOrders: PurchaseOrder[];
  accounts: Account[];
}

export function BillsList({ bills, vendors, products, purchaseOrders, accounts }: BillsListProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [selectedBill, setSelectedBill] = React.useState<Bill | null>(null);
  const router = useRouter();
  const [grns, setGrns] = React.useState<GoodsReceivedNote[]>([]);
  
  const { currency } = useModules();

  React.useEffect(() => {
    getGoodsReceivedNotes().then(setGrns);
  }, []);

  const handleEdit = (bill: Bill) => {
    setSelectedBill(bill);
    setIsEditDialogOpen(true);
  };

  const handleDelete = (bill: Bill) => {
    setSelectedBill(bill);
    setIsDeleteDialogOpen(true);
  };

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const columns: ColumnDef<Bill>[] = React.useMemo(() => [
    {
      accessorKey: 'id',
      header: 'Bill #',
      cell: ({ row }) => (
        <Link href={`/purchase/bills/${row.original.id}`} className="font-medium hover:underline text-primary">
          {row.original.id}
        </Link>
      ),
    },
    {
      accessorKey: 'vendorId',
      header: 'Vendor',
      cell: ({ row }) => {
        const vendor = vendors.find(v => v.id === row.original.vendorId);
        return vendor?.name || row.original.vendorId;
      }
    },
    {
      accessorKey: 'billDate',
      header: 'Bill Date',
    },
     {
      accessorKey: 'dueDate',
      header: 'Due Date',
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
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Total Amount
            <CaretSortIcon className="ml-2 h-4 w-4" />
          </Button>
        </div>
      ),
      cell: ({ row }) => <div className="text-right font-medium">{formatCurrency(row.original.totalAmount)}</div>
    },
    {
        id: 'actions',
        cell: ({ row }) => {
          const bill = row.original;
          const hasGrn = grns.some(grn => grn.billId === bill.id);
          let primaryAction;
          if (bill.status === 'pending-verification' || bill.status === 'partially-received') {
            primaryAction = (
              <Button asChild size="sm">
                <Link href={`/store/receipts/new?billId=${bill.id}`}>
                  <Truck className="mr-2 h-4 w-4" /> Create GRN
                </Link>
              </Button>
            );
          } else if (bill.status === 'verified' || bill.status === 'open' || bill.status === 'partially-paid') {
            primaryAction = (
              <Button asChild size="sm">
                <Link href={`/purchase/payment/new?vendorId=${bill.vendorId}&billId=${bill.id}&amount=${bill.totalAmount}`}>
                  <Receipt className="mr-2 h-4 w-4" /> Record Payment
                </Link>
              </Button>
            );
          }

          return (
            <div className="text-right flex items-center justify-end gap-2">
              {primaryAction}
              <DropdownMenu>
                <DropdownMenuTrigger className={cn(buttonVariants({ variant: "ghost" }), "h-8 w-8 p-0")}>
                  <span className="sr-only">Open menu</span>
                  <DotsHorizontalIcon className="h-4 w-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                  <DropdownMenuItem asChild><Link href={`/purchase/bills/${bill.id}`}>View Bill</Link></DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleEdit(bill)} disabled={hasGrn}>Edit Bill</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-red-600" onClick={() => handleDelete(bill)} disabled={hasGrn}>Delete Bill</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        }
    }
  ], [formatCurrency, vendors, grns]);

  const table = useReactTable({
    data: bills,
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
                  <CardTitle>Vendor Bills</CardTitle>
                  <CardDescription>A list of all bills received from vendors.</CardDescription>
              </div>
              <div className="flex gap-2">
                  <Button asChild>
                      <Link href="/purchase/bills/new">
                          <PlusCircle className="mr-2 h-4 w-4" />
                          Create Manual Bill
                      </Link>
                  </Button>
                  <AddBillDialog vendors={vendors} products={products} purchaseOrders={purchaseOrders} accounts={accounts} />
              </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="w-full">
            <div className="flex items-center justify-between py-4">
                <Input
                    placeholder="Filter by bill number..."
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
                      <TableRow 
                        key={row.id}
                        className="cursor-pointer"
                        onClick={() => router.push(`/purchase/bills/${row.original.id}`)}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell 
                            key={cell.id}
                            onClick={(e) => {
                              if ((e.target as HTMLElement).closest('a, button, [role="menu"]')) {
                                e.stopPropagation();
                              }
                            }}
                          >
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={columns.length} className="h-24 text-center">
                        No bills found.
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
       {selectedBill && (
        <>
          <EditBillDialog 
            isOpen={isEditDialogOpen}
            setIsOpen={setIsEditDialogOpen}
            bill={selectedBill}
            vendors={vendors}
            products={products}
          />
          <DeleteBillDialog 
            isOpen={isDeleteDialogOpen} 
            setIsOpen={setIsDeleteDialogOpen} 
            bill={selectedBill} 
          />
        </>
      )}
    </>
  );
}
