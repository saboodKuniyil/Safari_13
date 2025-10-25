
'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getVendors, getBills } from '@/lib/db';
import type { Vendor, Bill } from '@/lib/db';
import { VendorsList } from '@/components/purchase/vendors-list';
import { Skeleton } from '@/components/ui/skeleton';

export default function VendorsPage() {
    const [vendors, setVendors] = React.useState<Vendor[]>([]);
    const [bills, setBills] = React.useState<Bill[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);

    React.useEffect(() => {
        async function fetchData() {
            setIsLoading(true);
            const [vendorsData, billsData] = await Promise.all([
                getVendors(),
                getBills(),
            ]);
            setVendors(vendorsData);
            setBills(billsData);
            setIsLoading(false);
        }
        fetchData();
    }, []);

  return (
    <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <Card>
            <CardHeader>
                <CardTitle>Vendors</CardTitle>
                <CardDescription>Manage your organization's vendors.</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? <Skeleton className="h-96 w-full" /> : <VendorsList data={vendors} bills={bills} />}
            </CardContent>
        </Card>
    </div>
  );
}
