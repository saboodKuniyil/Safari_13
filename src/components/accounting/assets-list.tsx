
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
import type { Account, Vendor, FixedAsset } from '@/lib/db';
import { useModules } from '@/context/modules-context';
import { Badge } from '../ui/badge';
import { AddAssetDialog } from './add-asset-dialog';
import { runDepreciation } from '@/app/accounting/assets/actions';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface AssetsListProps {
  data: FixedAsset[];
  accounts: Account[];
  vendors: Vendor[];
}

export function AssetsList({ data, accounts, vendors }: AssetsListProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const { currency } = useModules();
  const { toast } = useToast();
  const [isDepreciating, setIsDepreciating] = React.useState(false);

  const handleRunDepreciation = async () => {
    setIsDepreciating(true);
    const today = format(new Date(), 'yyyy-MM-dd');
    const result = await runDepreciation(today);
    if (result.summary.length > 0) {
        toast({
            title: 'Depreciation Run Successful',
            description: (
                <div className="max-h-48 overflow-y-auto">
                    <ul className="list-disc pl-5">
                        {result.summary.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                </div>
            )
        });
    } else {
         toast({ title: 'Depreciation Run', description: result.message });
    }
    setIsDepreciating(false);
  };

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const columns: ColumnDef<FixedAsset>[] = React.useMemo(() => [
    {
      accessorKey: 'name',
      header: 'Asset Name',
      cell: ({ row }) => <div className="font-medium">{row.original.name} <br/> <span className="text-xs text-muted-foreground">{row.original.id}</span></div>,
    },
    {
        accessorKey: 'assetAccountId',
        header: 'Asset Account',
        cell: ({ row }) => {
            const account = accounts.find(a => a.id === row.original.assetAccountId);
            return <Badge variant="outline">{account?.name || row.original.assetAccountId}</Badge>;
        }
    },
    {
        accessorKey: 'purchaseDate',
        header: 'Purchase Date'
    },
    {
      accessorKey: 'purchaseCost',
      header: 'Purchase Cost',
      cell: ({ row }) => <div className="text-right font-mono">{formatCurrency(row.original.purchaseCost)}</div>,
    },
    {
        accessorKey: 'usefulLife',
        header: 'Useful Life',
        cell: ({ row }) => <div className="text-center">{row.original.usefulLife} yrs</div>
    },
    {
      accessorKey: 'accumulatedDepreciation',
      header: 'Accum. Dep.',
      cell: ({ row }) => <div className="text-right font-mono">{formatCurrency(row.original.accumulatedDepreciation)}</div>,
    },
     {
      accessorKey: 'bookValue',
      header: 'Book Value',
      cell: ({ row }) => <div className="text-right font-mono font-semibold">{formatCurrency(row.original.bookValue)}</div>,
    },
  ], [formatCurrency, accounts]);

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
    <Card>
        <CardHeader>
            <div className="flex justify-between items-center">
                <div>
                    <CardTitle>Fixed Asset Register</CardTitle>
                    <CardDescription>A list of all fixed assets and their book values.</CardDescription>
                </div>
                <div className="flex gap-2">
                    <AddAssetDialog accounts={accounts} vendors={vendors} />
                    <Button onClick={handleRunDepreciation} disabled={isDepreciating}>
                        {isDepreciating ? 'Running...' : 'Run Depreciation'}
                    </Button>
                </div>
            </div>
        </CardHeader>
        <CardContent>
             <div className="w-full">
                <div className="flex items-center justify-between py-4">
                  <Input
                    placeholder="Filter by asset name..."
                    value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
                    onChange={(event) => table.getColumn('name')?.setFilterValue(event.target.value)}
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
                            No fixed assets found.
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
  );
}
