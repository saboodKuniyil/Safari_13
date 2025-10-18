
'use client';

import * as React from 'react';
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { Product } from "@/lib/db"
import { Button } from "../ui/button"
import { Pencil, Trash2 } from "lucide-react"
import { useModules } from '@/context/modules-context';
import { DeleteProductDialog } from '../products/delete-product-dialog';
import { EditProductDialog } from '../products/edit-product-dialog';
import Image from 'next/image';
import { Package } from 'lucide-react';

const getStockColor = (stock: number) => {
    if (stock === 0) return 'bg-red-500/20 text-red-700 dark:text-red-300';
    if (stock < 10) return 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300';
    return 'bg-green-500/20 text-green-700 dark:text-green-300';
}

interface ProductDetailViewProps {
    product: Product;
    allProducts: Product[];
}

export function ProductDetailView({ product, allProducts }: ProductDetailViewProps) {
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const { currency } = useModules();

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);
    
    const stockValue = product.stock * product.purchasePrice;

    return (
        <>
            <Card>
                <CardHeader className="p-4">
                    <div className="flex flex-col md:flex-row items-start justify-between gap-4">
                        <div className="flex items-start gap-4">
                            <div className="relative aspect-square w-24 h-24 rounded-lg overflow-hidden bg-muted">
                                {product.imageUrl ? (
                                    <Image src={product.imageUrl} alt={product.name} layout="fill" className="object-cover" />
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
                <CardContent className="space-y-6 p-4 pt-0">
                    <div className="border-t pt-4">
                        {product.description && <p className="text-muted-foreground mb-4">{product.description}</p>}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                             <div>
                                <p className="font-semibold">Stock Level</p>
                                <div><Badge className={getStockColor(product.stock)}>{product.stock} {product.unit}</Badge></div>
                            </div>
                             <div>
                                <p className="font-semibold">Stock Value</p>
                                <p>{formatCurrency(stockValue)}</p>
                            </div>
                             <div>
                                <p className="font-semibold">Purchase Price</p>
                                <p>{formatCurrency(product.purchasePrice)}</p>
                            </div>
                             <div>
                                <p className="font-semibold">Sales Price</p>
                                <p>{formatCurrency(product.salesPrice)}</p>
                            </div>
                        </div>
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
