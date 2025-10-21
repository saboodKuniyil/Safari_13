
'use client';

import * as React from 'react';
import { getVendors, getProducts, getUnits } from "@/lib/db";
import { CreateManualBillForm } from "@/components/purchase/create-manual-bill-form";
import type { Vendor, Product, Unit } from "@/lib/db";
import { Skeleton } from '@/components/ui/skeleton';

export default function NewBillPage() {
    const [data, setData] = React.useState<{ vendors: Vendor[], products: Product[], units: Unit[] } | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);

    const fetchData = React.useCallback(async () => {
        setIsLoading(true);
        const [vendors, products, units] = await Promise.all([
            getVendors(),
            getProducts(),
            getUnits()
        ]);
        setData({ vendors, products, units });
        setIsLoading(false);
    }, []);

    React.useEffect(() => {
        fetchData();
    }, [fetchData]);

    if (isLoading || !data) {
        return (
            <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-64 w-full" />
            </main>
        )
    }

    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <CreateManualBillForm 
                vendors={data.vendors} 
                products={data.products} 
                units={data.units}
                onVendorCreated={fetchData}
                onProductCreated={fetchData}
            />
        </main>
    )
}
