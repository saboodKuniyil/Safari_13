

'use client';

import * as React from 'react';
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { PurchaseOrder, Product, Vendor } from "@/lib/db"
import { Button } from "../ui/button"
import { Pencil, Trash2, Receipt, Building, Mail, Phone, MapPin, CheckCircle2, Redo } from "lucide-react"
import { useModules } from '@/context/modules-context';
import { DeletePurchaseOrderDialog } from './delete-purchase-order-dialog';
import { EditPurchaseOrderDialog } from './edit-purchase-order-dialog';
import { format, parseISO } from 'date-fns';
import { updatePurchaseOrderStatus } from '@/app/purchase/orders/actions';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

const statusColors: Record<PurchaseOrder['status'], string> = {
  draft: 'bg-gray-500/20 text-gray-700 dark:text-gray-300',
  approved: 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300',
  ordered: 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
  'partially-received': 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300',
  received: 'bg-green-500/20 text-green-700 dark:text-green-300',
  canceled: 'bg-red-500/20 text-red-700 dark:text-red-300',
};

const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'Not set';
    try {
        const date = new Date(dateString);
        // Add timezone offset to 'trick' the formatter into thinking it's UTC
        const utcDate = new Date(date.getTime() + date.getTimezoneOffset() * 60000);
        return format(utcDate, 'MMM dd, yyyy');
    } catch (error) {
        console.error("Invalid date string for formatting:", dateString, error);
        return "Invalid Date";
    }
};

interface PurchaseOrderDetailViewProps {
    purchaseOrder: PurchaseOrder;
    vendor?: Vendor;
    products: Product[];
}

export function PurchaseOrderDetailView({ purchaseOrder, vendor, products }: PurchaseOrderDetailViewProps) {
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const { currency } = useModules();
    const { toast } = useToast();
    const router = useRouter();

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);
    
    const handleApprove = async () => {
        const result = await updatePurchaseOrderStatus(purchaseOrder.id, 'approved');
        if(result.message.includes('success')) {
            toast({title: "Success", description: result.message});
            router.refresh();
        } else {
            toast({variant: 'destructive', title: "Error", description: result.message});
        }
    }
    
    const handleRedraft = async () => {
        const result = await updatePurchaseOrderStatus(purchaseOrder.id, 'draft');
        if(result.message.includes('success')) {
            toast({title: "Status Updated", description: "Purchase order has been reverted to draft."});
            router.refresh();
        } else {
            toast({variant: 'destructive', title: "Error", description: result.message});
        }
    }

    const isBilled = purchaseOrder.status === 'received' || purchaseOrder.status === 'partially-received';

    return (
         <>
            <Card>
                <CardHeader className="p-4">
                    <div className="flex items-start justify-between">
                        <div>
                            <CardTitle className="text-3xl font-bold font-headline">Purchase Order #{purchaseOrder.id}</CardTitle>
                            <CardDescription>Review the details of the purchase order.</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                             {purchaseOrder.status === 'draft' && (
                                <Button onClick={handleApprove}>
                                    <CheckCircle2 className="mr-2 h-4 w-4"/>
                                    Approve
                                </Button>
                             )}
                             {(purchaseOrder.status === 'approved' || purchaseOrder.status === 'rejected') && !isBilled && (
                                <Button variant="outline" onClick={handleRedraft}>
                                    <Redo className="mr-2 h-4 w-4"/>
                                    Re-draft
                                </Button>
                             )}
                             <Button variant="outline" size="icon" onClick={() => setIsEditDialogOpen(true)} disabled={isBilled}>
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Edit Purchase Order</span>
                            </Button>
                            <Button variant="destructive" size="icon" onClick={() => setIsDeleteDialogOpen(true)}>
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Delete Purchase Order</span>
                            </Button>
                             <Badge variant="outline" className={`capitalize text-lg border-0 ${statusColors[purchaseOrder.status]}`}>
                                {purchaseOrder.status.replace('-', ' ')}
                            </Badge>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6 p-4 pt-0">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm border-t pt-4">
                        <div>
                           <h3 className="font-semibold mb-2">Vendor Details</h3>
                            <div className="space-y-1 text-muted-foreground">
                                <div className="flex items-center gap-2"><Building className="h-4 w-4" /> <span>{vendor?.name || purchaseOrder.vendorId}</span></div>
                                <div className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-1" /> <span className="whitespace-pre-wrap">{vendor?.address || 'N/A'}</span></div>
                            </div>
                        </div>
                        <div/>
                        <div className="space-y-2">
                            <div>
                                <p className="font-semibold">Order Date</p>
                                <p>{formatDate(purchaseOrder.orderDate)}</p>
                            </div>
                             <div>
                                <p className="font-semibold">Expected Delivery Date</p>
                                <p>{formatDate(purchaseOrder.expectedDeliveryDate)}</p>
                            </div>
                        </div>
                    </div>

                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Product</TableHead>
                                <TableHead className="text-right">Quantity</TableHead>
                                <TableHead className="text-right">Unit Price</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {purchaseOrder.items.map((item, index) => (
                                <TableRow key={index}>
                                    <TableCell className="font-medium">{item.name}</TableCell>
                                    <TableCell className="text-right">{item.quantity} {item.unit}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                                    <TableCell className="text-right font-semibold">{formatCurrency(item.quantity * item.unitPrice)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>

                     <div className="flex justify-end">
                        <div className="w-64 space-y-2">
                            <div className="flex justify-between font-bold text-lg border-t pt-2">
                                <span>Total Amount:</span>
                                <span>{formatCurrency(purchaseOrder.totalAmount)}</span>
                            </div>
                        </div>
                    </div>
                    {purchaseOrder.notes && (
                        <div className="pt-4 border-t">
                            <h4 className="font-semibold mb-2">Notes</h4>
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{purchaseOrder.notes}</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            <EditPurchaseOrderDialog 
                isOpen={isEditDialogOpen}
                setIsOpen={setIsEditDialogOpen}
                orderToEdit={purchaseOrder}
                vendors={vendor ? [vendor] : []}
                products={products}
            />
            <DeletePurchaseOrderDialog
                isOpen={isDeleteDialogOpen}
                setIsOpen={setIsDeleteDialogOpen}
                orderToDelete={purchaseOrder}
            />
        </>
    )
}

      