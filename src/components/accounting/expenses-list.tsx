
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
import { cn } from '@/lib/utils';
import Link from 'next/link';
import type { Expense, Task, Project } from '@/lib/db';
import { AddExpenseDialog } from './add-expense-dialog';

interface ExpensesListProps {
  data: Expense[];
  tasks: Task[];
  projects: Project[];
}

export function ExpensesList({ data, tasks, projects }: ExpensesListProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  
  const { currency } = useModules();

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const columns: ColumnDef<Expense>[] = React.useMemo(() => [
    {
      accessorKey: 'id',
      header: 'Expense ID',
    },
    {
      accessorKey: 'taskId',
      header: 'Task / Job',
      cell: ({ row }) => {
          const task = tasks.find(t => t.id === row.original.taskId);
          return (
            <Link href={`/project-management/tasks/${row.original.taskId}`} className="font-medium hover:underline text-primary">
                {task?.title ?? row.original.taskId}
            </Link>
          )
      }
    },
    {
        accessorKey: 'description',
        header: 'Description',
    },
    {
      accessorKey: 'date',
      header: 'Date'
    },
    {
      accessorKey: 'amount',
      header: ({ column }) => (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Amount
            <CaretSortIcon className="ml-2 h-4 w-4" />
          </Button>
      ),
      cell: ({ row }) => <div className="text-right">{formatCurrency(row.getValue('amount'))}</div>,
    },
  ], [formatCurrency, tasks]);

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
        <CardTitle>Recorded Expenses</CardTitle>
        <CardDescription>A log of all miscellaneous expenses recorded for jobs.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="w-full">
          <div className="flex items-center justify-end py-4">
            <AddExpenseDialog tasks={tasks} projects={projects} />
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
                      No expenses found.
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
