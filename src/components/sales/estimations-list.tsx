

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
import { DeleteEstimationDialog } from './delete-estimation-dialog';
import type { EstimationItem, Customer, Estimation } from '@/lib/db';
import { PlusCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { CreateTasksFromEstimationDialog } from './create-tasks-from-estimation-dialog';
import { Badge } from '../ui/badge';


interface EstimationsListProps {
  data: Estimation[];
  products: Product[];
  customers: Customer[];
  projects: Project[];
}

const statusColors: Record<Estimation['status'], string> = {
    draft: 'bg-gray-500/20 text-gray-700 dark:text-gray-300',
    approved: 'bg-green-500/20 text-green-700 dark:text-green-300',
    converted: 'bg-purple-500/20 text-purple-700 dark:text-purple-300',
    sent: 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
    rejected: 'bg-red-500/20 text-red-700 dark:text-red-300',
};


export function EstimationsList({ data, products, customers, projects }: EstimationsListProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [isCreateTasksDialogOpen, setIsCreateTasksDialogOpen] = React.useState(false);
  const [selectedEstimation, setSelectedEstimation] = React.useState<Estimation | null>(null);
  const router = useRouter();

  const { currency } = useModules();

  const handleDelete = (estimation: Estimation) => {
    setSelectedEstimation(estimation);
    setIsDeleteDialogOpen(true);
  };
  
  const handleCreateTasks = (estimation: Estimation) => {
    setSelectedEstimation(estimation);
    setIsCreateTasksDialogOpen(true);
  }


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

  const columns: ColumnDef<Estimation>[] = React.useMemo(() => [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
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
      <Link href={`/sales/estimations/${row.original.id}`} className="font-medium hover:underline">
          {row.getValue('id')}
      </Link>
    ),
  },
  {
    accessorKey: 'estimationName',
    header: 'Estimation Name',
    cell: ({ row }) => (
       <Link href={`/sales/estimations/${row.original.id}`} className="font-medium hover:underline">
          {row.original.estimationName || row.original.title}
      </Link>
    ),
  },
   {
    accessorKey: 'customerName',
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
    accessorKey: 'estimationDate',
    header: 'Date',
    cell: ({ row }) => <div>{row.getValue('estimationDate')}</div>,
  },
  {
    id: 'actions',
    enableHiding: false,
    cell: ({ row }) => {
      const estimation = row.original;

      return (
        <DropdownMenu>
          <DropdownMenuTrigger className={cn(buttonVariants({ variant: "ghost" }), "h-8 w-8 p-0")}>
            <span className="sr-only">Open menu</span>
            <DotsHorizontalIcon className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem asChild>
                <Link href={`/sales/estimations/${estimation.id}`}>View Estimation</Link>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => router.push(`/sales/estimations/edit/${estimation.id}`)}
              className="text-blue-600"
              disabled={estimation.status === 'converted'}
            >
              Edit Estimation
            </DropdownMenuItem>
            <DropdownMenuItem
                onClick={() => handleCreateTasks(estimation)}
                className="text-green-600"
                disabled={estimation.status !== 'approved'}
            >
                Create Tasks
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-red-600" onClick={() => handleDelete(estimation)} disabled={estimation.status === 'converted'}>
                Delete Estimation
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
], [formatCurrency, router]);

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
        <CardTitle>All Estimations</CardTitle>
        <CardDescription>A list of all cost estimations.</CardDescription>
      </CardHeader>
      <CardContent className="p-2 pt-0">
        <div className="w-full">
          <div className="flex items-center justify-between py-2">
            <Input
              placeholder="Filter estimations by name..."
              value={(table.getColumn('estimationName')?.getFilterValue() as string) ?? ''}
              onChange={(event) => table.getColumn('estimationName')?.setFilterValue(event.target.value)}
              className="max-w-sm h-8"
            />
            <div className="flex space-x-2">
              <Button asChild>
                  <Link href="/sales/estimations/new">
                      <PlusCircle className="mr-2 h-4 w-4" />
                      New Estimation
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
                      No results.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="flex items-center justify-end space-x-2 py-2">
            <div className="flex-1 text-sm text-muted-foreground">
              {table.getFilteredRowModel().rows.length} row(s) selected.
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
    {selectedEstimation && (
        <DeleteEstimationDialog
            isOpen={isDeleteDialogOpen}
            setIsOpen={setIsDeleteDialogOpen}
            estimation={selectedEstimation}
        />
    )}
    {selectedEstimation && (
        <CreateTasksFromEstimationDialog
            isOpen={isCreateTasksDialogOpen}
            setIsOpen={setIsCreateTasksDialogOpen}
            estimation={selectedEstimation}
            projects={projects}
            onProjectCreated={() => {}}
        />
    )}
    </>
  );
}

    
