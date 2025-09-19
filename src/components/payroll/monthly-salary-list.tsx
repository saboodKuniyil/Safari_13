

'use client';

import * as React from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { getMonthlySalaryData } from '@/app/payroll/monthly-salary/actions';
import { useModules } from '@/context/modules-context';
import { Skeleton } from '../ui/skeleton';
import { format } from 'date-fns';
import type { SalaryData } from '@/app/payroll/monthly-salary/actions';
import { SalaryPostingDialog } from './salary-posting-dialog';
import { cn } from '@/lib/utils';
import { CheckCircle, Send } from 'lucide-react';


export function MonthlySalaryList() {
    const [salaryData, setSalaryData] = React.useState<SalaryData[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [selectedMonth, setSelectedMonth] = React.useState(new Date().getMonth());
    const [selectedYear, setSelectedYear] = React.useState(new Date().getFullYear());
    const { currency } = useModules();
    
    const [isPostDialogOpen, setIsPostDialogOpen] = React.useState(false);
    const [selectedSalaryRecord, setSelectedSalaryRecord] = React.useState<SalaryData | null>(null);

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);
    
    const fetchData = React.useCallback(async () => {
        setIsLoading(true);
        const data = await getMonthlySalaryData(selectedYear, selectedMonth);
        setSalaryData(data as SalaryData[]);
        setIsLoading(false);
    }, [selectedYear, selectedMonth]);

    React.useEffect(() => {
        fetchData();
    }, [fetchData]);
    
    const handlePostSalary = (salaryRecord: SalaryData) => {
        setSelectedSalaryRecord(salaryRecord);
        setIsPostDialogOpen(true);
    };
    
    const onPostSuccess = (employeeId: string) => {
        setSalaryData(prevData =>
            prevData.map(record =>
                record.employeeId === employeeId ? { ...record, status: 'posted' } : record
            )
        );
    };

    const columns: ColumnDef<SalaryData>[] = React.useMemo(() => [
        { accessorKey: 'employeeName', header: 'Employee' },
        { accessorKey: 'position', header: 'Position' },
        { 
            id: 'attendance', 
            header: 'Attendance',
            cell: ({ row }) => `${row.original.daysWorked}/${row.original.workingDays} days`
        },
        { accessorKey: 'totalOvertimeHours', header: 'Overtime (hrs)'},
        { 
            accessorKey: 'earnedBaseSalary', 
            header: 'Earned Salary',
            cell: ({ row }) => formatCurrency(row.original.earnedBaseSalary)
        },
        { 
            accessorKey: 'overtimePay', 
            header: 'Overtime Pay',
            cell: ({ row }) => formatCurrency(row.original.overtimePay)
        },
        { 
            accessorKey: 'allowances', 
            header: 'Allowances',
            cell: ({ row }) => formatCurrency(row.original.allowances)
        },
        { 
            accessorKey: 'grossSalary', 
            header: 'Gross Salary',
            cell: ({ row }) => <div className="font-semibold">{formatCurrency(row.original.grossSalary)}</div>
        },
        { 
            accessorKey: 'deductions', 
            header: 'Deductions',
            cell: ({ row }) => formatCurrency(row.original.deductions)
        },
        { 
            accessorKey: 'netSalary', 
            header: 'Net Salary',
            cell: ({ row }) => <div className="font-bold text-lg">{formatCurrency(row.original.netSalary)}</div>
        },
        {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => (
                row.original.status === 'posted' ? (
                    <div className="flex items-center gap-2 text-green-600 font-medium">
                        <CheckCircle className="h-4 w-4" />
                        Posted
                    </div>
                ) : (
                    <Button variant="outline" size="sm" onClick={() => handlePostSalary(row.original)}>
                        <Send className="mr-2 h-4 w-4" />
                        Post
                    </Button>
                )
            ),
        }
    ], [formatCurrency]);

    const table = useReactTable({
        data: salaryData,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
    });

    const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);
    const months = Array.from({ length: 12 }, (_, i) => ({
        value: i,
        label: format(new Date(0, i), 'MMMM')
    }));
    
  return (
    <>
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
            <div>
                <CardTitle>Monthly Salary Report</CardTitle>
                <CardDescription>Calculated salaries based on attendance and employee data.</CardDescription>
            </div>
            <div className="flex gap-2">
                <Select value={String(selectedMonth)} onValueChange={(val) => setSelectedMonth(Number(val))}>
                    <SelectTrigger className="w-40"><SelectValue placeholder="Select Month" /></SelectTrigger>
                    <SelectContent>
                        {months.map(m => <SelectItem key={m.value} value={String(m.value)}>{m.label}</SelectItem>)}
                    </SelectContent>
                </Select>
                 <Select value={String(selectedYear)} onValueChange={(val) => setSelectedYear(Number(val))}>
                    <SelectTrigger className="w-32"><SelectValue placeholder="Select Year" /></SelectTrigger>
                    <SelectContent>
                        {years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
        </div>
      </CardHeader>
      <CardContent>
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
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                    <TableRow key={i}>
                        {columns.map((col, j) => <TableCell key={`${i}-${j}`}><Skeleton className="h-6 w-full" /></TableCell>)}
                    </TableRow>
                ))
              ) : table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow 
                    key={row.original.employeeId}
                    className={cn(row.original.status === 'posted' && 'bg-green-100 dark:bg-green-900/30')}
                  >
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
                    No salary data for this period.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
     {selectedSalaryRecord && (
        <SalaryPostingDialog
            isOpen={isPostDialogOpen}
            setIsOpen={setIsPostDialogOpen}
            salaryData={selectedSalaryRecord}
            onPostSuccess={onPostSuccess}
            selectedMonth={selectedMonth}
            selectedYear={selectedYear}
        />
     )}
    </>
  );
}
