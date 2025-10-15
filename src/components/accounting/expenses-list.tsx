
'use client';

import * as React from 'react';
import {
  CaretSortIcon,
  DotsHorizontalIcon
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
import Link from 'next/link';
import type { Expense, Task, Project, Account, Vendor } from '@/lib/db';
import { AddExpenseDialog } from './add-expense-dialog';
import { Input } from '../ui/input';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuItem, DropdownMenuSeparator } from '../ui/dropdown-menu';
import { EditExpenseDialog } from './edit-expense-dialog';
import { DeleteExpenseDialog } from './delete-expense-dialog';

interface ExpensesListProps {
  data: Expense[];
  tasks: Task[];
  projects: Project[];
  accounts: Account[];
  vendors: Vendor[];
  expenseType: 'direct' | 'indirect';
  title: string;
  description: string;
}

export function ExpensesList({ data, tasks, projects, accounts, vendors, expenseType, title, description }: ExpensesListProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [selectedExpense, setSelectedExpense] = React.useState<Expense | null>(null);
  
  const { currency } = useModules();

  const handleEdit = (expense: Expense) => {
    setSelectedExpense(expense);
    setIsEditDialogOpen(true);
  };

  const handleDelete = (expense: Expense) => {
    setSelectedExpense(expense);
    setIsDeleteDialogOpen(true);
  };


  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const columns: ColumnDef<Expense>[] = React.useMemo(() => {
    const baseColumns: ColumnDef<Expense>[] = [
      {
        accessorKey: 'id',
        header: 'Expense ID',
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
            <div className="text-right">
              <Button
                variant="ghost"
                onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              >
                Amount
                <CaretSortIcon className="ml-2 h-4 w-4" />
              </Button>
            </div>
        ),
        cell: ({ row }) => <div className="text-right">{formatCurrency(row.getValue('amount'))}</div>,
      },
      {
        id: 'actions',
        cell: ({ row }) => {
          const expense = row.original;
          return (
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
                  <DropdownMenuItem onClick={() => handleEdit(expense)}>Edit Expense</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => handleDelete(expense)} className="text-red-600">Delete Expense</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ];

    if (expenseType === 'direct') {
      baseColumns.splice(1, 0, {
        accessorKey: 'taskId',
        header: 'Task / Job',
        cell: ({ row }) => {
            const task = tasks.find(t => t.id === row.original.taskId);
            return task ? (
              <Link href={`/project-management/tasks/${row.original.taskId}`} className="font-medium hover:underline text-primary">
                  {task.title ?? row.original.taskId}
              </Link>
            ) : <span className="text-muted-foreground">N/A</span>
        }
      });
    }

    return baseColumns;
  }, [formatCurrency, tasks, expenseType]);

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
          <div className="flex justify-between items-start">
              <div>
                  <CardTitle>{title}</CardTitle>
                  <CardDescription>{description}</CardDescription>
              </div>
              <AddExpenseDialog tasks={tasks} projects={projects} accounts={accounts} vendors={vendors} initialExpenseType={expenseType} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="w-full">
            <div className="flex items-center justify-between py-4">
                <Input
                    placeholder="Filter by description..."
                    value={(table.getColumn('description')?.getFilterValue() as string) ?? ''}
                    onChange={(event) => table.getColumn('description')?.setFilterValue(event.target.value)}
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
      {selectedExpense && (
        <>
          <EditExpenseDialog 
            isOpen={isEditDialogOpen}
            setIsOpen={setIsEditDialogOpen}
            expense={selectedExpense}
            tasks={tasks} 
            projects={projects} 
            accounts={accounts} 
            vendors={vendors}
          />
          <DeleteExpenseDialog 
            isOpen={isDeleteDialogOpen}
            setIsOpen={setIsDeleteDialogOpen}
            expense={selectedExpense}
          />
        </>
      )}
    </>
  );
}
