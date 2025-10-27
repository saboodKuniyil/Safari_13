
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
import Link from 'next/link';
import type { Despatch, Task, Product, Project } from '@/lib/db';
import { AddDespatchDialog } from './add-despatch-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { EditDespatchDialog } from './edit-despatch-dialog';
import { DeleteDespatchDialog } from './delete-despatch-dialog';

interface DespatchesListProps {
  data: Despatch[];
  tasks: Task[];
  products: Product[];
  projects: Project[];
}

export function DespatchesList({ data, tasks, products, projects }: DespatchesListProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [selectedDespatch, setSelectedDespatch] = React.useState<Despatch | null>(null);

  const { currency } = useModules();

  const handleEdit = (despatch: Despatch) => {
    setSelectedDespatch(despatch);
    setIsEditDialogOpen(true);
  };

  const handleDelete = (despatch: Despatch) => {
    setSelectedDespatch(despatch);
    setIsDeleteDialogOpen(true);
  };

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const columns: ColumnDef<Despatch>[] = React.useMemo(() => [
    {
      accessorKey: 'id',
      header: 'Despatch ID',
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
      accessorKey: 'despatchDate',
      header: 'Despatch Date'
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
      cell: ({ row }) => <div>{formatCurrency(row.getValue('totalCost'))}</div>
    },
    {
      accessorKey: 'notes',
      header: 'Notes',
      cell: ({ row }) => <div className="max-w-xs truncate">{row.original.notes}</div>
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
                <DropdownMenuItem onClick={() => handleEdit(row.original)}>Edit Despatch</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => handleDelete(row.original)} className="text-red-600">Delete Despatch</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
        </div>
      ),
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
    <>
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
            <div>
                 <CardTitle>Material Despatches</CardTitle>
                <CardDescription>A log of all materials despatched from the store for jobs.</CardDescription>
            </div>
             <AddDespatchDialog tasks={tasks} products={products} projects={projects} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="w-full">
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
                      No despatches found.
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
    {selectedDespatch && (
        <>
            <EditDespatchDialog
                isOpen={isEditDialogOpen}
                setIsOpen={setIsEditDialogOpen}
                despatch={selectedDespatch}
                tasks={tasks}
                products={products}
                projects={projects}
            />
            <DeleteDespatchDialog
                isOpen={isDeleteDialogOpen}
                setIsOpen={setIsDeleteDialogOpen}
                despatch={selectedDespatch}
            />
        </>
    )}
    </>
  );
}
