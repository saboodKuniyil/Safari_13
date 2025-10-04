

import { VendorLedgerView } from "@/components/accounting/vendor-ledger-view";
import { getVendors } from '@/lib/db';
import type { Vendor } from "@/lib/db";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

async function fetchVendors(): Promise<Vendor[]> {
  return getVendors();
}

function VendorLedgerSkeleton() {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Vendor Ledger</CardTitle>
                <CardDescription>View a detailed transaction history for any vendor.</CardDescription>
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

export default async function VendorLedgerPage() {
  const vendors = await fetchVendors();
  
  return (
    <div className="space-y-4">
        <div className="flex items-center justify-between">
            <Button asChild variant="outline" size="sm">
                <Link href="/purchase/vendors">
                    <ChevronLeft className="mr-2 h-4 w-4" />
                    Back to Vendors
                </Link>
            </Button>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Vendor Ledger</CardTitle>
                <CardDescription>View a detailed transaction history for any vendor.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Suspense fallback={<VendorLedgerSkeleton />}>
                    <VendorLedgerView vendors={vendors} />
                </Suspense>
            </CardContent>
        </Card>
    </div>
  );
}
