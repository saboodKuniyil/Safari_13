
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getCustomers, getInvoices, getPayments } from '@/lib/db';
import type { Customer, Invoice, Payment } from '@/lib/db';
import { CustomersList } from '@/components/customers/customers-list';

async function fetchData() {
    const [customers, invoices, payments] = await Promise.all([
        getCustomers(),
        getInvoices(),
        getPayments()
    ]);
    return { customers, invoices, payments };
}

export default async function CustomersPage() {
    const { customers, invoices, payments } = await fetchData();
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <Card>
                <CardHeader>
                    <CardTitle>Customers</CardTitle>
                    <CardDescription>Manage your organization's customers.</CardDescription>
                </CardHeader>
                <CardContent>
                    <CustomersList data={customers} invoices={invoices} payments={payments} />
                </CardContent>
            </Card>
        </main>
    );
}
