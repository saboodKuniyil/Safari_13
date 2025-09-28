

import { VendorLedgerView } from "@/components/accounting/vendor-ledger-view";
import { getVendors } from '@/lib/db';
import type { Vendor } from "@/lib/db";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

async function fetchVendors(): Promise<Vendor[]> {
  return getVendors();
}

export default async function VendorLedgerPage() {
  const vendors = await fetchVendors();
  
  return (
    <Card>
      <CardHeader>
          <CardTitle>Vendor Ledger</CardTitle>
          <CardDescription>View a detailed transaction history for any vendor.</CardDescription>
      </CardHeader>
      <CardContent>
          <VendorLedgerView vendors={vendors} />
      </CardContent>
    </Card>
  );
}
