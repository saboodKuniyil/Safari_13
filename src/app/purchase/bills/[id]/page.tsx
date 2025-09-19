import { getBillById, getProducts, getVendors } from "@/lib/db";
import { notFound } from "next/navigation";
import { BillDetailView } from "@/components/purchase/bill-detail-view";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";

export default async function BillDetailPage({ params }: { params: { id: string } }) {
    const [bill, products, vendors] = await Promise.all([
        getBillById(params.id),
        getProducts(),
        getVendors()
    ]);

    if (!bill) {
        notFound();
    }

    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
             <div className="flex items-center justify-between space-y-2">
                <Button asChild variant="outline" size="sm">
                    <Link href="/purchase/bills">
                        <ChevronLeft className="mr-2 h-4 w-4" />
                        Back to Bills
                    </Link>
                </Button>
            </div>
            <BillDetailView bill={bill} products={products} vendors={vendors} />
        </main>
    )
}
