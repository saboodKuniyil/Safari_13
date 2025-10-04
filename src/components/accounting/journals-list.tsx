
'use client';

import * as React from 'react';
import {
  CaretSortIcon,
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
  getExpandedRowModel,
  useReactTable,
  ExpandedState,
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
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Journal, Account } from '@/lib/db';
import { AddJournalDialog } from './add-journal-dialog';
import { EditJournalDialog } from './edit-journal-dialog';
import { DeleteJournalDialog } from './delete-journal-dialog';
import { ChevronDownIcon, ChevronRightIcon } from 'lucide-react';
import { useModules } from '@/context/modules-context';

interface JournalsListProps {
  data: Journal[];
  accounts: Account[];
  title: string;
  description: string;
  showCreateButton: boolean;
}

export function JournalsList({ data, accounts, title, description, showCreateButton }: JournalsListProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [expanded, setExpanded] = React.useState<ExpandedState>({});
  const { currency } = useModules();

  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [selectedJournal, setSelectedJournal] = React.useState<Journal | null>(null);
  
  const handleEdit = (journal: Journal) => {
    setSelectedJournal(journal);
    setIsEditDialogOpen(true);
  };

  const handleDelete = (journal: Journal) => {
    setSelectedJournal(journal);
    setIsDeleteDialogOpen(true);
  };
  
  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);


  const columns: ColumnDef<Journal>[] = React.useMemo(() => [
    {
        id: 'expander',
        header: () => null,
        cell: ({ row }) => (
            <Button
                size="icon"
                variant="ghost"
                onClick={row.getToggleExpandedHandler()}
                disabled={!row.getCanExpand()}
            >
                {row.getIsExpanded() ? <ChevronDownIcon /> : <ChevronRightIcon />}
            </Button>
        ),
    },
    {
      accessorKey: 'id',
      header: 'Journal ID',
    },
    {
      accessorKey: 'date',
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Date
          <CaretSortIcon className="ml-2 h-4 w-4" />
        </Button>
      ),
    },
    {
        accessorKey: 'notes',
        header: 'Notes',
    },
    {
        accessorKey: 'entries',
        header: 'Total Amount',
        cell: ({ row }) => {
            const total = row.original.entries.reduce((sum, entry) => sum + (entry.debit || 0), 0);
            return <div className="font-mono">{formatCurrency(total)}</div>
        }
    },
    {
      id: 'actions',
      cell: ({ row }) => (
        <div className="text-right">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0" disabled={row.original.type !== 'manual'}>
                  <span className="sr-only">Open menu</span>
                  <DotsHorizontalIcon className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => handleEdit(row.original)} disabled={row.original.type !== 'manual'}>Edit Journal</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => handleDelete(row.original)} className="text-red-600" disabled={row.original.type !== 'manual'}>Delete Journal</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
        </div>
      ),
    },
  ], [formatCurrency]);

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnFilters,
      expanded,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onExpandedChange: setExpanded,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getRowCanExpand: () => true,
  });

  return (
    <>
    <Card>
        <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
             <div className="w-full">
                <div className="flex items-center justify-between py-4">
                     <Input
                        placeholder="Filter by notes..."
                        value={(table.getColumn('notes')?.getFilterValue() as string) ?? ''}
                        onChange={(event) => table.getColumn('notes')?.setFilterValue(event.target.value)}
                        className="max-w-sm"
                      />
                  {showCreateButton && (
                    <div className="flex items-center gap-2">
                        <AddJournalDialog accounts={accounts} />
                    </div>
                  )}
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
                          <React.Fragment key={row.id}>
                            <TableRow>
                                {row.getVisibleCells().map((cell) => (
                                <TableCell key={cell.id}>
                                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                </TableCell>
                                ))}
                            </TableRow>
                            {row.getIsExpanded() && (
                                <TableRow className="bg-muted/50 hover:bg-muted/50">
                                    <TableCell colSpan={columns.length} className="p-2">
                                        <div className="p-2 bg-background rounded-md border">
                                            <Table>
                                                <TableHeader>
                                                    <TableRow>
                                                        <TableHead>Account</TableHead>
                                                        <TableHead className="text-right">Debit</TableHead>
                                                        <TableHead className="text-right">Credit</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {row.original.entries.map((entry, index) => {
                                                        const account = accounts.find(a => a.id === entry.accountId);
                                                        return (
                                                            <TableRow key={index}>
                                                                <TableCell className="font-medium">{account?.name || entry.accountId}</TableCell>
                                                                <TableCell className="text-right font-mono">{entry.debit ? formatCurrency(entry.debit) : '-'}</TableCell>
                                                                <TableCell className="text-right font-mono">{entry.credit ? formatCurrency(entry.credit) : '-'}</TableCell>
                                                            </TableRow>
                                                        )
                                                    })}
                                                </TableBody>
                                            </Table>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                          </React.Fragment>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={columns.length} className="h-24 text-center">
                            No journal entries found.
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
     {selectedJournal && (
        <>
          <EditJournalDialog
            isOpen={isEditDialogOpen}
            setIsOpen={setIsEditDialogOpen}
            journal={selectedJournal}
            accounts={accounts}
          />
          <DeleteJournalDialog
            isOpen={isDeleteDialogOpen}
            setIsOpen={setIsDeleteDialogOpen}
            journal={selectedJournal}
          />
        </>
      )}
   </>
  );
}
