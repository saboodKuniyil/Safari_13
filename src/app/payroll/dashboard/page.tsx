'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getEmployees, getPositions, getDepartments, getWorkHoursPreferences, getAttendanceByDate } from "@/lib/db";
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { useModules } from '@/context/modules-context';
import type { Employee, Position, Department, WorkHoursSettings, Attendance } from '@/lib/db';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, Wallet, LogOut } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import { PieChart, Pie, Cell, Legend } from 'recharts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const COLORS = ['hsl(var(--chart-2))', 'hsl(var(--chart-4))'];

function EmployeesByDepartmentChart({ data }: { data: { name: string, count: number }[] }) {
    return (
        <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data}>
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      borderColor: 'hsl(var(--border))',
                  }}
                />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
        </ResponsiveContainer>
    );
}

function AttendanceChart({ data }: { data: { name: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          labelLine={false}
          outerRadius={100}
          innerRadius={70}
          dataKey="value"
          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
            contentStyle={{
                backgroundColor: 'hsl(var(--background))',
                borderColor: 'hsl(var(--border))',
            }}
        />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

interface PayrollDashboardData {
    employees: Employee[];
    positions: Position[];
    departments: Department[];
    workSchedules: WorkHoursSettings[];
    attendanceToday: Attendance[];
}

function PayrollDashboard({ data }: { data: PayrollDashboardData }) {
    const { employees, positions, departments, workSchedules, attendanceToday } = data;
    const { currency } = useModules();

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    const activeEmployees = employees.length;

    const calculateMonthlySalary = (employee: Employee) => {
        const schedule = workSchedules.find(ws => ws.id === employee.workScheduleId);
        if (!schedule) return 0;
        return (employee.baseSalary || 0) + (employee.allowances || 0) - (employee.otherDeductions || 0);
    };

    const totalMonthlyPayroll = employees.reduce((sum, emp) => sum + calculateMonthlySalary(emp), 0);
    const employeesOnLeave = attendanceToday.filter(att => att.onLeave).length;

    const employeesByDept = departments.map(dept => ({
        name: dept.name,
        count: employees.filter(emp => positions.find(p => p.id === emp.positionId)?.department === dept.name).length
    })).filter(d => d.count > 0);

    const attendanceData = [
        { name: 'Present', value: activeEmployees - employeesOnLeave },
        { name: 'On Leave', value: employeesOnLeave },
    ];
    
    const recentHires = [...employees].sort((a,b) => new Date(b.hireDate).getTime() - new Date(a.hireDate).getTime()).slice(0, 5);


    const stats = [
        { title: 'Total Employees', value: activeEmployees, Icon: Users },
        { title: 'Estimated Monthly Payroll', value: formatCurrency(totalMonthlyPayroll), Icon: Wallet },
        { title: 'Employees on Leave Today', value: employeesOnLeave, Icon: LogOut },
    ];

    return (
        <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
                {stats.map(stat => (
                    <Card key={stat.title}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                            <stat.Icon className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stat.value}</div>
                        </CardContent>
                    </Card>
                ))}
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                <Card className="lg:col-span-3">
                    <CardHeader>
                        <CardTitle>Employees by Department</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <EmployeesByDepartmentChart data={employeesByDept} />
                    </CardContent>
                </Card>
                 <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Today's Attendance</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <AttendanceChart data={attendanceData} />
                    </CardContent>
                </Card>
            </div>
             <Card>
                <CardHeader>
                    <CardTitle>Recent Hires</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Employee</TableHead>
                                <TableHead>Position</TableHead>
                                <TableHead>Hire Date</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {recentHires.map(emp => (
                                <TableRow key={emp.id}>
                                    <TableCell className="font-medium">{emp.name}</TableCell>
                                    <TableCell>{positions.find(p => p.id === emp.positionId)?.title || 'N/A'}</TableCell>
                                    <TableCell>{format(new Date(emp.hireDate), 'dd MMM, yyyy')}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}

function DashboardSkeleton() {
    return (
         <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
                {[...Array(3)].map((_, i) => (
                    <Card key={i}><CardHeader className="pb-2"><Skeleton className="h-4 w-3/4" /></CardHeader><CardContent><Skeleton className="h-8 w-1/2" /></CardContent></Card>
                ))}
            </div>
             <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                <Card className="lg:col-span-3"><CardHeader><Skeleton className="h-6 w-1/3" /></CardHeader><CardContent className="h-[300px]"><Skeleton className="h-full w-full" /></CardContent></Card>
                <Card className="lg:col-span-2"><CardHeader><Skeleton className="h-6 w-1/3" /></CardHeader><CardContent className="h-[300px]"><Skeleton className="h-full w-full" /></CardContent></Card>
             </div>
             <Card><CardHeader><Skeleton className="h-6 w-1/4" /></CardHeader><CardContent><Skeleton className="h-40 w-full" /></CardContent></Card>
        </div>
    )
}

export default function PayrollDashboardPage() {
    const [data, setData] = React.useState<PayrollDashboardData | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);

    const fetchData = React.useCallback(async () => {
        setIsLoading(true);
        const today = format(new Date(), 'yyyy-MM-dd');
        const [employees, positions, departments, workSchedules, attendanceToday] = await Promise.all([
            getEmployees(),
            getPositions(),
            getDepartments(),
            getWorkHoursPreferences(),
            getAttendanceByDate(today)
        ]);
        setData({ employees, positions, departments, workSchedules, attendanceToday });
        setIsLoading(false);
    }, []);

    React.useEffect(() => {
        fetchData();
    }, [fetchData]);
    
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <div className="flex items-center justify-between space-y-2">
                <h1 className="text-3xl font-bold tracking-tight font-headline">Payroll Dashboard</h1>
            </div>
            {isLoading || !data ? <DashboardSkeleton /> : <PayrollDashboard data={data} />}
        </main>
    );
}
