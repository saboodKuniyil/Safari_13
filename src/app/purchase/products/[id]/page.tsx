

import { getProductById, getProducts, getBills, getInvoices, getDespatches, getUnits } from "@/lib/db";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/purchase/product-detail-view";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import type { Unit, UnitOfMeasure, StockTransaction, LastPurchase } from "@/lib/db";
import { parseISO } from "date-fns";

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

    const stockValue = product.stock * product.purchasePrice;

    const lastPurchaseBill = bills
        .filter(bill => bill.items.some(item => item.productId === product.id))
        .sort((a, b) => parseISO(b.billDate).getTime() - parseISO(a.billDate).getTime())[0];
    
    const lastPurchaseItem = lastPurchaseBill?.items.find(item => item.productId === product.id);
    const lastPurchase: LastPurchase | null = lastPurchaseItem ? { unitPrice: lastPurchaseItem.unitPrice } : null;

    const stockTransactions: StockTransaction[] = [];
    
    bills.forEach(bill => {
        bill.items.forEach(item => {
            if (item.productId === product.id) {
                stockTransactions.push({
                    date: parseISO(bill.billDate),
                    type: 'Purchase',
                    documentId: bill.id,
                    quantityIn: item.quantity,
                    quantityOut: 0,
                    value: item.quantity * item.unitPrice,
                });
            }
        });
    });

    invoices.forEach(invoice => {
        invoice.items.forEach(item => {
            if (item.id === product.id) {
                stockTransactions.push({
                    date: parseISO(invoice.invoiceDate),
                    type: 'Sale',
                    documentId: invoice.id,
                    quantityIn: 0,
                    quantityOut: item.quantity,
                    value: item.quantity * product.purchasePrice, // Cost of goods sold
                });
            }
        });
    });

    despatches.forEach(despatch => {
        despatch.items.forEach(item => {
            if (item.productId === product.id) {
                 stockTransactions.push({
                    date: parseISO(despatch.despatchDate),
                    type: 'Despatch',
                    documentId: despatch.id,
                    quantityIn: 0,
                    quantityOut: item.quantity,
                    value: item.quantity * item.cost,
                });
            }
        });
    });

    const sortedTransactions = stockTransactions.sort((a,b) => a.date.getTime() - b.date.getTime());

    let balanceValue = 0;
    const transactionsWithBalance = sortedTransactions.map(tx => {
        balanceValue += (tx.quantityIn > 0 ? tx.value : -tx.value);
        return { ...tx, balance: balanceValue };
    });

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
                stockValue={stockValue}
                lastPurchase={lastPurchase}
                transactions={transactionsWithBalance}
            />
        </div>
    )
}
