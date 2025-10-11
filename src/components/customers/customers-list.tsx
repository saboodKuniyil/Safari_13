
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
import { Upload, Download } from 'lucide-react';

import { Button } from '@/components/ui/button';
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
import { Badge } from '@/components/ui/badge';
import { EditCustomerDialog } from '../crm/edit-customer-dialog';
import { DeleteCustomerDialog } from '../crm/delete-customer-dialog';
import type { Customer, Invoice, Payment } from '@/lib/db';
import { exportCustomersToCsv } from '@/app/customers/actions';
import { useToast } from '@/hooks/use-toast';
import { ImportCustomersDialog } from './import-customers-dialog';
import { useModules } from '@/context/modules-context';
import Link from 'next/link';
import { PlusCircle } from 'lucide-react';

const statusColors: Record<Customer['status'], string> = {
  active: 'bg-green-500/20 text-green-700 dark:text-green-300',
  inactive: 'bg-gray-500/20 text-gray-700 dark:text-gray-300',
};

type CustomerWithBalance = Customer & {
  totalBilled: number;
  totalPaid: number;
  balance: number;
};

export function CustomersList({ data, invoices, payments }: { data: Customer[]; invoices?: Invoice[]; payments?: Payment[] }) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({
    trnNumber: false,
    address: false,
    salesPerson: false,
    totalBilled: false,
    totalPaid: false,
  });
  const [rowSelection, setRowSelection] = React.useState({});
  
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = React.useState(false);
  const [selectedCustomer, setSelectedCustomer] = React.useState<Customer | null>(null);
  const { currency } = useModules();

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const customerData = React.useMemo(() => {
    if (!invoices || !payments) {
        return data.map(customer => ({...customer, totalBilled: 0, totalPaid: 0, balance: 0}));
    }
    return data.map(customer => {
        const customerInvoices = invoices.filter(inv => inv.customer === customer.displayName);
        const customerPayments = payments.filter(p => p.customerId === customer.id);
        const totalBilled = customerInvoices.reduce((acc, inv) => acc + inv.totalAmount, 0);
        const totalPaid = customerPayments.reduce((acc, p) => acc + p.amount, 0);
        const balance = totalBilled - totalPaid;
        
        return {
            ...customer,
            totalBilled,
            totalPaid,
            balance
        };
    })
  }, [data, invoices, payments]);


  const handleEdit = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsEditDialogOpen(true);
  };

  const handleDelete = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsDeleteDialogOpen(true);
  };
  
  const handleExport = async () => {
    try {
        const csvData = await exportCustomersToCsv();
        const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `customers-export-${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast({ title: 'Success', description: 'Customer data exported successfully.' });
    } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to export customers.' });
    }
  };

  const columns: ColumnDef<CustomerWithBalance>[] = React.useMemo(() => [
    {
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsSomePageRowsSelected() || table.getIsAllPageRowsSelected()}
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
      accessorKey: 'displayName',
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Name
          <CaretSortIcon className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <Link href={`/crm/customers/${row.original.id}`}>
            <div className="font-medium hover:underline text-primary">{row.getValue('displayName')}</div>
        </Link>
      ),
    },
    {
      accessorKey: 'companyName',
      header: 'Company Name',
    },
    {
      accessorKey: 'salesPerson',
      header: 'Sales Person'
    },
    {
      accessorKey: 'trnNumber',
      header: 'TRN Number'
    },
    {
      accessorKey: 'email',
      header: 'Email',
    },
    {
      accessorKey: 'phone',
      header: 'Phone',
    },
    {
      accessorKey: 'address',
      header: 'Address',
    },
     {
      accessorKey: 'totalBilled',
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          className="text-right w-full"
        >
          Total Billed
          <CaretSortIcon className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <div className="text-right font-mono">{formatCurrency(row.original.totalBilled)}</div>,
    },
    {
      accessorKey: 'totalPaid',
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          className="text-right w-full"
        >
          Total Paid
          <CaretSortIcon className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <div className="text-right font-mono text-green-600">{formatCurrency(row.original.totalPaid)}</div>,
    },
    {
      accessorKey: 'balance',
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          className="text-right w-full"
        >
          Balance
          <CaretSortIcon className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <Link href={`/accounting/reports/customer-ledger?customerId=${row.original.id}`}>
            <div className="text-right font-mono font-semibold hover:underline">{formatCurrency(row.original.balance)}</div>
        </Link>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant="outline" className={`capitalize border-0 ${statusColors[row.getValue('status') as Customer['status']]}`}>
          {row.getValue('status')}
        </Badge>
      ),
    },
    {
      id: 'actions',
      enableHiding: false,
      cell: ({ row }) => {
        const customer = row.original;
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
                <DropdownMenuItem onClick={() => handleEdit(customer)}>Edit Customer</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => handleDelete(customer)} className="text-red-600">Delete Customer</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ], [formatCurrency]);

  const table = useReactTable({
    data: customerData,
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
  
  React.useEffect(() => {
    table.getColumn('balance')?.toggleVisibility(!!invoices && !!payments);
    table.getColumn('totalBilled')?.toggleVisibility(!!invoices && !!payments);
    table.getColumn('totalPaid')?.toggleVisibility(!!invoices && !!payments);
  }, [table, invoices, payments]);

  return (
    <>
      <div className="w-full">
        <div className="flex items-center justify-between py-4">
          <Input
            placeholder="Filter by email..."
            value={(table.getColumn('email')?.getFilterValue() as string) ?? ''}
            onChange={(event) => table.getColumn('email')?.setFilterValue(event.target.value)}
            className="max-w-sm"
          />
          <div className="flex items-center gap-2">
            <Button asChild>
              <Link href="/crm/customers/new">
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Customer
              </Link>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="ml-auto">
                  Columns <ChevronDownIcon className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {table
                  .getAllColumns()
                  .filter((column) => column.getCanHide())
                  .map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      className="capitalize"
                      checked={column.getIsVisible()}
                      onCheckedChange={(value) => column.toggleVisibility(!!value)}
                    >
                      {column.id.replace(/([A-Z])/g, ' $1')}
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
                  <TableRow key={row.id} data-state={row.getIsSelected() && 'selected'}>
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
                    No results.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-end space-x-2 py-4">
          <div className="flex-1 text-sm text-muted-foreground">
            {table.getFilteredSelectedRowModel().rows.length} of {table.getFilteredRowModel().rows.length} row(s) selected.
          </div>
          <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
            Previous
          </Button>
          <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            Next
          </Button>
        </div>
      </div>
      <ImportCustomersDialog isOpen={isImportDialogOpen} setIsOpen={setIsImportDialogOpen} />
      {selectedCustomer && (
        <>
          <EditCustomerDialog isOpen={isEditDialogOpen} setIsOpen={setIsEditDialogOpen} customer={selectedCustomer} />
          <DeleteCustomerDialog isOpen={isDeleteDialogOpen} setIsOpen={setIsDeleteDialogOpen} customer={selectedCustomer} />
        </>
      )}
    </>
  );
}
