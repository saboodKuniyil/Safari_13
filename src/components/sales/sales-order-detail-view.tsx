
'use client';

import * as React from 'react';
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { SalesOrder, Product, Customer } from "@/lib/db"
import { Button } from "../ui/button"
import { Pencil, Trash2, FileText } from "lucide-react"
import { useModules } from '@/context/modules-context';
import { format, parseISO } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { createInvoiceFromSalesOrder } from '@/app/sales/invoices/actions';
import { useRouter } from 'next/navigation';

const statusColors: Record<SalesOrder['status'], string> = {
  open: 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
  'in-progress': 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300',
  fulfilled: 'bg-green-500/20 text-green-700 dark:text-green-300',
  canceled: 'bg-red-500/20 text-red-700 dark:text-red-300',
};

const formatDate = (dateString: string) => {
    if (!dateString) return 'Not set';
    try {
        const date = parseISO(dateString);
        return format(date, 'MMM dd, yyyy');
    } catch (error) {
        return 'Invalid Date';
    }
};

interface SalesOrderDetailViewProps {
    salesOrder: SalesOrder;
    customer?: Customer;
    products: Product[];
}

export function SalesOrderDetailView({ salesOrder, customer, products }: SalesOrderDetailViewProps) {
    const { currency } = useModules();
    const { toast } = useToast();
    const router = useRouter();
    const [isCreatingInvoice, setIsCreatingInvoice] = React.useState(false);

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);
    
    const handleCreateInvoice = async () => {
        setIsCreatingInvoice(true);
        const result = await createInvoiceFromSalesOrder(salesOrder.id);
        if (result.invoiceId) {
            toast({
                title: 'Success',
                description: result.message,
            });
            router.push(`/sales/invoices/${result.invoiceId}`);
        } else {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: result.message || 'Failed to create invoice.',
            });
        }
        setIsCreatingInvoice(false);
    };


    return (
         <>
            <Card>
                <CardHeader className="p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-3xl font-bold font-headline">{salesOrder.title}</CardTitle>
                            <CardDescription>Sales Order #{salesOrder.id}</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                             {salesOrder.status === 'fulfilled' && (
                                <Button onClick={handleCreateInvoice} disabled={isCreatingInvoice}>
                                    <FileText className="mr-2 h-4 w-4" />
                                    {isCreatingInvoice ? 'Creating...' : 'Create Invoice'}
                                </Button>
                             )}
                             <Button variant="outline" size="icon" disabled>
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Edit Sales Order</span>
                            </Button>
                            <Button variant="destructive" size="icon" disabled>
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Delete Sales Order</span>
                            </Button>
                             <Badge variant="outline" className={`capitalize text-lg border-0 ${statusColors[salesOrder.status]}`}>
                                {salesOrder.status.replace('-', ' ')}
                            </Badge>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6 p-4 pt-0">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                            <p className="font-semibold">Customer</p>
                            <p>{salesOrder.customer}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Order Date</p>
                            <p>{formatDate(salesOrder.orderDate)}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Quotation ID</p>
                            <p className="text-primary hover:underline">{salesOrder.quotationId}</p>
                        </div>
                    </div>

                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Product</TableHead>
                                <TableHead className="text-right">Quantity</TableHead>
                                <TableHead className="text-right">Rate</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {salesOrder.items.map((item, index) => (
                                <TableRow key={index}>
                                    <TableCell className="font-medium">
                                        <div>{item.title}</div>
                                        {item.description && <p className="text-xs text-muted-foreground mt-1">{item.description}</p>}
                                    </TableCell>
                                    <TableCell className="text-right">{item.quantity}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.rate)}</TableCell>
                                    <TableCell className="text-right font-semibold">{formatCurrency(item.quantity * item.rate)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>

                     <div className="flex justify-end">
                        <div className="w-64 space-y-2">
                            <div className="flex justify-between font-bold text-lg border-t pt-2">
                                <span>Total Amount:</span>
                                <span>{formatCurrency(salesOrder.totalCost)}</span>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </>
    )
}
