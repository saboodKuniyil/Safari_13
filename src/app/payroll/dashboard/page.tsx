'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getEmployees, getPositions, getDepartments, getWorkHoursPreferences, getAttendanceByDate } from "@/lib/db";
import { format, startOfMonth, endOfMonth, parseISO, subMonths, eachDayOfInterval } from 'date-fns';
import { useModules } from '@/context/modules-context';
import type { Employee, Position, Department, WorkHoursSettings, Attendance } from '@/lib/db';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, Wallet, LogOut, TrendingUp, TrendingDown, User, UserCheck, UserX, UserPlus, DollarSign } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Area, AreaChart, Line, LineChart } from 'recharts';
import { PieChart, Pie, Cell, Legend, RadialBarChart, RadialBar } from 'recharts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';

const COLORS = ['hsl(var(--chart-2))', 'hsl(var(--chart-4))'];
const GENDER_COLORS = ['hsl(var(--primary))', 'hsl(var(--rose))'];


interface PayrollDashboardData {
    employees: Employee[];
    positions: Position[];
    departments: Department[];
    workSchedules: WorkHoursSettings[];
    attendance: Attendance[];
    currentMonth: Date;
}

function PayrollDashboard({ data }: { data: PayrollDashboardData }) {
    const { employees, positions, workSchedules, attendance, currentMonth, departments } = data;
    const { currency } = useModules();

    const formatCurrency = React.useCallback((amount: number, compact = false) => {
        if (!currency) {
          const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: compact ? 'compact' : 'standard' });
          return formatter.format(amount);
        }
        const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code, notation: compact ? 'compact' : 'standard' });
        return formatter.format(amount);
    }, [currency]);

    const activeEmployees = employees.length;
    const totalMonthlyPayroll = employees.reduce((sum, emp) => sum + (emp.baseSalary || 0) + (emp.allowances || 0), 0);
    const avgSalary = activeEmployees > 0 ? totalMonthlyPayroll / activeEmployees : 0;
    
    // Attendance
    const presentToday = attendance.filter(a => !a.onLeave).length;
    const onLeaveToday = attendance.filter(a => a.onLeave).length;
    const absentToday = activeEmployees - presentToday - onLeaveToday;

    // Headcount
    const headcountData = React.useMemo(() => {
        const counts: { [key: string]: number } = {};
        for (let i = 5; i >= 0; i--) {
            const month = subMonths(new Date(), i);
            counts[format(month, 'MMM')] = 0;
        }
        employees.forEach(emp => {
            const joinMonth = startOfMonth(parseISO(emp.hireDate));
            for (let i = 5; i >= 0; i--) {
                const month = startOfMonth(subMonths(new Date(), i));
                if (joinMonth <= month) {
                    counts[format(month, 'MMM')]++;
                }
            }
        });
        return Object.keys(counts).map(name => ({ name, count: counts[name] }));
    }, [employees]);
    
    // Recent Hires
    const recentHires = employees.sort((a,b) => parseISO(b.hireDate).getTime() - parseISO(a.hireDate).getTime()).slice(0,5);

    // Employee by department
    const employeesByDept = React.useMemo(() => {
        const counts: { [key: string]: number } = {};
        departments.forEach(d => counts[d.name] = 0);
        employees.forEach(emp => {
            const position = positions.find(p => p.id === emp.positionId);
            if(position && counts[position.department] !== undefined) {
                counts[position.department]++;
            }
        });
        return Object.entries(counts).map(([name, count]) => ({name, count})).filter(d => d.count > 0);
    }, [employees, positions, departments]);


    const stats = [
        { title: 'Total Employees', value: activeEmployees, Icon: Users },
        { title: 'Total Monthly Salary', value: formatCurrency(totalMonthlyPayroll, true), Icon: Wallet },
        { title: 'Employees on Leave', value: onLeaveToday, Icon: LogOut },
        { title: 'Avg Salary', value: formatCurrency(avgSalary), Icon: DollarSign },
    ];

    return (
        <div className="space-y-4">
             <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <Card className="lg:col-span-4">
                    <CardHeader><CardTitle className="text-base font-medium">Headcount</CardTitle><CardDescription>Employee growth over the last 6 months.</CardDescription></CardHeader>
                    <CardContent className="h-[250px]"><ResponsiveContainer width="100%" height="100%"><LineChart data={headcountData}><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} /><Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} /><Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} /></LineChart></ResponsiveContainer></CardContent>
                </Card>
                <Card className="lg:col-span-3">
                     <CardHeader><CardTitle className="text-base font-medium">Today's Attendance</CardTitle></CardHeader>
                     <CardContent className="h-[250px] flex items-center justify-center">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={[
                                    { name: 'Present', value: presentToday },
                                    { name: 'On Leave', value: onLeaveToday },
                                    { name: 'Absent', value: absentToday },
                                ]} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} label={({ name, value }) => `${name}: ${value}`} >
                                   <Cell fill="hsl(var(--chart-2))" />
                                   <Cell fill="hsl(var(--chart-3))" />
                                   <Cell fill="hsl(var(--destructive))" />
                                </Pie>
                                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                     </CardContent>
                </Card>
            </div>
             <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                 <Card className="lg:col-span-4">
                    <CardHeader><CardTitle className="text-base font-medium">Employees by Department</CardTitle></CardHeader>
                    <CardContent className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={employeesByDept} layout="vertical" margin={{ left: 20 }}>
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" width={100} fontSize={12} />
                                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}/>
                                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={20} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
                <Card className="lg:col-span-3">
                    <CardHeader><CardTitle className="text-base font-medium">Recent Hires</CardTitle></CardHeader>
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
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Avatar className="h-8 w-8"><AvatarImage /><AvatarFallback>{emp.name.charAt(0)}</AvatarFallback></Avatar>
                                                <span className="font-medium">{emp.name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>{positions.find(p => p.id === emp.positionId)?.title}</TableCell>
                                        <TableCell>{format(parseISO(emp.hireDate), 'dd MMM yyyy')}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
             </div>
        </div>
    )
}

