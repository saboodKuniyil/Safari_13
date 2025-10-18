
import { getPurchaseOrderById, getVendors, getProducts } from "@/lib/db";
import { notFound } from "next/navigation";
import { PurchaseOrderDetailView } from "@/components/purchase/purchase-order-detail-view";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";

export default async function PurchaseOrderDetailPage({ params }: { params: { id: string } }) {
    const [purchaseOrder, vendors, products] = await Promise.all([
        getPurchaseOrderById(params.id),
        getVendors(),
        getProducts()
    ]);

    if (!purchaseOrder) {
        notFound();
    }

    const vendor = vendors.find(v => v.id === purchaseOrder.vendorId);

    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
             <div className="flex items-center justify-between space-y-2">
                <Button asChild variant="outline" size="sm">
                    <Link href="/purchase/orders">
                        <ChevronLeft className="mr-2 h-4 w-4" />
                        Back to Purchase Orders
                    </Link>
                </Button>
            </div>
            <PurchaseOrderDetailView 
                purchaseOrder={purchaseOrder} 
                vendor={vendor}
                products={products}
            />
        </main>
    )
}
