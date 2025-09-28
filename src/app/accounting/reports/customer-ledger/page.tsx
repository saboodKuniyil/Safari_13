

import { CustomerLedgerView } from "@/components/accounting/customer-ledger-view";
import { getCustomers } from '@/lib/db';
import type { Customer } from "@/lib/db";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

async function fetchCustomers(): Promise<Customer[]> {
  return getCustomers();
}

export default async function CustomerLedgerPage() {
  const customers = await fetchCustomers();
  
  return (
    <Card>
      <CardHeader>
          <CardTitle>Customer Ledger</CardTitle>
          <CardDescription>View a detailed transaction history for any customer.</CardDescription>
      </CardHeader>
      <CardContent>
          <CustomerLedgerView customers={customers} />
      </CardContent>
    </Card>
  );
}
