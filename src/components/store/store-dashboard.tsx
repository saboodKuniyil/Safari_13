
'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useModules } from "@/context/modules-context";
import { Package, AlertTriangle, Truck, Receipt } from "lucide-react";
import type { Product, Despatch, GoodsReceivedNote, Task, Project, Bill } from "@/lib/db";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import Link from 'next/link';
import { format } from 'date-fns';

interface StoreDashboardProps {
    products: Product[];
    despatches: Despatch[];
    grns: GoodsReceivedNote[];
    tasks: Task[];
    projects: Project[];
    bills: Bill[];
}

export function StoreDashboard({ products, despatches, grns, tasks, projects, bills }: StoreDashboardProps) {
    const { currency } = useModules();

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    const totalStockValue = React.useMemo(() => {
        return products.reduce((acc, p) => acc + (p.stock * p.purchasePrice), 0);
    }, [products]);

    const lowStockItems = React.useMemo(() => {
        return products.filter(p => p.reorderLevel && p.stock < p.reorderLevel).length;
    }, [products]);
    
    const recentDespatches = React.useMemo(() => {
        return [...despatches].sort((a,b) => new Date(b.despatchDate).getTime() - new Date(a.despatchDate).getTime()).slice(0, 5);
    }, [despatches]);
    
    const recentGrns = React.useMemo(() => {
        return [...grns].sort((a,b) => new Date(b.grnDate).getTime() - new Date(a.grnDate).getTime()).slice(0, 5);
    }, [grns]);

    const stats = [
        { title: 'Total Stock Value', value: formatCurrency(totalStockValue), Icon: Package, href: '/store/products' },
        { title: 'Product Variants', value: products.length, Icon: Package, href: '/store/products' },
        { title: 'Low Stock Items', value: lowStockItems, Icon: AlertTriangle, href: '/store/products' },
    ];
    
    return (
        <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
                {stats.map(stat => (
                    <Card key={stat.title}>
                        <Link href={stat.href}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                                <stat.Icon className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{stat.value}</div>
                            </CardContent>
                        </Link>
                    </Card>
                ))}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center"><Truck className="mr-2 h-5 w-5" />Recent Despatches</CardTitle>
                        <CardDescription>Latest materials sent out from the store.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Task</TableHead>
                                    <TableHead className="text-right">Total Cost</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recentDespatches.map(d => {
                                    const task = tasks.find(t => t.id === d.taskId);
                                    return (
                                        <TableRow key={d.id}>
                                            <TableCell>{format(new Date(d.despatchDate), 'dd MMM yyyy')}</TableCell>
                                            <TableCell>{task?.title}</TableCell>
                                            <TableCell className="text-right font-mono">{formatCurrency(d.totalCost)}</TableCell>
                                        </TableRow>
                                    )
                                })}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center"><Receipt className="mr-2 h-5 w-5" />Recent Goods Received</CardTitle>
                        <CardDescription>Latest items received into the store.</CardDescription>
                    </CardHeader>
                    <CardContent>
                         <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Bill #</TableHead>
                                    <TableHead className="text-right">Items</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                 {recentGrns.map(grn => (
                                    <TableRow key={grn.id}>
                                        <TableCell>{format(new Date(grn.grnDate), 'dd MMM yyyy')}</TableCell>
                                        <TableCell>{grn.billId}</TableCell>
                                        <TableCell className="text-right">{grn.items.reduce((acc, i) => acc + i.receivedQuantity, 0)}</TableCell>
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
