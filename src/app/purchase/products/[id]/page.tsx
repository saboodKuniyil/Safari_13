import { getProductById, getProducts, getBills, getInvoices, getDespatches } from "@/lib/db";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/purchase/product-detail-view";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";

export default async function ProductDetailPage({ params }: { params: { id: string } }) {
    const [product, allProducts, bills, invoices, despatches] = await Promise.all([
        getProductById(params.id),
        getProducts(),
        getBills(),
        getInvoices(),
        getDespatches(),
    ]);

    if (!product) {
        notFound();
    }

    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
             <div className="flex items-center justify-between space-y-2">
                <Button asChild variant="outline" size="sm">
                    <Link href="/purchase/products">
                        <ChevronLeft className="mr-2 h-4 w-4" />
                        Back to Products
                    </Link>
                </Button>
            </div>
            <ProductDetailView 
                product={product} 
                allProducts={allProducts}
                bills={bills}
                invoices={invoices}
                despatches={despatches}
            />
        </main>
    )
}