function DashboardSkeleton() {
    return (
         <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-4">
                {[...Array(4)].map((_, i) => (
                    <Card key={i}><CardHeader className="pb-2"><Skeleton className="h-4 w-3/4" /></CardHeader><CardContent><Skeleton className="h-8 w-1/2" /></CardContent></Card>
                ))}
            </div>
             <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
                <Card className="lg:col-span-4"><CardHeader><Skeleton className="h-6 w-1/3" /></CardHeader><CardContent className="h-[250px]"><Skeleton className="h-full w-full" /></CardContent></Card>
                <Card className="lg:col-span-3"><CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader><CardContent className="h-[250px]"><Skeleton className="h-full w-full" /></CardContent></Card>
             </div>
              <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
                <Card className="lg:col-span-4"><CardHeader><Skeleton className="h-6 w-1/3" /></CardHeader><CardContent className="h-[300px]"><Skeleton className="h-full w-full" /></CardContent></Card>
                <Card className="lg:col-span-3"><CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader><CardContent className="h-[300px]"><Skeleton className="h-full w-full" /></CardContent></Card>
             </div>
        </div>
    )
}

export default function PayrollDashboardPage() {
    const [data, setData] = React.useState<PayrollDashboardData | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);
    const [selectedMonth, setSelectedMonth] = React.useState(new Date());

    const handleDateChange = (date: Date) => {
        setSelectedMonth(date);
    };

    const fetchData = React.useCallback(async (month: Date) => {
        setIsLoading(true);
        
        const [employees, positions, departments, workSchedules, attendance] = await Promise.all([
            getEmployees(),
            getPositions(),
            getDepartments(),
            getWorkHoursPreferences(),
            getAttendanceByDate(format(new Date(), 'yyyy-MM-dd')) // Today's attendance
        ]);
        setData({ employees, positions, departments, workSchedules, attendance, currentMonth: month });
        setIsLoading(false);
    }, []);

    React.useEffect(() => {
        fetchData(selectedMonth);
    }, [fetchData, selectedMonth]);
    
    const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);
    const months = Array.from({ length: 12 }, (_, i) => ({ value: i, label: format(new Date(0, i), 'MMMM') }));

    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <div className="flex items-center justify-between space-y-2">
                <h1 className="text-3xl font-bold tracking-tight font-headline">HR Dashboard</h1>
                <div className="flex items-center gap-2">
                    <Select value={String(selectedMonth.getFullYear())} onValueChange={(v) => handleDateChange(new Date(Number(v), selectedMonth.getMonth()))}>
                        <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                        <SelectContent>{years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
                    </Select>
                     <Select value={String(selectedMonth.getMonth())} onValueChange={(v) => handleDateChange(new Date(selectedMonth.getFullYear(), Number(v)))}>
                        <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                        <SelectContent>{months.map(m => <SelectItem key={m.value} value={String(m.value)}>{m.label}</SelectItem>)}</SelectContent>
                    </Select>
                </div>
            </div>
            {isLoading || !data ? <DashboardSkeleton /> : <PayrollDashboard data={data} />}
        </main>
    );
}
