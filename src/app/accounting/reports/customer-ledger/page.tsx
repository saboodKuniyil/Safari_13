

import { CustomerLedgerView } from "@/components/accounting/customer-ledger-view";
import { getCustomers } from '@/lib/db';
import type { Customer } from "@/lib/db";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

async function fetchCustomers(): Promise<Customer[]> {
  return getCustomers();
}

function CustomerLedgerSkeleton() {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Customer Ledger</CardTitle>
                <CardDescription>View a detailed transaction history for any customer.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="animate-pulse space-y-4">
                    <div className="h-10 bg-muted rounded-md"></div>
                    <div className="h-40 bg-muted rounded-md"></div>
                </div>
            </CardContent>
        </Card>
    )
}

export default async function CustomerLedgerPage() {
  const customers = await fetchCustomers();
  
  return (
    <div className="space-y-4">
         <div className="flex items-center justify-between">
            <Button asChild variant="outline" size="sm">
                <Link href="/crm/customers">
                    <ChevronLeft className="mr-2 h-4 w-4" />
                    Back to Customers
                </Link>
            </Button>
        </div>
        <Card>
        <CardHeader>
            <CardTitle>Customer Ledger</CardTitle>
            <CardDescription>View a detailed transaction history for any customer.</CardDescription>
        </CardHeader>
        <CardContent>
            <Suspense fallback={<CustomerLedgerSkeleton />}>
                <CustomerLedgerView customers={customers} />
            </Suspense>
        </CardContent>
        </Card>
    </div>
  );
}
