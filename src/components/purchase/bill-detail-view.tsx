

'use client';

import * as React from 'react';
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { Bill, Product, Vendor } from "@/lib/db"
import { Button } from "../ui/button"
import { Pencil, Trash2, Receipt, Building, Mail, Phone, MapPin, Truck } from "lucide-react"
import { useModules } from '@/context/modules-context';
import { DeleteBillDialog } from './delete-bill-dialog';
import { EditBillDialog } from './edit-bill-dialog';
import { parseISO, format } from 'date-fns';
import Link from 'next/link';

const statusColors: Record<Bill['status'], string> = {
  draft: 'bg-gray-500/20 text-gray-700 dark:text-gray-300',
  open: 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
  'partially-paid': 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300',
  paid: 'bg-green-500/20 text-green-700 dark:text-green-300',
  void: 'bg-red-500/20 text-red-700 dark:text-red-300',
  verified: 'bg-teal-500/20 text-teal-700 dark:text-teal-300',
  'pending-verification': 'bg-orange-500/20 text-orange-700 dark:text-orange-300',
  'partially-received': 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
};

const formatDate = (dateString: string) => {
    if (!dateString) return 'Not set';
    try {
        const [year, month, day] = dateString.split('T')[0].split('-').map(Number);
        const date = new Date(Date.UTC(year, month - 1, day));
        return format(date, 'MMM dd, yyyy');
    } catch (error) {
        return 'Invalid Date';
    }
};

interface BillDetailViewProps {
    bill: Bill;
    products: Product[];
    vendors: Vendor[];
    hasGrn: boolean;
}

export function BillDetailView({ bill, products, vendors, hasGrn }: BillDetailViewProps) {
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const { currency } = useModules();

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    const vendor = vendors.find(v => v.id === bill.vendorId);

    const PrimaryAction = () => {
        if (bill.status === 'pending-verification' || bill.status === 'partially-received') {
            return (
                <Button asChild>
                    <Link href={`/store/receipts/new?billId=${bill.id}`}>
                        <Truck className="mr-2 h-4 w-4" /> Create GRN
                    </Link>
                </Button>
            );
        }
        if (bill.status === 'verified' || bill.status === 'open' || bill.status === 'partially-paid') {
            return (
                 <Button asChild>
                    <Link href={`/purchase/payment/new?vendorId=${bill.vendorId}&billId=${bill.id}&amount=${bill.totalAmount}`}>
                        <Receipt className="mr-2 h-4 w-4" /> Record Payment
                    </Link>
                </Button>
            )
        }
        return null;
    };


    return (
         <>
            <Card>
                <CardHeader className="p-4">
                    <div className="flex items-start justify-between">
                        <div>
                            <CardTitle className="text-3xl font-bold font-headline">Bill #{bill.id}</CardTitle>
                            <CardDescription>Review the details of the bill from your vendor.</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                             <PrimaryAction />
                             <Button variant="outline" size="icon" onClick={() => setIsEditDialogOpen(true)} disabled={hasGrn}>
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Edit Bill</span>
                            </Button>
                            <Button variant="destructive" size="icon" onClick={() => setIsDeleteDialogOpen(true)} disabled={hasGrn}>
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Delete Bill</span>
                            </Button>
                             <Badge variant="outline" className={`capitalize text-lg border-0 ${statusColors[bill.status]}`}>
                                {bill.status.replace('-', ' ')}
                            </Badge>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6 p-4 pt-0">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm border-t pt-4">
                        <div>
                           <h3 className="font-semibold mb-2">Vendor Details</h3>
                            <div className="space-y-1 text-muted-foreground">
                                <div className="flex items-center gap-2"><Building className="h-4 w-4" /> <span>{vendor?.name || bill.vendorId}</span></div>
                                <div className="flex items-start gap-2"><MapPin className="h-4 w-4 mt-1" /> <span className="whitespace-pre-wrap">{vendor?.address || 'N/A'}</span></div>
                            </div>
                        </div>
                        <div/>
                        <div className="space-y-2">
                            <div>
                                <p className="font-semibold">Bill Date</p>
                                <p>{formatDate(bill.billDate)}</p>
                            </div>
                            <div>
                                <p className="font-semibold">Due Date</p>
                                <p>{formatDate(bill.dueDate)}</p>
                            </div>
                        </div>
                         {bill.purchaseOrderId && (
                            <div>
                                <p className="font-semibold">Purchase Order</p>
                                <p className="text-primary hover:underline">{bill.purchaseOrderId}</p>
                            </div>
                        )}
                    </div>

                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Product</TableHead>
                                <TableHead className="text-right">Quantity</TableHead>
                                <TableHead className="text-right">Unit</TableHead>
                                <TableHead className="text-right">Unit Price</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {bill.items.map((item, index) => (
                                <TableRow key={index}>
                                    <TableCell className="font-medium">{item.name}</TableCell>
                                    <TableCell className="text-right">{item.quantity}</TableCell>
                                    <TableCell className="text-right">{item.unit}</TableCell>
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
                                <span>{formatCurrency(bill.totalAmount)}</span>
                            </div>
                        </div>
                    </div>
                    {bill.notes && (
                        <div className="pt-4 border-t">
                            <h4 className="font-semibold mb-2">Notes</h4>
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{bill.notes}</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            <EditBillDialog 
                isOpen={isEditDialogOpen}
                setIsOpen={setIsEditDialogOpen}
                bill={bill}
                vendors={vendors}
                products={products}
            />
            <DeleteBillDialog
                isOpen={isDeleteDialogOpen}
                setIsOpen={setIsDeleteDialogOpen}
                bill={bill}
            />
        </>
    )
}
