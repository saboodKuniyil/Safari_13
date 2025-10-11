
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown-menu';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import type { Employee, Position, WorkHoursSettings, Department } from '@/lib/db';
import { AddEmployeeDialog } from './add-employee-dialog';
import { EditEmployeeDialog } from './edit-employee-dialog';
import { DeleteEmployeeDialog } from './delete-employee-dialog';
import { Badge } from '../ui/badge';
import { useModules } from '@/context/modules-context';
import { getDepartments } from '@/lib/db';

interface EmployeesListProps {
  data: Employee[];
  positions: Position[];
  workSchedules: WorkHoursSettings[];
}

export function EmployeesList({ data, positions, workSchedules }: EmployeesListProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({
    phone: false,
    hireDate: false,
    allowances: false,
    otherDeductions: false,
  });

  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [selectedEmployee, setSelectedEmployee] = React.useState<Employee | null>(null);
  const [departments, setDepartments] = React.useState<Department[]>([]);

  const { currency } = useModules();
  
  React.useEffect(() => {
    getDepartments().then(setDepartments);
  }, []);

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);
  
  const calculateHourlyRate = React.useCallback((employee: Employee) => {
    const schedule = workSchedules.find(ws => ws.id === employee.workScheduleId);
    if (!schedule) return 0;
    
    const totalSalary = (employee.baseSalary || 0) + (employee.allowances || 0);
    const dailyHours = schedule.dailyWorkingHours;
    
    // Assume average 4.33 weeks in a month
    const weeklyHolidaysCount = schedule.weeklyHolidays?.length ?? 0;
    const monthlyWorkingDays = (365.25 / 12) - (weeklyHolidaysCount * 4.33);

    if (dailyHours <= 0 || monthlyWorkingDays <= 0) return 0;

    const hourlyRate = totalSalary / (monthlyWorkingDays * dailyHours);
    return hourlyRate;
  }, [workSchedules]);

  const {
      totalHourlyRate,
      averageHourlyRate,
      averageAdminRate,
      averageLabourRate
  } = React.useMemo(() => {
    const adminPositions = positions.filter(p => p.section === 'Administration').map(p => p.id);
    const labourPositions = positions.filter(p => p.section === 'Labour').map(p => p.id);

    const adminEmployees = data.filter(e => adminPositions.includes(e.positionId));
    const labourEmployees = data.filter(e => labourPositions.includes(e.positionId));
    
    const adminRates = adminEmployees.map(e => calculateHourlyRate(e));
    const labourRates = labourEmployees.map(e => calculateHourlyRate(e));

    const totalAdminRate = adminRates.reduce((acc, rate) => acc + rate, 0);
    const totalLabourRate = labourRates.reduce((acc, rate) => acc + rate, 0);

    const avgAdminRate = adminRates.length > 0 ? totalAdminRate / adminRates.length : 0;
    const avgLabourRate = labourRates.length > 0 ? totalLabourRate / labourRates.length : 0;

    const allRates = data.map(e => calculateHourlyRate(e));
    const totalRate = allRates.reduce((acc, rate) => acc + rate, 0);
    const avgRate = data.length > 0 ? totalRate / data.length : 0;
    
    return {
        totalHourlyRate: totalRate,
        averageHourlyRate: avgRate,
        averageAdminRate: avgAdminRate,
        averageLabourRate: avgLabourRate
    };
  }, [data, positions, calculateHourlyRate]);


  const handleEdit = (employee: Employee) => {
    setSelectedEmployee(employee);
    setIsEditDialogOpen(true);
  };

  const handleDelete = (employee: Employee) => {
    setSelectedEmployee(employee);
    setIsDeleteDialogOpen(true);
  };

  const columns: ColumnDef<Employee>[] = React.useMemo(() => [
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => <div className="font-medium">{row.original.name}</div>
    },
    {
      accessorKey: 'id',
      header: 'Employee ID',
    },
    {
      accessorKey: 'positionId',
      header: 'Position',
      cell: ({ row }) => {
        const position = positions.find(p => p.id === row.original.positionId);
        return <Badge variant="outline">{position?.title || 'N/A'}</Badge>;
      }
    },
    {
      accessorKey: 'workScheduleId',
      header: 'Work Schedule',
      cell: ({ row }) => {
        const schedule = workSchedules.find(ws => ws.id === row.original.workScheduleId);
        return <Badge variant="secondary">{schedule?.name || 'N/A'}</Badge>;
      },
    },
    {
        id: 'perHourRate',
        header: 'Per Hour Rate',
        cell: ({ row }) => {
            const rate = calculateHourlyRate(row.original);
            return <div className="font-mono text-right">{formatCurrency(rate)}</div>
        },
    },
    {
      accessorKey: 'phone',
      header: 'Phone',
    },
    {
        accessorKey: 'hireDate',
        header: 'Hire Date',
    },
    {
      accessorKey: 'baseSalary',
      header: 'Salary',
      cell: ({ row }) => <div className="font-mono text-right">{formatCurrency(row.original.baseSalary)}</div>
    },
    {
      accessorKey: 'allowances',
      header: 'Allowances',
      cell: ({ row }) => <div className="font-mono text-right">{formatCurrency(row.original.allowances)}</div>
    },
    {
      accessorKey: 'otherDeductions',
      header: 'Deductions',
      cell: ({ row }) => <div className="font-mono text-right">{formatCurrency(row.original.otherDeductions)}</div>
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
                <DropdownMenuItem onClick={() => handleEdit(row.original)}>Edit Employee</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => handleDelete(row.original)} className="text-red-600">Delete Employee</DropdownMenuItem>
            </DropdownMenuContent>
            </DropdownMenu>
        </div>
      ),
    },
  ], [positions, workSchedules, formatCurrency, calculateHourlyRate]);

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
    state: {
      sorting,
      columnFilters,
      columnVisibility,
    },
  });

  return (
    <>
    <Card>
        <CardHeader>
            <div className="flex justify-between items-start">
                <div>
                    <CardTitle>Employee Records</CardTitle>
                    <CardDescription>A list of all employees in your organization.</CardDescription>
                </div>
                <div className="flex gap-4">
                     <div className="text-right">
                        <p className="text-sm text-muted-foreground">Avg. Admin Rate</p>
                        <p className="text-2xl font-bold">{formatCurrency(averageAdminRate)}</p>
                    </div>
                     <div className="text-right">
                        <p className="text-sm text-muted-foreground">Avg. Labour Rate</p>
                        <p className="text-2xl font-bold">{formatCurrency(averageLabourRate)}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-muted-foreground">Total Hourly Rate</p>
                        <p className="text-2xl font-bold">{formatCurrency(totalHourlyRate)}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-muted-foreground">Average Hourly Rate</p>
                        <p className="text-2xl font-bold">{formatCurrency(averageHourlyRate)}</p>
                    </div>
                </div>
            </div>
        </CardHeader>
        <CardContent>
             <div className="w-full">
                <div className="flex items-center justify-between py-4">
                     <Input
                        placeholder="Filter by name..."
                        value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
                        onChange={(event) => table.getColumn('name')?.setFilterValue(event.target.value)}
                        className="max-w-sm"
                      />
                  <div className="flex items-center gap-2">
                    <AddEmployeeDialog departments={departments} />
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
                            No employees found.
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
     {selectedEmployee && (
        <>
          <EditEmployeeDialog 
            isOpen={isEditDialogOpen} 
            setIsOpen={setIsEditDialogOpen} 
            employee={selectedEmployee} 
            positions={positions} 
            workSchedules={workSchedules} 
            departments={departments}
          />
          <DeleteEmployeeDialog isOpen={isDeleteDialogOpen} setIsOpen={setIsDeleteDialogOpen} employee={selectedEmployee} />
        </>
      )}
   </>
  );
}
