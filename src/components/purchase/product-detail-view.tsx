
'use client';

import * as React from 'react';
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { Product, Bill, Invoice, Despatch, Unit } from "@/lib/db"
import { Button } from "../ui/button"
import { Pencil, Trash2, Package, DollarSign } from "lucide-react"
import { useModules } from '@/context/modules-context';
import { DeleteProductDialog } from '../products/delete-product-dialog';
import { EditProductDialog } from '../products/edit-product-dialog';
import Image from 'next/image';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { format, parseISO } from 'date-fns';
import { getUnits } from '@/lib/db';
import { cn } from '@/lib/utils';
import Link from 'next/link';

const getStockColor = (stock: number, reorderLevel?: number) => {
    if (stock === 0) return 'bg-red-500/20 text-red-700 dark:text-red-300';
    if (reorderLevel && stock < reorderLevel) return 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300';
    return 'bg-green-500/20 text-green-700 dark:text-green-300';
}

type StockTransaction = {
  date: Date;
  type: 'Purchase' | 'Sale' | 'Despatch';
  documentId: string;
  quantityIn: number;
  quantityOut: number;
};

interface ProductDetailViewProps {
    product: Product;
    allProducts: Product[];
    bills: Bill[];
    invoices: Invoice[];
    despatches: Despatch[];
}

