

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
import { useModules } from '@/context/modules-context';
import type { GoodsReceivedNote, Bill } from '@/lib/db';
import Link from 'next/link';
import { PlusCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface GoodsReceivedListProps {
  data: GoodsReceivedNote[];
  bills: Bill[];
}

export function GoodsReceivedList({ data, bills }: GoodsReceivedListProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const router = useRouter();

  const { currency } = useModules();

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const columns: ColumnDef<GoodsReceivedNote>[] = React.useMemo(() => [
    {
      accessorKey: 'id',
      header: 'GRN #',
      cell: ({ row }) => (
        <Link href={`/store/receipts/${row.original.id}`} className="font-medium hover:underline text-primary">
          {row.original.id}
        </Link>
      ),
    },
    {
      accessorKey: 'grnDate',
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Date
          <CaretSortIcon className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <div>{row.original.grnDate}</div>,
    },
    {
      accessorKey: 'billId',
      header: 'Bill #',
      cell: ({ row }) => (
        <Link href={`/purchase/bills/${row.original.billId}`} className="font-medium hover:underline text-primary">
          {row.original.billId}
        </Link>
      ),
    },
    {
      id: 'itemsSummary',
      header: 'Items Summary',
      cell: ({ row }) => {
        const totalItems = row.original.items.length;
        const totalQty = row.original.items.reduce((sum, item) => sum + item.receivedQuantity, 0);
        return (
          <div>{totalItems} item(s), {totalQty} total units</div>
        )
      }
    }
  ], []);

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
    <div className="w-full">
      <div className="flex items-center justify-between py-4">
        <Input
          placeholder="Filter by GRN or Bill number..."
          value={(table.getColumn('id')?.getFilterValue() as string) ?? ''}
          onChange={(event) => {
            const value = event.target.value;
            table.getColumn('id')?.setFilterValue(value);
            table.getColumn('billId')?.setFilterValue(value);
          }}
          className="max-w-sm"
        />
        <Button asChild>
            <Link href="/store/receipts/new">
                <PlusCircle className="mr-2 h-4 w-4" />
                New GRN
            </Link>
        </Button>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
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
                  onClick={() => router.push(`/store/receipts/${row.original.id}`)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
                  No Goods Received Notes found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-end space-x-2 py-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
