import { getGoodsReceivedNoteById, getBillById, getProducts } from "@/lib/db";
import { notFound } from "next/navigation";
import { GrnDetailView } from "@/components/store/grn-detail-view";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import type { GoodsReceivedNote, Bill, Product } from "@/lib/db";

async function getData(id: string) {
    const grn = await getGoodsReceivedNoteById(id);
    if (!grn) return { grn: null, bill: null, products: [] };
    
    const [bill, products] = await Promise.all([
        getBillById(grn.billId),
        getProducts(),
    ]);

    return { grn, bill, products };
}

export default async function GrnDetailPage({ params }: { params: { id: string } }) {
    const { grn, bill, products } = await getData(params.id);

    if (!grn) {
        notFound();
    }

    return (
        <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <div className="flex items-center justify-between space-y-2">
                <Button asChild variant="outline" size="sm">
                    <Link href="/store/receipts">
                        <ChevronLeft className="mr-2 h-4 w-4" />
                        Back to Goods Received
                    </Link>
                </Button>
            </div>
            <GrnDetailView grn={grn} bill={bill} products={products} />
        </div>
    )
}
