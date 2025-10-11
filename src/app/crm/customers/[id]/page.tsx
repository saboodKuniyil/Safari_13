
import { getCustomerById, getInvoices, getPayments } from '@/lib/db';
import type { Customer, Invoice, Payment } from "@/lib/db";
import { notFound } from 'next/navigation';
import { CustomerDetailView } from '@/components/crm/customer-detail-view';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ChevronLeft } from 'lucide-react';

async function getData(id: string) {
    const [customer, invoices, payments] = await Promise.all([
        getCustomerById(id),
        getInvoices(),
        getPayments(),
    ]);
    return { customer, invoices, payments };
}


export default async function CustomerDetailPage({ params }: { params: { id: string } }) {
  const { customer, invoices, payments } = await getData(params.id);
  
  if (!customer) {
    notFound();
  }

  const customerInvoices = invoices.filter(inv => inv.customer === customer.displayName);
  const customerPayments = payments.filter(p => p.customerId === customer.id);

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
         <Button asChild variant="outline" size="sm">
            <Link href="/crm/customers">
                <ChevronLeft className="mr-2 h-4 w-4" />
                Back to Customers
            </Link>
        </Button>
      </div>
      <CustomerDetailView 
        customer={customer} 
        invoices={customerInvoices} 
        payments={customerPayments} 
      />
    </main>
  );
}
