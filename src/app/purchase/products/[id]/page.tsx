

import { getProductById, getProducts, getBills, getInvoices, getDespatches, getUnits, getGoodsReceivedNotes } from "@/lib/db";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/purchase/product-detail-view";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import type { Unit, UnitOfMeasure, StockTransaction, LastPurchase, Product, ProductCategory } from "@/lib/db";
import { parseISO } from "date-fns";
import { getProductCategories } from "@/lib/db";

const getConversionFactor = (unitName: string, baseUnitName: string, allUoms: UnitOfMeasure[]): number => {
    if (unitName === baseUnitName) return 1;
    const uomGroup = allUoms.find(uom => uom.baseUnit === baseUnitName);
    if (!uomGroup) return 1;
    const unit = uomGroup.units.find((u: Unit) => u.name === unitName || u.abbreviation === unitName);
    return unit?.factor || 1;
};

const convertToUnit = (quantity: number, fromUnitName: string, toUnitName: string, allUoms: UnitOfMeasure[], baseUnitName: string): number => {
    const fromFactor = getConversionFactor(fromUnitName, baseUnitName, allUoms);
    const toFactor = getConversionFactor(toUnitName, baseUnitName, allUoms);

    if (toFactor === 0) {
        console.error("Cannot convert to a unit with a factor of 0.");
        return quantity;
    }
    
    const quantityInBase = quantity * fromFactor;
    return quantityInBase / toFactor;
};


export default async function ProductDetailPage({ params }: { params: { id: string } }) {
    const [product, allProducts, bills, invoices, despatches, allUoms, productCategories, grns] = await Promise.all([
        getProductById(params.id),
        getProducts(),
        getBills(),
        getInvoices(),
        getDespatches(),
        getUnits(),
        getProductCategories(),
        getGoodsReceivedNotes(),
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
    
    grns.forEach(grn => {
        const bill = bills.find(b => b.id === grn.billId);
        grn.items.forEach(item => {
            if (item.productId === product.id) {
                const billItem = bill?.items.find(bi => bi.productId === item.productId);
                const unitPrice = billItem?.unitPrice || 0;
                stockTransactions.push({
                    date: parseISO(grn.grnDate),
                    type: 'Purchase',
                    documentId: grn.id,
                    quantityIn: item.receivedQuantity,
                    quantityOut: 0,
                    value: item.receivedQuantity * unitPrice,
                });
            }
        });
    });

    invoices.forEach(invoice => {
        invoice.items.forEach(item => {
            if (item.id === product.id) {
                 const quantityInBaseUnit = item.quantity; // Assuming sales are always in base unit for now
                stockTransactions.push({
                    date: parseISO(invoice.invoiceDate),
                    type: 'Sale',
                    documentId: invoice.id,
                    quantityIn: 0,
                    quantityOut: quantityInBaseUnit,
                    value: item.quantity * product.purchasePrice, // Cost of goods sold
                });
            }
        });
    });

    despatches.forEach(despatch => {
        despatch.items.forEach(item => {
            if (item.productId === product.id) {
                const quantityInBaseUnit = item.quantity; // Assuming despatches are in base unit
                 stockTransactions.push({
                    date: parseISO(despatch.despatchDate),
                    type: 'Despatch',
                    documentId: despatch.id,
                    quantityIn: 0,
                    quantityOut: quantityInBaseUnit,
                    value: item.quantity * item.cost,
                });
            } else if (item.productId.startsWith('misc-cat-') && product.category && item.productId.includes(product.category.toLowerCase().replace(/\s/g, '-'))) {
                const categoryName = item.productId.replace('misc-cat-', '').replace(/-/g, ' ');
                const mainCategory = productCategories.find(c => c.name.toLowerCase() === categoryName.toLowerCase() && c.productType === 'Consumables');
                
                if (mainCategory?.subcategories.some(sub => sub.name === product.subcategory)) {
                    const subcategoryValues: { name: string, totalValue: number }[] = mainCategory.subcategories.map(sub => {
                        const productsInSub = allProducts.filter(p => p.category === mainCategory.name && p.subcategory === sub.name);
                        const totalValue = productsInSub.reduce((acc, p) => acc + (p.stock * p.purchasePrice), 0);
                        return { name: sub.name, totalValue };
                    });

                    const groupTotalValue = subcategoryValues.reduce((acc, s) => acc + s.totalValue, 0);
                    
                    if (groupTotalValue > 0) {
                        const productSubcategory = subcategoryValues.find(sv => sv.name === product.subcategory);
                        if (productSubcategory && productSubcategory.totalValue > 0) {
                             const proportionOfTotalCost = (item.cost / groupTotalValue) * productSubcategory.totalValue;
                             const productProportionOfSub = (product.stock * product.purchasePrice) / productSubcategory.totalValue;
                             const valueToReduceForProduct = proportionOfTotalCost * productProportionOfSub;
                             const quantityToReduce = product.purchasePrice > 0 ? valueToReduceForProduct / product.purchasePrice : 0;
                             
                             stockTransactions.push({
                                date: parseISO(despatch.despatchDate),
                                type: 'Despatch',
                                documentId: `${despatch.id} (Grouped)`,
                                quantityIn: 0,
                                quantityOut: quantityToReduce,
                                value: valueToReduceForProduct,
                            });
                        }
                    }
                }
            }
        });
    });

    const sortedTransactions = stockTransactions.sort((a,b) => a.date.getTime() - b.date.getTime());

    let balanceValue = 0;
    let balanceQty = 0;
    const transactionsWithBalance = sortedTransactions.map(tx => {
        balanceValue += (tx.quantityIn > 0 ? tx.value : -tx.value);
        balanceQty += tx.quantityIn - tx.quantityOut;
        return { ...tx, balance: balanceValue, balanceQty };
    });
    
    let totalQty = 0;
    const qtyHistory = transactionsWithBalance.map(t => t.balanceQty);
    if(qtyHistory.length > 0) {
        totalQty = qtyHistory.reduce((acc, curr) => acc + curr, 0);
    }
    const averageStock = qtyHistory.length > 0 ? totalQty / qtyHistory.length : 0;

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
                averageStock={averageStock}
            />
        </div>
    )
}
