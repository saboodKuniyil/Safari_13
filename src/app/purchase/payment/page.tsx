
import { PaymentsList } from "@/components/purchase/payments-list";
import { getPurchasePayments, getVendors } from '@/lib/db';
import type { PurchasePayment, Vendor } from "@/lib/db";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

async function fetchData() {
  const [payments, vendors] = await Promise.all([
    getPurchasePayments(),
    getVendors()
  ]);
  return { payments, vendors };
}

export default async function PaymentsPage() {
  const { payments, vendors } = await fetchData();

  return (
    <Card>
        <CardHeader>
            <CardTitle>Payments Made</CardTitle>
            <CardDescription>A log of all payments made to vendors.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <PaymentsList data={payments} vendors={vendors} />
      </CardContent>
    </Card>
  );
}
