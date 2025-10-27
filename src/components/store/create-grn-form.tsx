
'use client';

import * as React from 'react';
import { useActionState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CalendarIcon } from 'lucide-react';
import { createGrnAction, getNextGrnId } from '@/app/store/receipts/actions';
import { useToast } from '@/hooks/use-toast';
import { useModules } from '@/context/modules-context';
import type { Bill, Product, GoodsReceivedNoteItem, GoodsReceivedNote } from '@/lib/db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../ui/card';
import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { useRouter, useSearchParams } from 'next/navigation';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Textarea } from '../ui/textarea';
import { getGoodsReceivedNotes } from '@/lib/db';

const initialState = { message: '', errors: [], grnId: '' };

interface CreateGrnFormProps {
    bills: Bill[];
    products: Product[];
}

type BillWithBalance = Bill & { balanceDue: number };

export function CreateGrnForm({ bills, products }: CreateGrnFormProps) {
    const [state, dispatch] = useActionState(createGrnAction, initialState);
    const [isPending, startTransition] = useTransition();
    const [nextId, setNextId] = React.useState('');
    const [items, setItems] = React.useState<GoodsReceivedNoteItem[]>([]);
    const [grnDate, setGrnDate] = React.useState<Date | undefined>(new Date());
    const [selectedBillId, setSelectedBillId] = React.useState<string | null>(null);
    const [allGrns, setAllGrns] = React.useState<GoodsReceivedNote[]>([]);
    
    const { toast } = useToast();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { currency } = useModules();
    const formRef = React.useRef<HTMLFormElement>(null);

    const availableBills = React.useMemo(() => {
        return bills.filter(b => b.status === 'pending-verification' || b.status === 'open' || b.status === 'partially-paid' || b.status === 'partially-received');
    }, [bills]);

    React.useEffect(() => {
        if (state.message) {
            if (state.errors && state.errors.length > 0) {
                toast({ variant: 'destructive', title: 'Error', description: state.message });
            } else if (state.grnId) {
                toast({ title: 'Success', description: state.message });
                router.push(`/store/receipts`);
            }
        }
    }, [state, toast, router]);
    
    React.useEffect(() => {
        getNextGrnId().then(setNextId);
        getGoodsReceivedNotes().then(setAllGrns);
        const billIdFromUrl = searchParams.get('billId');
        if (billIdFromUrl) {
            setSelectedBillId(billIdFromUrl);
        }
    }, [searchParams]);

    React.useEffect(() => {
        if (selectedBillId) {
            const bill = bills.find(b => b.id === selectedBillId);
            if (bill) {
                const grnsForThisBill = allGrns.filter(grn => grn.billId === selectedBillId);
                
                const receivedQuantities: Record<string, number> = {};
                grnsForThisBill.forEach(grn => {
                    grn.items.forEach(item => {
                        receivedQuantities[item.productId] = (receivedQuantities[item.productId] || 0) + item.receivedQuantity;
                    });
                });

                const grnItems = bill.items.map(item => {
                    const alreadyReceived = receivedQuantities[item.productId] || 0;
                    const remainingQty = item.quantity - alreadyReceived;
                    return {
                        productId: item.productId,
                        name: item.name,
                        billedQuantity: item.quantity,
                        receivedQuantity: Math.max(0, remainingQty), 
                        unit: item.unit
                    };
                }).filter(item => item.receivedQuantity > 0.001); // Only show items with quantity still to be received

                setItems(grnItems);
            }
        } else {
            setItems([]);
        }
    }, [selectedBillId, bills, allGrns]);

    const handleReceivedQuantityChange = (productId: string, quantity: number) => {
        const itemSpec = items.find(i => i.productId === productId);
        if(!itemSpec) return;

        const bill = bills.find(b => b.id === selectedBillId);
        const billItem = bill?.items.find(i => i.productId === productId);
        if(!billItem) return;
        
        const grnsForThisBill = allGrns.filter(grn => grn.billId === selectedBillId);
        const alreadyReceived = grnsForThisBill.flatMap(grn => grn.items)
                                               .filter(item => item.productId === productId)
                                               .reduce((sum, item) => sum + item.receivedQuantity, 0);

        const remainingQty = billItem.quantity - alreadyReceived;

        if (quantity > remainingQty) {
            toast({
                variant: 'destructive',
                title: 'Invalid Quantity',
                description: `Received quantity cannot exceed the remaining billed quantity of ${remainingQty}.`,
            });
            quantity = remainingQty;
        }

        setItems(prev => prev.map(item => 
            item.productId === productId ? { ...item, receivedQuantity: quantity } : item
        ));
    };
    
    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        startTransition(() => {
            const formData = new FormData(formRef.current!);
            dispatch(formData);
        });
    };
    
    return (
        <form ref={formRef} onSubmit={handleSubmit}>
             <Card>
                <CardHeader>
                    <CardTitle>New Goods Received Note (GRN)</CardTitle>
                    <CardDescription>Confirm the receipt of items from a vendor bill to update your stock.</CardDescription>
                </CardHeader>
                 <CardContent className="space-y-6">
                    <input type="hidden" name="id" value={nextId} />
                    <input type="hidden" name="grnDate" value={grnDate ? format(grnDate, 'yyyy-MM-dd') : ''} />
                    <input type="hidden" name="billId" value={selectedBillId || ''} />
                    <input type="hidden" name="items" value={JSON.stringify(items)} />

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
                        <div className="space-y-1">
                            <Label htmlFor="grn-id">GRN #</Label>
                            <Input id="grn-id" value={nextId} readOnly className="font-mono bg-muted" />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="billId-select">Vendor Bill*</Label>
                            <Select onValueChange={setSelectedBillId} value={selectedBillId ?? undefined}>
                                <SelectTrigger id="billId-select"><SelectValue placeholder="Select a bill" /></SelectTrigger>
                                <SelectContent>
                                    {availableBills.map(bill => (
                                        <SelectItem key={bill.id} value={bill.id}>{bill.id} ({bill.vendorId})</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {state.errors?.find(e => e.path.includes('billId')) && <p className="text-red-500 text-xs">{state.errors?.find(e => e.path.includes('billId'))?.message}</p>}
                        </div>
                        <div className="space-y-1">
                            <Label>Receiving Date*</Label>
                            <Popover>
                                <PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !grnDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{grnDate ? format(grnDate, 'dd MMM yyyy') : <span>Pick a date</span>}</Button></PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={grnDate} onSelect={setGrnDate} initialFocus /></PopoverContent>
                            </Popover>
                        </div>
                    </div>
                    
                    {selectedBillId && (
                        <div className="space-y-2">
                            <Label>Items to Receive</Label>
                            <div className="rounded-md border max-h-96 overflow-y-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Product</TableHead>
                                            <TableHead className="text-right">Billed Qty</TableHead>
                                            <TableHead className="w-40 text-right">Received Qty</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {items.length > 0 ? (
                                            items.map(item => (
                                                <TableRow key={item.productId}>
                                                    <TableCell className="font-medium">{item.name}</TableCell>
                                                    <TableCell className="text-right">{item.billedQuantity} {item.unit}</TableCell>
                                                    <TableCell>
                                                        <Input 
                                                            type="number" 
                                                            value={item.receivedQuantity}
                                                            onChange={e => handleReceivedQuantityChange(item.productId, Number(e.target.value))}
                                                            max={item.billedQuantity}
                                                            className="h-8 text-right"
                                                        />
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow><TableCell colSpan={3} className="h-24 text-center">No items remaining to be received for this bill.</TableCell></TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                            {state.errors?.find(e => e.path.includes('items')) && <p className="text-red-500 text-xs">{state.errors?.find(e => e.path.includes('items'))?.message}</p>}
                        </div>
                    )}
                    <div className="space-y-2">
                        <Label htmlFor="notes">Notes</Label>
                        <Textarea id="notes" name="notes" placeholder="e.g., Some items were damaged, partial delivery..." />
                    </div>
                 </CardContent>
                 <CardFooter className="justify-end gap-2">
                     <Button variant="outline" asChild><Link href="/store/receipts">Cancel</Link></Button>
                    <Button type="submit" disabled={isPending || !selectedBillId || items.length === 0}>
                        {isPending ? 'Confirming Receipt...' : 'Confirm Receipt & Update Stock'}
                    </Button>
                 </CardFooter>
            </Card>
        </form>
    );
}
