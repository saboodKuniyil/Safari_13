
'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getCustomers, getInvoices, getPayments } from '@/lib/db';
import type { Customer, Invoice, Payment } from '@/lib/db';
import { CustomersList } from '@/components/crm/customers-list';
import { Skeleton } from '@/components/ui/skeleton';

export default function CustomersPage() {
    const [customers, setCustomers] = React.useState<Customer[]>([]);
    const [invoices, setInvoices] = React.useState<Invoice[]>([]);
    const [payments, setPayments] = React.useState<Payment[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);

    React.useEffect(() => {
        async function fetchData() {
            setIsLoading(true);
            const [customersData, invoicesData, paymentsData] = await Promise.all([
                getCustomers(),
                getInvoices(),
                getPayments()
            ]);
            setCustomers(customersData);
            setInvoices(invoicesData);
            setPayments(paymentsData);
            setIsLoading(false);
        }
        fetchData();
    }, []);

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-4 w-80 mt-2" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-96 w-full" />
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Customers</CardTitle>
                <CardDescription>Manage your organization's customers.</CardDescription>
            </CardHeader>
            <CardContent>
                <CustomersList data={customers} invoices={invoices} payments={payments} />
            </CardContent>
        </Card>
    );
}
