'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getEmployees, getPositions, getDepartments, getWorkHoursPreferences, getAttendanceByDate } from "@/lib/db";
import { format, startOfMonth, endOfMonth, parseISO, subMonths } from 'date-fns';
import { useModules } from '@/context/modules-context';
import type { Employee, Position, Department, WorkHoursSettings, Attendance } from '@/lib/db';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, Wallet, LogOut, TrendingUp, TrendingDown, User, UserCheck, UserX, UserPlus, DollarSign } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Area, AreaChart } from 'recharts';
import { PieChart, Pie, Cell, Legend, RadialBarChart, RadialBar } from 'recharts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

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
    const { employees, positions, workSchedules, attendance, currentMonth } = data;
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
    
    // Employee Structure
    const maleCount = employees.filter(e => e.gender === 'male').length;
    const femaleCount = employees.filter(e => e.gender === 'female').length;
    const malePercentage = activeEmployees > 0 ? (maleCount / activeEmployees) * 100 : 0;
    const femalePercentage = activeEmployees > 0 ? (femaleCount / activeEmployees) * 100 : 0;

    // Number of Employee chart
    const monthlyEmployeeCount = React.useMemo(() => {
        const counts: { [key: string]: number } = {};
        for (let i = 5; i >= 0; i--) {
            const month = subMonths(currentMonth, i);
            const monthKey = format(month, 'MMM');
            counts[monthKey] = 0;
        }
        employees.forEach(emp => {
            const hireMonth = parseISO(emp.hireDate);
            if (hireMonth <= endOfMonth(currentMonth)) {
                 const monthKey = format(hireMonth, 'MMM');
                 if(counts[monthKey] !== undefined) {
                    for (let i = hireMonth.getMonth(); i <= currentMonth.getMonth(); i++) {
                         const key = format(new Date(currentMonth.getFullYear(), i), 'MMM');
                         if(counts[key] !== undefined) counts[key]++;
                    }
                 }
            }
        });
        return Object.entries(counts).map(([name, count]) => ({ name, count }));
    }, [employees, currentMonth]);

    // Dummy data for other charts
    const overheadRatioData = [{ name: 'Payroll', value: 79.5 }, { name: 'Other', value: 20.5 }];
    const sickLeaveData = [{ name: 'Working', value: 89.2 }, { name: 'Leave', value: 10.8 }];
    const regionalSplitData = [{name: 'North', value: 10}, {name: 'South', value: 25}, {name: 'East', value: 15}, {name: 'West', value: 50}];

    const stats = [
        { title: 'Number of Employees', value: activeEmployees, Icon: Users },
        { title: 'Total Salary', value: formatCurrency(totalMonthlyPayroll, true), Icon: Wallet },
        { title: 'Avg Salary', value: formatCurrency(avgSalary), Icon: DollarSign },
        { title: 'Revenue Per Staff', value: formatCurrency(520250, true), Icon: TrendingUp },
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
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card className="lg:col-span-1">
                    <CardHeader><CardTitle className="text-center text-sm font-medium">Number of Employee</CardTitle></CardHeader>
                    <CardContent className="h-[200px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={monthlyEmployeeCount}><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} /><Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></CardContent>
                </Card>
                <Card className="lg:col-span-1">
                    <CardHeader><CardTitle className="text-center text-sm font-medium">Employee Structure</CardTitle></CardHeader>
                    <CardContent className="flex items-center justify-center gap-4 h-[200px]">
                        <div className="flex flex-col items-center gap-2">
                             <User className="h-16 w-16" style={{color: GENDER_COLORS[0]}} />
                             <span className="font-bold text-xl">{malePercentage.toFixed(0)}%</span>
                        </div>
                         <div className="flex flex-col items-center gap-2">
                             <User className="h-16 w-16" style={{color: GENDER_COLORS[1]}} />
                             <span className="font-bold text-xl">{femalePercentage.toFixed(0)}%</span>
                        </div>
                    </CardContent>
                </Card>
                <Card className="lg:col-span-1">
                     <CardHeader><CardTitle className="text-center text-sm font-medium">Overhead Ratio</CardTitle></CardHeader>
                     <CardContent className="h-[200px]"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={overheadRatioData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={60} startAngle={90} endAngle={450}>{overheadRatioData.map((entry, index) => (<Cell key={`cell-${index}`} fill={GENDER_COLORS[index % GENDER_COLORS.length]} />))}</Pie><Tooltip /></PieChart></ResponsiveContainer></CardContent>
                </Card>
                 <Card className="lg:col-span-1">
                     <CardHeader><CardTitle className="text-center text-sm font-medium">Sick Leave</CardTitle></CardHeader>
                     <CardContent className="h-[200px]"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={sickLeaveData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={60} startAngle={90} endAngle={450}>{sickLeaveData.map((entry, index) => (<Cell key={`cell-${index}`} fill={GENDER_COLORS[index % GENDER_COLORS.length]} />))}</Pie><Tooltip /></PieChart></ResponsiveContainer></CardContent>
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
             <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                <Card className="lg:col-span-1"><CardHeader><Skeleton className="h-6 w-2/3 mx-auto" /></CardHeader><CardContent className="h-[200px]"><Skeleton className="h-full w-full" /></CardContent></Card>
                 <Card className="lg:col-span-1"><CardHeader><Skeleton className="h-6 w-2/3 mx-auto" /></CardHeader><CardContent className="h-[200px]"><Skeleton className="h-full w-full" /></CardContent></Card>
                 <Card className="lg:col-span-1"><CardHeader><Skeleton className="h-6 w-2/3 mx-auto" /></CardHeader><CardContent className="h-[200px]"><Skeleton className="h-full w-full" /></CardContent></Card>
                 <Card className="lg:col-span-1"><CardHeader><Skeleton className="h-6 w-2/3 mx-auto" /></CardHeader><CardContent className="h-[200px]"><Skeleton className="h-full w-full" /></CardContent></Card>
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
            getAttendanceByDate(format(month, 'yyyy-MM-dd')) // Example for single day, needs adjustment for month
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
