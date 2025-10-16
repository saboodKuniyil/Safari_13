

'use client';

import * as React from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
    DotsHorizontalIcon,
} from '@radix-ui/react-icons';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import type { Position } from '@/lib/db';
import { AddPositionDialog } from './add-position-dialog';
import { EditPositionDialog } from './edit-position-dialog';
import { DeletePositionDialog } from './delete-position-dialog';
import { useModules } from '@/context/modules-context';
import { Badge } from '../ui/badge';


interface PositionsListProps {
  data: Position[];
}

export function PositionsList({ data }: PositionsListProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [selectedPosition, setSelectedPosition] = React.useState<Position | null>(null);

  const { currency } = useModules();

  const handleEdit = (position: Position) => {
    setSelectedPosition(position);
    setIsEditDialogOpen(true);
  };

  const handleDelete = (position: Position) => {
    setSelectedPosition(position);
    setIsDeleteDialogOpen(true);
  };

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const columns: ColumnDef<Position>[] = React.useMemo(() => [
    {
      accessorKey: 'title',
      header: 'Position Title',
      cell: ({ row }) => <div className="font-medium">{row.original.title}</div>
    },
    {
      accessorKey: 'id',
      header: 'Position ID',
    },
    {
      accessorKey: 'department',
      header: 'Department',
    },
    {
      accessorKey: 'section',
      header: 'Section',
      cell: ({ row }) => <Badge variant="secondary">{row.original.section}</Badge>
    },
    {
      accessorKey: 'baseSalary',
      header: 'Base Salary',
      cell: ({ row }) => <div className="font-mono">{formatCurrency(row.original.baseSalary)}</div>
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
                <DropdownMenuItem onClick={() => handleEdit(row.original)}>Edit Position</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => handleDelete(row.original)} className="text-red-600">Delete Position</DropdownMenuItem>
            </DropdownMenuContent>
            </DropdownMenu>
        </div>
      ),
    },
  ], [formatCurrency]);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <>
    <Card>
        <CardHeader>
            <CardTitle>Job Positions</CardTitle>
            <CardDescription>A list of all job positions in your organization.</CardDescription>
        </CardHeader>
        <CardContent>
             <div className="w-full">
                <div className="flex items-center justify-end py-4">
                  <AddPositionDialog />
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
                            No positions found.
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
     {selectedPosition && (
        <>
          <EditPositionDialog isOpen={isEditDialogOpen} setIsOpen={setIsEditDialogOpen} position={selectedPosition} />
          <DeletePositionDialog isOpen={isDeleteDialogOpen} setIsOpen={setIsDeleteDialogOpen} position={selectedPosition} />
        </>
      )}
   </>
  );
}
