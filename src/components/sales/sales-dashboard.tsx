
'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatCurrency } from '@/lib/utils';
import type { Invoice, Payment, Customer } from "@/lib/db";
import { useModules } from "@/context/modules-context";
import { BarChart, PieChart, DonutChart } from 'recharts';
import { SalesByCustomerChart } from './charts/sales-by-customer-chart';
import { MonthlySalesChart } from './charts/monthly-sales-chart';
import { InvoiceStatusChart } from './charts/invoice-status-chart';
import { parseISO } from 'date-fns';

interface SalesDashboardProps {
    invoices: Invoice[];
    payments: Payment[];
    customers: Customer[];
}

export function SalesDashboard({ invoices, payments, customers }: SalesDashboardProps) {
    const { currency } = useModules();

    const totalRevenue = invoices.reduce((acc, inv) => acc + inv.totalAmount, 0);
    const totalReceived = payments.reduce((acc, p) => acc + p.amount, 0);
    const outstanding = totalRevenue - totalReceived;

    const stats = [
        { title: "Total Billed Revenue", value: formatCurrency(totalRevenue, currency?.code) },
        { title: "Total Payments Received", value: formatCurrency(totalReceived, currency?.code) },
        { title: "Outstanding Receivables", value: formatCurrency(outstanding, currency?.code) },
        { title: "Number of Invoices", value: invoices.length },
    ];
    
    const monthlySalesData = React.useMemo(() => {
        const salesByMonth: { [key: string]: number } = {};
        invoices.forEach(inv => {
            const month = parseISO(inv.invoiceDate).toLocaleString('default', { month: 'short' });
            salesByMonth[month] = (salesByMonth[month] || 0) + inv.totalAmount;
        });
        return Object.entries(salesByMonth).map(([name, sales]) => ({ name, sales })).reverse();
    }, [invoices]);

    const salesByCustomerData = React.useMemo(() => {
        const salesByCustomer: { [key: string]: number } = {};
        invoices.forEach(inv => {
            const customerName = customers.find(c => c.name === inv.customer)?.displayName || inv.customer;
            salesByCustomer[customerName] = (salesByCustomer[customerName] || 0) + inv.totalAmount;
        });
        return Object.entries(salesByCustomer)
            .map(([name, value]) => ({ name, value }))
            .sort((a,b) => b.value - a.value)
            .slice(0, 5); // Top 5 customers
    }, [invoices, customers]);
    
     const invoiceStatusData = React.useMemo(() => {
        const statusCounts: { [key: string]: number } = { draft: 0, sent: 0, paid: 0, overdue: 0 };
        invoices.forEach(inv => {
            statusCounts[inv.status] = (statusCounts[inv.status] || 0) + 1;
        });
        return Object.entries(statusCounts).map(([name, value]) => ({ name, value }));
    }, [invoices]);

    return (
        <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {stats.map(stat => (
                    <Card key={stat.title}>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stat.value}</div>
                        </CardContent>
                    </Card>
                ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                <Card className="lg:col-span-3">
                    <CardHeader>
                        <CardTitle>Monthly Sales</CardTitle>
                        <CardDescription>A summary of sales revenue per month.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                        <MonthlySalesChart data={monthlySalesData} />
                    </CardContent>
                </Card>
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Sales by Customer</CardTitle>
                        <CardDescription>Top 5 customers by sales volume.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                       <SalesByCustomerChart data={salesByCustomerData} />
                    </CardContent>
                </Card>
            </div>
             <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                 <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Invoice Status</CardTitle>
                        <CardDescription>A breakdown of all invoices by their current status.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                       <InvoiceStatusChart data={invoiceStatusData} />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
