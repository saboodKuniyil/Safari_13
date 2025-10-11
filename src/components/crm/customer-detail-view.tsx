
'use client';

import * as React from 'react';
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { Customer, Invoice, Payment } from "@/lib/db"
import { Button } from "../ui/button"
import { Edit, Trash2, Building, Mail, Phone, MapPin, DollarSign } from "lucide-react"
import { EditCustomerDialog } from "./edit-customer-dialog"
import { DeleteCustomerDialog } from "./delete-customer-dialog"
import { useModules } from '@/context/modules-context';
import Link from 'next/link';
import { format } from 'date-fns';

interface CustomerDetailViewProps {
    customer: Customer;
    invoices: Invoice[];
    payments: Payment[];
}

export function CustomerDetailView({ customer, invoices, payments }: CustomerDetailViewProps) {
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const { currency } = useModules();

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);
    
    const totalBilled = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
    const balance = totalBilled - totalPaid;

    return (
        <>
            <div className="flex justify-end gap-2 mb-4">
                <Button variant="outline" onClick={() => setIsEditDialogOpen(true)}>
                    <Edit className="mr-2 h-4 w-4" />
                    Edit Customer
                </Button>
                <Button variant="destructive" onClick={() => setIsDeleteDialogOpen(true)}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Customer
                </Button>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
                <div className="md:col-span-1 space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>{customer.displayName}</CardTitle>
                            <CardDescription>Contact Information</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3 text-sm">
                            <div className="flex items-center gap-2"><Building className="h-4 w-4 text-muted-foreground" /> <span>{customer.companyName || 'N/A'}</span></div>
                            <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" /> <a href={`mailto:${customer.email}`} className="text-primary hover:underline">{customer.email}</a></div>
                            <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" /> <span>{customer.workPhone || customer.phone || 'N/A'}</span></div>
                            <div className="flex items-start gap-2"><MapPin className="h-4 w-4 text-muted-foreground mt-1" /> <span className="whitespace-pre-wrap">{customer.address || 'N/A'}</span></div>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle>Financials</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <div className="flex justify-between"><span>Total Billed:</span><span className="font-medium">{formatCurrency(totalBilled)}</span></div>
                            <div className="flex justify-between"><span>Total Paid:</span><span className="font-medium text-green-600">{formatCurrency(totalPaid)}</span></div>
                            <div className="flex justify-between font-bold border-t pt-2 mt-2"><span>Balance Due:</span><span>{formatCurrency(balance)}</span></div>
                        </CardContent>
                    </Card>
                </div>

                <div className="md:col-span-2 space-y-4">
                     <Card>
                        <CardHeader>
                            <CardTitle>Recent Invoices</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <Table>
                                <TableHeader><TableRow><TableHead>Invoice #</TableHead><TableHead>Date</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {invoices.slice(0,5).map(inv => (
                                        <TableRow key={inv.id}>
                                            <TableCell><Link href={`/sales/invoices/${inv.id}`} className="text-primary hover:underline">{inv.id}</Link></TableCell>
                                            <TableCell>{format(new Date(inv.invoiceDate), 'dd MMM yyyy')}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(inv.totalAmount)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Recent Payments</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <Table>
                                <TableHeader><TableRow><TableHead>Payment #</TableHead><TableHead>Date</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {payments.slice(0,5).map(p => (
                                        <TableRow key={p.id}>
                                            <TableCell><Link href={`/sales/receipts/${p.id}`} className="text-primary hover:underline">{p.id}</Link></TableCell>
                                            <TableCell>{format(new Date(p.paymentDate), 'dd MMM yyyy')}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(p.amount)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <EditCustomerDialog isOpen={isEditDialogOpen} setIsOpen={setIsEditDialogOpen} customer={customer} />
            <DeleteCustomerDialog isOpen={isDeleteDialogOpen} setIsOpen={setIsDeleteDialogOpen} customer={customer} />
        </>
    )
}
