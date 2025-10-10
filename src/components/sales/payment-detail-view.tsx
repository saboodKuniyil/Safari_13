
'use client';

import * as React from 'react';
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { Payment, Invoice, Customer } from "@/lib/db"
import { Button } from "../ui/button"
import { Pencil, Trash2 } from "lucide-react"
import { useModules } from '@/context/modules-context';
import { DeletePaymentDialog } from './delete-payment-dialog';
import { format, parseISO } from 'date-fns';

const formatDate = (dateString: string) => {
    if (!dateString) return 'Not set';
    try {
        const date = parseISO(dateString);
        return format(date, 'MMM dd, yyyy');
    } catch (error) {
        return 'Invalid Date';
    }
};

interface PaymentDetailViewProps {
    payment: Payment;
    customer?: Customer;
    invoices: Invoice[];
}

export function PaymentDetailView({ payment, customer, invoices }: PaymentDetailViewProps) {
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
                            <CardTitle className="text-3xl font-bold font-headline">Payment #{payment.id}</CardTitle>
                            <CardDescription>From: {customer?.name || payment.customerId}</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                             <Button variant="outline" size="icon" disabled>
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Edit Payment</span>
                            </Button>
                            <Button variant="destructive" size="icon" onClick={() => setIsDeleteDialogOpen(true)}>
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Delete Payment</span>
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6 p-4 pt-0">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                            <p className="font-semibold">Payment Date</p>
                            <p>{formatDate(payment.paymentDate)}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Payment Method</p>
                            <p>{payment.paymentMethod}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Total Amount</p>
                            <p className="font-bold text-lg">{formatCurrency(payment.amount)}</p>
                        </div>
                    </div>

                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Invoice #</TableHead>
                                <TableHead>Invoice Date</TableHead>
                                <TableHead className="text-right">Original Amount</TableHead>
                                <TableHead className="text-right">Discount</TableHead>
                                <TableHead className="text-right">Amount Paid</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {payment.invoices.map((applied, index) => {
                                const invoice = invoices.find(i => i.id === applied.invoiceId);
                                return (
                                    <TableRow key={index}>
                                        <TableCell className="font-medium">{applied.invoiceId}</TableCell>
                                        <TableCell>{invoice ? formatDate(invoice.invoiceDate) : 'N/A'}</TableCell>
                                        <TableCell className="text-right">{invoice ? formatCurrency(invoice.totalAmount) : 'N/A'}</TableCell>
                                        <TableCell className="text-right text-muted-foreground">{formatCurrency(applied.discount || 0)}</TableCell>
                                        <TableCell className="text-right font-semibold">{formatCurrency(applied.amount)}</TableCell>
                                    </TableRow>
                                )
                            })}
                        </TableBody>
                    </Table>

                    {payment.notes && (
                        <div className="pt-4 border-t">
                            <h4 className="font-semibold mb-2">Notes</h4>
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{payment.notes}</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            <DeletePaymentDialog
                isOpen={isDeleteDialogOpen}
                setIsOpen={setIsDeleteDialogOpen}
                payment={payment}
            />
        </>
    )
}
