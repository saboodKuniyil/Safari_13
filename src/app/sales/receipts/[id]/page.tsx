
import { getPaymentById, getCustomers, getInvoices } from "@/lib/db";
import { notFound } from "next/navigation";
import { PaymentDetailView } from "@/components/sales/payment-detail-view";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";

export default async function PaymentDetailPage({ params }: { params: { id: string } }) {
    const [payment, customers, invoices] = await Promise.all([
        getPaymentById(params.id),
        getCustomers(),
        getInvoices()
    ]);

    if (!payment) {
        notFound();
    }

    const customer = customers.find(c => c.id === payment.customerId);

    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
             <div className="flex items-center justify-between space-y-2">
                <Button asChild variant="outline" size="sm">
                    <Link href="/sales/receipts">
                        <ChevronLeft className="mr-2 h-4 w-4" />
                        Back to Payments
                    </Link>
                </Button>
            </div>
            <PaymentDetailView 
                payment={payment} 
                customer={customer}
                invoices={invoices}
            />
        </main>
    )
}
