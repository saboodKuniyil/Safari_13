
import { getProductById, getProducts, getBills, getInvoices, getDespatches, getUnits } from "@/lib/db";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/purchase/product-detail-view";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import type { UnitOfMeasure } from "@/lib/db";

export default async function ProductDetailPage({ params }: { params: { id: string } }) {
    const [product, allProducts, bills, invoices, despatches, allUoms] = await Promise.all([
        getProductById(params.id),
        getProducts(),
        getBills(),
        getInvoices(),
        getDespatches(),
        getUnits(),
    ]);

    if (!product) {
        notFound();
    }
    
    const units = allUoms.flatMap(uom => uom.units);

    return (
        <div className="flex-1 space-y-4 p-2 md:p-4 pt-4">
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
                units={units}
                allUoms={allUoms}
            />
        </div>
    )
}
