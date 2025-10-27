

'use client';

import * as React from 'react';
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { Invoice, Product, Customer } from "@/lib/db"
import { Button } from "../ui/button"
import { Pencil, Trash2, Receipt } from "lucide-react"
import { useModules } from '@/context/modules-context';
import { DeleteInvoiceDialog } from './delete-invoice-dialog';
import { EditInvoiceDialog } from './edit-invoice-dialog';
import { parseISO, format } from 'date-fns';
import Link from 'next/link';

const statusColors: Record<Invoice['status'], string> = {
  draft: 'bg-gray-500/20 text-gray-700 dark:text-gray-300',
  sent: 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
  paid: 'bg-green-500/20 text-green-700 dark:text-green-300',
  overdue: 'bg-red-500/20 text-red-700 dark:text-red-300',
  'partially-paid': 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300',
};

const formatDate = (dateString: string) => {
    if (!dateString) return 'Not set';
    try {
        const [year, month, day] = dateString.split('T')[0].split('-').map(Number);
        const date = new Date(Date.UTC(year, month - 1, day));
        return format(date, 'MMM dd, yyyy');
    } catch (error) {
        return 'Invalid Date';
    }
};

interface InvoiceDetailViewProps {
    invoice: Invoice;
    customer?: Customer;
    products: Product[];
}

export function InvoiceDetailView({ invoice, customer, products }: InvoiceDetailViewProps) {
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const { currency } = useModules();

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);


    return (
         <>
            <Card>
                <CardHeader className="p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-3xl font-bold font-headline">{invoice.title}</CardTitle>
                            <CardDescription>Invoice #{invoice.id}</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                             {(invoice.status === 'sent' || invoice.status === 'overdue' || invoice.status === 'partially-paid') && (
                                <Button asChild>
                                    <Link href={{
                                        pathname: '/sales/receipts/new',
                                        query: { 
                                            invoiceId: invoice.id, 
                                            customerId: customer?.id,
                                            amount: invoice.totalAmount 
                                        }
                                    }}>
                                        <Receipt className="mr-2 h-4 w-4" />
                                        Receive Payment
                                    </Link>
                                </Button>
                            )}
                             <Button variant="outline" size="icon" onClick={() => setIsEditDialogOpen(true)}>
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Edit Invoice</span>
                            </Button>
                            <Button variant="destructive" size="icon" onClick={() => setIsDeleteDialogOpen(true)}>
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Delete Invoice</span>
                            </Button>
                             <Badge variant="outline" className={`capitalize text-lg border-0 ${statusColors[invoice.status]}`}>
                                {invoice.status.replace('-', ' ')}
                            </Badge>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6 p-4 pt-0">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                            <p className="font-semibold">Customer</p>
                            <p>{invoice.customer}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Invoice Date</p>
                            <p>{formatDate(invoice.invoiceDate)}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Due Date</p>
                            <p>{formatDate(invoice.dueDate)}</p>
                        </div>
                         {invoice.salesOrderId && (
                            <div>
                                <p className="font-semibold">Sales Order</p>
                                <p className="text-primary hover:underline">{invoice.salesOrderId}</p>
                            </div>
                        )}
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
                            {invoice.items.map((item, index) => (
                                <TableRow key={index}>
                                    <TableCell className="font-medium">
                                        <div>{item.title || item.name}</div>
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
                                <span>{formatCurrency(invoice.totalAmount)}</span>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <EditInvoiceDialog 
                isOpen={isEditDialogOpen}
                setIsOpen={setIsEditDialogOpen}
                invoice={invoice}
                products={products}
            />
            <DeleteInvoiceDialog
                isOpen={isDeleteDialogOpen}
                setIsOpen={setIsDeleteDialogOpen}
                invoice={invoice}
            />
        </>
    )
}
