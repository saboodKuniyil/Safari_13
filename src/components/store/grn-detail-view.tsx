

'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { GoodsReceivedNote, Bill, Product } from "@/lib/db"
import { Button } from "../ui/button"
import { Trash2 } from "lucide-react"
import { format } from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { deleteGrnAction } from '@/app/store/receipts/actions';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

interface GrnDetailViewProps {
    grn: GoodsReceivedNote;
    bill: Bill | null;
    products: Product[];
}

export function GrnDetailView({ grn, bill, products }: GrnDetailViewProps) {
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const { toast } = useToast();
    const router = useRouter();

    const handleDelete = async () => {
        const result = await deleteGrnAction(grn.id);
        if (result.success) {
            toast({
                title: 'Success',
                description: result.message,
            });
            router.push('/store/receipts');
            router.refresh();
        } else {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: result.message,
            });
        }
        setIsDeleteDialogOpen(false);
    }
    
    return (
        <>
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle>Goods Received Note #{grn.id}</CardTitle>
                            <CardDescription>Details of items received on {format(new Date(grn.grnDate), 'PPP')}.</CardDescription>
                        </div>
                        <div className="flex gap-2">
                             <Button variant="destructive" size="icon" onClick={() => setIsDeleteDialogOpen(true)}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                            <p className="font-semibold">Vendor Bill</p>
                            <p className="text-primary hover:underline">{grn.billId}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Vendor</p>
                            <p>{bill?.vendorId || 'N/A'}</p>
                        </div>
                    </div>

                     <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Product</TableHead>
                                <TableHead className="text-right">Billed Qty</TableHead>
                                <TableHead className="text-right">Received Qty</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {grn.items.map(item => (
                                <TableRow key={item.productId}>
                                    <TableCell className="font-medium">{item.name}</TableCell>
                                    <TableCell className="text-right">{item.billedQuantity} {item.unit}</TableCell>
                                    <TableCell className="text-right font-bold">{item.receivedQuantity} {item.unit}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    {grn.notes && (
                         <div className="pt-4 border-t">
                            <h4 className="font-semibold mb-2">Notes</h4>
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{grn.notes}</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete GRN #{grn.id} and restore the item quantities to your stock.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                        Delete
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
