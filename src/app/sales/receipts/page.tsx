

import { PaymentsList } from "@/components/sales/sales-receipts-list";
import { getPayments, getCustomers } from '@/lib/db';
import type { Payment, Customer } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

async function fetchData() {
  const [payments, customers] = await Promise.all([
    getPayments(),
    getCustomers()
  ]);
  return { payments, customers };
}

export default async function PaymentsPage() {
  const { payments, customers } = await fetchData();

  return (
    <Card>
        <CardHeader>
            <CardTitle>Payments Received</CardTitle>
            <CardDescription>A log of all payments received from customers.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <PaymentsList data={payments} customers={customers} />
      </CardContent>
    </Card>
  );
}
