
import { getSalesOrderById, getCustomers, getProducts, getQuotations, getEstimationById, getProjects } from "@/lib/db";
import { notFound } from "next/navigation";
import { SalesOrderDetailView } from "@/components/sales/sales-order-detail-view";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import type { Quotation } from "@/lib/db";

export default async function SalesOrderDetailPage({ params }: { params: { id: string } }) {
    const [salesOrder, customers, products, quotations, projects] = await Promise.all([
        getSalesOrderById(params.id),
        getCustomers(),
        getProducts(),
        getQuotations(),
        getProjects(),
    ]);

    if (!salesOrder) {
        notFound();
    }

    const customer = customers.find(c => c.name === salesOrder.customer || c.displayName === salesOrder.customer);
    const quotation = quotations.find(q => q.id === salesOrder.quotationId);
    const estimation = quotation ? await getEstimationById(quotation.estimationId) : undefined;


    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
             <div className="flex items-center justify-between space-y-2">
                <Button asChild variant="outline" size="sm">
                    <Link href="/sales/sales-orders">
                        <ChevronLeft className="mr-2 h-4 w-4" />
                        Back to Sales Orders
                    </Link>
                </Button>
            </div>
            <SalesOrderDetailView 
                salesOrder={salesOrder} 
                customer={customer}
                products={products}
                estimation={estimation}
                projects={projects}
            />
        </main>
    )
}