export function ProductDetailView({ product, allProducts, bills, invoices, despatches }: ProductDetailViewProps) {
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const [units, setUnits] = React.useState<Unit[]>([]);
    const { currency } = useModules();
    
    React.useEffect(() => {
        getUnits().then(setUnits);
    }, []);

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);
    
    const stockValue = product.stock * product.purchasePrice;

    const lastPurchaseBill = bills
        .filter(bill => bill.items.some(item => item.productId === product.id))
        .sort((a, b) => parseISO(b.billDate).getTime() - parseISO(a.billDate).getTime())[0];
    
    const lastPurchaseItem = lastPurchaseBill?.items.find(item => item.productId === product.id);

    const stockTransactions = React.useMemo(() => {
        const transactions: StockTransaction[] = [];
        
        bills.forEach(bill => {
            bill.items.forEach(item => {
                if (item.productId === product.id) {
                    transactions.push({
                        date: parseISO(bill.billDate),
                        type: 'Purchase',
                        documentId: bill.id,
                        quantityIn: item.quantity,
                        quantityOut: 0,
                    });
                }
            });
        });

        invoices.forEach(invoice => {
            invoice.items.forEach(item => {
                if (item.id === product.id) {
                    transactions.push({
                        date: parseISO(invoice.invoiceDate),
                        type: 'Sale',
                        documentId: invoice.id,
                        quantityIn: 0,
                        quantityOut: item.quantity,
                    });
                }
            });
        });

        despatches.forEach(despatch => {
            despatch.items.forEach(item => {
                if (item.productId === product.id) {
                     transactions.push({
                        date: parseISO(despatch.despatchDate),
                        type: 'Despatch',
                        documentId: despatch.id,
                        quantityIn: 0,
                        quantityOut: item.quantity,
                    });
                }
            });
        });

        return transactions.sort((a,b) => a.date.getTime() - b.date.getTime());
    }, [product.id, bills, invoices, despatches]);
    
    const unitInfo = units.find(u => u.name === product.unit);
    let parentStockDisplay: string | null = null;
    let childStockDisplay: string | null = null;

    if (unitInfo && !unitInfo.isBaseUnit && unitInfo.parentUnit && unitInfo.conversionFactor) {
        const parentStock = product.stock / unitInfo.conversionFactor;
        parentStockDisplay = `${parentStock.toFixed(2)} ${unitInfo.parentUnit}`;
    } else if (unitInfo && unitInfo.isBaseUnit) {
        const childUnit = units.find(u => u.parentUnit === unitInfo.name);
        if (childUnit && childUnit.conversionFactor) {
            const childStock = product.stock * childUnit.conversionFactor;
            childStockDisplay = `${childStock.toFixed(0)} ${childUnit.name}`;
        }
    }


    return (
        <>
            <Card>
                <CardHeader className="p-4">
                    <div className="flex flex-col md:flex-row items-start justify-between gap-4">
                        <div className="flex items-start gap-4">
                            <div className="relative aspect-square w-24 h-24 rounded-lg overflow-hidden bg-muted">
                                {product.imageUrl ? (
                                    <Image src={product.imageUrl} alt={product.name} layout="fill" className="object-cover" data-ai-hint="product image" />
                                ) : (
                                    <div className="h-full w-full flex items-center justify-center">
                                        <Package className="h-12 w-12 text-muted-foreground/50" />
                                    </div>
                                )}
                            </div>
                            <div>
                                <CardTitle className="text-3xl font-bold font-headline">{product.name}</CardTitle>
                                <CardDescription>{product.id}</CardDescription>
                                <div className="flex gap-2 mt-2">
                                    <Badge variant="secondary">{product.type}</Badge>
                                    <Badge variant="outline">{product.category}</Badge>
                                    <Badge variant="outline">{product.subcategory}</Badge>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                             <Button variant="outline" size="icon" onClick={() => setIsEditDialogOpen(true)}>
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Edit Product</span>
                            </Button>
                            <Button variant="destructive" size="icon" onClick={() => setIsDeleteDialogOpen(true)}>
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Delete Product</span>
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                     <Tabs defaultValue="overview">
                        <TabsList>
                            <TabsTrigger value="overview">Overview</TabsTrigger>
                            <TabsTrigger value="transactions">Stock Transactions</TabsTrigger>
                        </TabsList>
                        <TabsContent value="overview" className="pt-4">
                             <div className="space-y-6">
                                {product.description && <p className="text-muted-foreground mb-4">{product.description}</p>}
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                     <Card>
                                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Stock Level</CardTitle></CardHeader>
                                        <CardContent>
                                             <div className={cn("text-2xl font-bold", getStockColor(product.stock, product.reorderLevel))}>
                                                {Number.isInteger(product.stock) ? product.stock : product.stock.toFixed(2)} <span className="text-base font-normal">{product.unit}</span>
                                             </div>
                                             {parentStockDisplay && <p className="text-xs text-muted-foreground">({parentStockDisplay})</p>}
                                             {childStockDisplay && <p className="text-xs text-muted-foreground">({childStockDisplay})</p>}
                                             <p className="text-xs text-muted-foreground mt-1">Reorder at: {product.reorderLevel ?? 'N/A'}</p>
                                        </CardContent>
                                    </Card>
                                     <Card>
                                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Stock Value</CardTitle></CardHeader>
                                        <CardContent><div className="text-2xl font-bold">{formatCurrency(stockValue)}</div></CardContent>
                                    </Card>
                                     <Card>
                                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Pricing</CardTitle></CardHeader>
                                        <CardContent>
                                            <p className="text-sm"><span className="text-muted-foreground">Buy:</span> {formatCurrency(product.purchasePrice)}</p>
                                            <p className="text-sm font-semibold"><span className="text-muted-foreground font-normal">Sell:</span> {formatCurrency(product.salesPrice)}</p>
                                        </CardContent>
                                    </Card>
                                     <Card>
                                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Last Purchase Cost</CardTitle></CardHeader>
                                        <CardContent><div className="text-2xl font-bold">{lastPurchaseItem ? formatCurrency(lastPurchaseItem.unitPrice) : 'N/A'}</div></CardContent>
                                    </Card>
                                </div>

                                {(product.billOfMaterials && product.billOfMaterials.length > 0) && (
                                    <div className="border-t pt-4">
                                        <h3 className="font-semibold mb-2">Bill of Materials</h3>
                                        <Table>
                                            <TableHeader><TableRow><TableHead>Material</TableHead><TableHead className="text-right">Quantity</TableHead></TableRow></TableHeader>
                                            <TableBody>
                                                {product.billOfMaterials.map(item => {
                                                    const material = allProducts.find(p => p.id === item.productId);
                                                    return (
                                                        <TableRow key={item.productId}>
                                                            <TableCell>{material?.name || item.productId}</TableCell>
                                                            <TableCell className="text-right">{item.quantity} {material?.unit}</TableCell>
                                                        </TableRow>
                                                    )
                                                })}
                                            </TableBody>
                                        </Table>
                                    </div>
                                )}
                                {(product.billOfServices && product.billOfServices.length > 0) && (
                                    <div className="border-t pt-4">
                                        <h3 className="font-semibold mb-2">Bill of Services</h3>
                                        <Table>
                                            <TableHeader><TableRow><TableHead>Service</TableHead><TableHead className="text-right">Quantity (hrs)</TableHead></TableRow></TableHeader>
                                            <TableBody>
                                                {product.billOfServices.map(item => {
                                                    const service = allProducts.find(p => p.id === item.productId);
                                                    return (
                                                        <TableRow key={item.productId}>
                                                            <TableCell>{service?.name || item.productId}</TableCell>
                                                            <TableCell className="text-right">{item.quantity}</TableCell>
                                                        </TableRow>
                                                    )
                                                })}
                                            </TableBody>
                                        </Table>
                                    </div>
                                )}
                             </div>
                        </TabsContent>
                        <TabsContent value="transactions" className="pt-4">
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Date</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead>Document ID</TableHead>
                                            <TableHead className="text-right">In</TableHead>
                                            <TableHead className="text-right">Out</TableHead>
                                            <TableHead className="text-right">Balance</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {stockTransactions.length > 0 ? (
                                            (() => {
                                                let runningBalance = 0;
                                                return stockTransactions.map((tx, index) => {
                                                    runningBalance += tx.quantityIn - tx.quantityOut;
                                                    return (
                                                        <TableRow key={index}>
                                                            <TableCell>{format(tx.date, 'dd MMM yyyy')}</TableCell>
                                                            <TableCell><Badge variant="outline">{tx.type}</Badge></TableCell>
                                                            <TableCell>{tx.documentId}</TableCell>
                                                            <TableCell className="text-right text-green-600">{tx.quantityIn || '-'}</TableCell>
                                                            <TableCell className="text-right text-red-600">{tx.quantityOut || '-'}</TableCell>
                                                            <TableCell className="text-right font-medium">{runningBalance.toFixed(2)}</TableCell>
                                                        </TableRow>
                                                    );
                                                });
                                            })()
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={6} className="h-24 text-center">No stock transactions found.</TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>

            <EditProductDialog
                isOpen={isEditDialogOpen}
                setIsOpen={setIsEditDialogOpen}
                productToEdit={product}
            />
            <DeleteProductDialog
                isOpen={isDeleteDialogOpen}
                setIsOpen={setIsDeleteDialogOpen}
                productToDelete={product}
            />
        </>
    )
}
