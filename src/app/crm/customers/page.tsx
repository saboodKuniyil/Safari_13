
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getCustomers } from '@/lib/db';
import type { Customer } from '@/lib/db';
import { CustomersList } from '@/components/crm/customers-list';

async function fetchCustomers(): Promise<Customer[]> {
    return getCustomers();
}

export default async function CustomersPage() {
    const customers = await fetchCustomers();
    return (
        <Card>
            <CardHeader>
                <CardTitle>Customers</CardTitle>
                <CardDescription>Manage your organization's customers.</CardDescription>
            </CardHeader>
            <CardContent>
                <CustomersList data={customers} />
            </CardContent>
        </Card>
    );
}
