
'use client';

import * as React from 'react';
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table"
import type { Product, Bill, Invoice, Despatch, Unit, UnitOfMeasure, StockTransaction, LastPurchase, AdhocItem } from "@/lib/db"
import { Button } from "../ui/button"
import { Pencil, Trash2, Package, DollarSign } from "lucide-react"
import { useModules } from '@/context/modules-context';
import { DeleteProductDialog } from '../products/delete-product-dialog';
import { EditProductDialog } from '../products/edit-product-dialog';
import Image from 'next/image';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { getAdhocItems } from '@/lib/db';

const getStockColor = (stock: number, reorderLevel?: number) => {
    if (stock === 0) return 'bg-red-500/20 text-red-700 dark:text-red-300';
    if (reorderLevel && stock < reorderLevel) return 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300';
    return 'bg-green-500/20 text-green-700 dark:text-green-300';
}

function getEquivalentStock(product: Product, allUoms: UnitOfMeasure[], units: Unit[]): { parent?: string, child?: string } {
    const uomGroup = allUoms.find(uom => uom.units.some(u => u.name === product.unit || u.abbreviation === product.unit));
    if (!uomGroup) return {};

    const unitInfo = uomGroup.units.find(u => u.name === product.unit || u.abbreviation === product.unit);

    if (!unitInfo) {
      const baseUnitAsUnit: Unit | undefined = uomGroup.units.find(u => u.abbreviation === uomGroup.baseUnit && u.isBaseUnit);
       if (baseUnitAsUnit) {
           const childUnit = uomGroup.units.find(u => u.parentUnit === baseUnitAsUnit.name);
           if (childUnit && childUnit.factor) {
               const childStock = product.stock * childUnit.factor;
               return { child: `${childStock.toFixed(0)} ${childUnit.name}`};
           }
       }
       return {};
    }

    if (!unitInfo.isBaseUnit && unitInfo.parentUnit && unitInfo.conversionFactor) {
        const parentStock = product.stock / unitInfo.conversionFactor;
        const parentUnitInfo = uomGroup.units.find(u => u.name === unitInfo.parentUnit);
        if (parentUnitInfo) {
            return { parent: `${parentStock.toFixed(3)} ${parentUnitInfo.name}` };
        }
    } else if (unitInfo.isBaseUnit) {
        const findSmallestChild = (parentName: string): { unit: Unit, factor: number } | null => {
            const child = uomGroup.units.find(u => u.parentUnit === parentName);
            if (!child) return null;
            
            const nextLevel = findSmallestChild(child.name);
            if (nextLevel && nextLevel.unit.conversionFactor) {
                return { unit: nextLevel.unit, factor: (child.conversionFactor || 1) * nextLevel.factor };
            }
            return { unit: child, factor: child.conversionFactor || 1 };
        };

        const smallestChildInfo = findSmallestChild(unitInfo.name);
        if (smallestChildInfo) {
             const childStock = product.stock * smallestChildInfo.factor;
             return { child: `${childStock.toFixed(0)} ${smallestChildInfo.unit.name}`};
        }
    }

    return {};
}


interface ProductDetailViewProps {
    product: Product;
    allProducts: Product[];
    bills: Bill[];
    invoices: Invoice[];
    despatches: Despatch[];
    units: Unit[];
    allUoms: UnitOfMeasure[];
    stockValue: number;
    lastPurchase: LastPurchase | null;
    transactions: (StockTransaction & { balance: number, balanceQty: number })[];
    averageStock: number;
}

