

"use client"

import * as React from 'react';
import { CreateGrnForm } from "@/components/store/create-grn-form";
import { getBills, getProducts } from "@/lib/db";
import { Skeleton } from '@/components/ui/skeleton';
import type { Bill, Product } from '@/lib/db';

export default function NewGrnPage() {
    const [data, setData] = React.useState<{ bills: Bill[], products: Product[] } | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);

    React.useEffect(() => {
        async function loadData() {
            setIsLoading(true);
            const [bills, products] = await Promise.all([
                getBills(),
                getProducts()
            ]);
            setData({ bills, products });
            setIsLoading(false);
        }
        loadData();
    }, []);


    if (isLoading || !data) {
        return (
             <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-96 w-full" />
            </div>
        )
    }

    return (
        <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <CreateGrnForm bills={data.bills} products={data.products} />
        </div>
    );
}