export function ProductDetailView({ product, allProducts, bills, invoices, despatches, units, allUoms, stockValue, lastPurchase, transactions, averageStock }: ProductDetailViewProps) {
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const { currency } = useModules();
    const [adhocItems, setAdhocItems] = React.useState<AdhocItem[]>([]);

    React.useEffect(() => {
        getAdhocItems().then(setAdhocItems);
    }, []);

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency || isNaN(amount)) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount || 0);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);
    
    const { parent: parentStockDisplay, child: childStockDisplay } = getEquivalentStock(product, allUoms, units);

    const formatDate = (dateString: string | undefined) => {
      if (!dateString) return 'N/A';
      try {
        return format(parseISO(dateString), 'PPpp');
      } catch (e) {
        return 'Invalid Date';
      }
    }
    
    const bomTotalCost = React.useMemo(() => {
        return product.billOfMaterials?.reduce((acc, item) => {
            let cost = 0;
            const material = allProducts.find(p => p.id === item.productId);
            if (material) {
                // It's a standard product/material
                cost = material.purchasePrice * item.quantity;
            } else {
                // It's a consumable or other expense, use the stored cost
                cost = item.cost || 0;
            }
            return acc + cost;
        }, 0) ?? 0;
    }, [product.billOfMaterials, allProducts]);


    const otherExpenses = React.useMemo(() => {
        return product.billOfMaterials?.filter(item => item.type === 'expense') || [];
    }, [product.billOfMaterials]);

    const bosTotalCost = React.useMemo(() => {
        const servicesCost = product.billOfServices?.reduce((acc, item) => {
            const service = allProducts.find(p => p.id === item.productId);
            const cost = service ? service.purchasePrice * item.quantity : 0;
            return acc + cost;
        }, 0) ?? 0;
        
        const expensesCost = otherExpenses.reduce((acc, item) => acc + (item.cost || 0), 0);

        return servicesCost + expensesCost;
    }, [product.billOfServices, otherExpenses, allProducts]);
    
    const totalProductionCost = bomTotalCost + bosTotalCost;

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
                                    {product.category && <Badge variant="outline">{product.category}</Badge>}
                                    {product.subcategory && <Badge variant="outline">{product.subcategory}</Badge>}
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
                            <TabsTrigger value="history">History</TabsTrigger>
                        </TabsList>
                        <TabsContent value="overview" className="pt-4">
                             <div className="space-y-6">
                                {product.description && <p className="text-muted-foreground mb-4">{product.description}</p>}
                                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                                     <Card>
                                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Stock Level</CardTitle></CardHeader>
                                        <CardContent>
                                             <div className={cn("text-2xl font-bold", getStockColor(product.stock, product.reorderLevel))}>
                                                {product.stock.toFixed(3)} <span className="text-base font-normal">{product.unit}</span>
                                             </div>
                                             {parentStockDisplay && <p className="text-xs text-muted-foreground">({parentStockDisplay})</p>}
                                             {childStockDisplay && <p className="text-xs text-muted-foreground">({childStockDisplay})</p>}
                                             <p className="text-xs text-muted-foreground mt-1">Reorder at: {product.reorderLevel ?? 'N/A'}</p>
                                        </CardContent>
                                    </Card>
                                     <Card>
                                        <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Average Stock</CardTitle></CardHeader>
                                        <CardContent><div className="text-2xl font-bold">{averageStock.toFixed(3)} <span className="text-base font-normal">{product.unit}</span></div></CardContent>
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
                                        <CardContent><div className="text-2xl font-bold">{lastPurchase ? formatCurrency(lastPurchase.unitPrice) : 'N/A'}</div></CardContent>
                                    </Card>
                                </div>

                                {product.billOfMaterials && product.billOfMaterials.length > 0 && (
                                    <div className="border-t pt-4">
                                        <h3 className="font-semibold mb-2">Bill of Materials</h3>
                                        <Table>
                                            <TableHeader><TableRow><TableHead>Item</TableHead><TableHead className="text-right">Quantity</TableHead><TableHead className="text-right">Rate</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
                                            <TableBody>
                                                {product.billOfMaterials.map(item => {
                                                    let name = item.name || item.productId;
                                                    let rate = 0;
                                                    
                                                    const material = allProducts.find(p => p.id === item.productId);
                                                    if (material) {
                                                        name = material.name;
                                                        rate = material.purchasePrice;
                                                    } else {
                                                        // For consumables/other expenses, rate is cost/quantity
                                                        rate = item.quantity > 0 ? (item.cost || 0) / item.quantity : 0;
                                                    }
                                                    const amount = rate * item.quantity;
                                                    
                                                    return (
                                                        <TableRow key={item.productId}>
                                                            <TableCell>{name}</TableCell>
                                                            <TableCell className="text-right">{item.quantity} {item.unit || material?.unit}</TableCell>
                                                            <TableCell className="text-right font-mono">{formatCurrency(rate)}</TableCell>
                                                            <TableCell className="text-right font-mono font-semibold">{formatCurrency(amount)}</TableCell>
                                                        </TableRow>
                                                    )
                                                })}
                                            </TableBody>
                                            <TableFooter>
                                                <TableRow>
                                                    <TableCell colSpan={3} className="text-right font-bold">Total Material Cost</TableCell>
                                                    <TableCell className="text-right font-bold font-mono">{formatCurrency(bomTotalCost)}</TableCell>
                                                </TableRow>
                                            </TableFooter>
                                        </Table>
                                    </div>
                                )}
                                {(product.billOfServices && product.billOfServices.length > 0) && (
                                    <div className="border-t pt-4">
                                        <h3 className="font-semibold mb-2">Bill of Services & Other Expenses</h3>
                                        <Table>
                                            <TableHeader><TableRow><TableHead>Service / Expense</TableHead><TableHead className="text-right">Quantity</TableHead><TableHead className="text-right">Rate</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
                                            <TableBody>
                                                {product.billOfServices?.map(item => {
                                                    const service = allProducts.find(p => p.id === item.productId);
                                                    const rate = service?.purchasePrice || service?.salesPrice || 0;
                                                    const amount = rate * item.quantity;
                                                    return (
                                                        <TableRow key={item.productId}>
                                                            <TableCell>{service?.name || item.productId}</TableCell>
                                                            <TableCell className="text-right">{item.quantity}</TableCell>
                                                            <TableCell className="text-right font-mono">{formatCurrency(rate)}</TableCell>
                                                            <TableCell className="text-right font-mono font-semibold">{formatCurrency(amount)}</TableCell>
                                                        </TableRow>
                                                    )
                                                })}
                                                {otherExpenses.map(item => {
                                                    const rate = item.quantity > 0 ? (item.cost || 0) / item.quantity : 0;
                                                    return (
                                                        <TableRow key={item.productId}>
                                                            <TableCell>{item.name}</TableCell>
                                                            <TableCell className="text-right">{item.quantity}</TableCell>
                                                            <TableCell className="text-right font-mono">{formatCurrency(rate)}</TableCell>
                                                            <TableCell className="text-right font-mono font-semibold">{formatCurrency(item.cost || 0)}</TableCell>
                                                        </TableRow>
                                                    )
                                                })}
                                            </TableBody>
                                            <TableFooter>
                                                <TableRow>
                                                    <TableCell colSpan={3} className="text-right font-bold">Total Service & Expense Cost</TableCell>
                                                    <TableCell className="text-right font-bold font-mono">{formatCurrency(bosTotalCost)}</TableCell>
                                                </TableRow>
                                            </TableFooter>
                                        </Table>
                                    </div>
                                )}
                                 {(product.billOfMaterials && product.billOfMaterials.length > 0 || product.billOfServices && product.billOfServices.length > 0) && (
                                     <div className="flex justify-end pt-4">
                                        <Card className="p-4 bg-muted/50">
                                            <h4 className="font-semibold text-lg text-right">Total Production Cost: <span className="font-bold font-mono ml-4">{formatCurrency(totalProductionCost)}</span></h4>
                                        </Card>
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
                                            <TableHead className="text-right">Value In</TableHead>
                                            <TableHead className="text-right">Value Out</TableHead>
                                            <TableHead className="text-right">Balance</TableHead>
                                            <TableHead className="text-right">Avg. Cost</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {transactions.length > 0 ? (
                                            transactions.map((tx, index) => {
                                                const avgCost = tx.balanceQty > 0 ? tx.balance / tx.balanceQty : 0;
                                                return (
                                                    <TableRow key={index}>
                                                        <TableCell>{format(tx.date, 'dd MMM yyyy')}</TableCell>
                                                        <TableCell><Badge variant="outline">{tx.type}</Badge></TableCell>
                                                        <TableCell>{tx.documentId}</TableCell>
                                                        <TableCell className="text-right font-mono text-green-600">
                                                            {tx.quantityIn > 0 ? (
                                                                <div>
                                                                    {formatCurrency(tx.value)}
                                                                    <div className="text-xs text-muted-foreground">(Qty: {tx.quantityIn.toFixed(3)} {tx.unit})</div>
                                                                </div>
                                                            ) : '-'}
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono text-red-600">
                                                             {tx.quantityOut > 0 ? (
                                                                <div>
                                                                    {formatCurrency(tx.value)}
                                                                    <div className="text-xs text-muted-foreground">(Qty: {tx.quantityOut.toFixed(3)} {tx.unit})</div>
                                                                </div>
                                                            ) : '-'}
                                                        </TableCell>
                                                        <TableCell className="text-right font-medium">
                                                            <div>
                                                                {formatCurrency(tx.balance)}
                                                                <div className="text-xs text-muted-foreground font-normal">(Qty: {tx.balanceQty.toFixed(3)} {product.unit})</div>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="text-right font-mono text-muted-foreground">{formatCurrency(avgCost)}</TableCell>
                                                    </TableRow>
                                                )
                                            })
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={8} className="h-24 text-center">No stock transactions found.</TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </TabsContent>
                         <TabsContent value="history" className="pt-4">
                            <div className="space-y-4">
                                <div className="flex items-center space-x-4 rounded-md border p-4">
                                    <div className="flex-1 space-y-1">
                                        <p className="text-sm font-medium leading-none">Created By</p>
                                        <p className="text-sm text-muted-foreground">{product.createdBy || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium leading-none text-right">Created At</p>
                                        <p className="text-sm text-muted-foreground text-right">{formatDate(product.createdAt)}</p>
                                    </div>
                                </div>
                                 <div className="flex items-center space-x-4 rounded-md border p-4">
                                    <div className="flex-1 space-y-1">
                                        <p className="text-sm font-medium leading-none">Last Modified By</p>
                                        <p className="text-sm text-muted-foreground">{product.updatedBy || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium leading-none text-right">Last Modified At</p>
                                        <p className="text-sm text-muted-foreground text-right">{formatDate(product.updatedAt)}</p>
                                    </div>
                                </div>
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

    