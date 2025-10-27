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
import type { Bill, Product, GoodsReceivedNoteItem, GoodsReceivedNote, Unit, UnitOfMeasure } from '@/lib/db';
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
import { getGoodsReceivedNotes, getProducts as fetchProducts, getUnits } from '@/lib/db';
import { Checkbox } from '../ui/checkbox';

const initialState = { message: '', errors: [], grnId: '' };

interface CreateGrnFormProps {
    bills: Bill[];
    products: Product[];
}

type BillWithBalance = Bill & { balanceDue: number };

const getBaseUnitForProduct = (product: Product, allUoms: UnitOfMeasure[]): string | undefined => {
    return allUoms.find(uom => uom.units.some(u => u.name === product.unit || u.abbreviation === product.unit))?.baseUnit;
};

const getConversionFactor = (unitName: string, baseUnitName: string, allUoms: UnitOfMeasure[]): number => {
    if (unitName === baseUnitName) return 1;
    const uomGroup = allUoms.find(uom => uom.baseUnit === baseUnitName);
    if (!uomGroup) return 1;
    const unit = uomGroup.units.find((u: Unit) => u.name === unitName || u.abbreviation === unitName);
    return unit?.factor || 1;
};

const convertToUnit = (quantity: number, fromUnit: string, toUnit: string, baseUnit: string, allUoms: UnitOfMeasure[]): number => {
    const fromFactor = getConversionFactor(fromUnit, baseUnit, allUoms);
    const toFactor = getConversionFactor(toUnit, baseUnit, allUoms);

    if (toFactor === 0) return quantity;
    
    const quantityInBase = quantity * fromFactor;
    return quantityInBase / toFactor;
};

export function CreateGrnForm({ bills, products }: CreateGrnFormProps) {
    const [state, dispatch] = useActionState(createGrnAction, initialState);
    const [isPending, startTransition] = useTransition();
    const [nextId, setNextId] = React.useState('');
    const [items, setItems] = React.useState<GoodsReceivedNoteItem[]>([]);
    const [grnDate, setGrnDate] = React.useState<Date | undefined>(new Date());
    const [selectedBillId, setSelectedBillId] = React.useState<string | null>(null);
    const [allGrns, setAllGrns] = React.useState<GoodsReceivedNote[]>([]);
    const [allUoms, setAllUoms] = React.useState<UnitOfMeasure[]>([]);
    
    const { toast } = useToast();
    const router = useRouter();
    const searchParams = useSearchParams();
    const formRef = React.useRef<HTMLFormElement>(null);

    const availableBills = React.useMemo(() => {
        return bills.filter(b => b.status === 'pending-verification' || b.status === 'open' || b.status === 'partially-paid' || b.status === 'partially-received');
    }, [bills]);
    
    React.useEffect(() => {
        async function fetchInitialData() {
            const [fetchedGrns, fetchedUoms] = await Promise.all([
                getGoodsReceivedNotes(),
                getUnits()
            ]);
            setAllGrns(fetchedGrns);
            setAllUoms(fetchedUoms);
        }
        fetchInitialData();
        getNextGrnId().then(setNextId);
        
        const billIdFromUrl = searchParams.get('billId');
        if (billIdFromUrl) {
            setSelectedBillId(billIdFromUrl);
        }
    }, [searchParams]);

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
        if (selectedBillId) {
            const bill = bills.find(b => b.id === selectedBillId);
            if (bill) {
                const grnsForThisBill = allGrns.filter(grn => grn.billId === selectedBillId);
                
                const receivedQuantitiesInBase: Record<string, number> = {};

                grnsForThisBill.forEach(grn => {
                    grn.items.forEach(item => {
                        const product = products.find(p => p.id === item.productId);
                        if(product) {
                            const baseUnit = getBaseUnitForProduct(product, allUoms);
                            if(baseUnit) {
                                const receivedQtyInBase = convertToUnit(item.receivedQuantity, item.unit, baseUnit, baseUnit, allUoms);
                                receivedQuantitiesInBase[item.productId] = (receivedQuantitiesInBase[item.productId] || 0) + receivedQtyInBase;
                            }
                        }
                    });
                });

                const grnItems = bill.items.map(item => {
                    const product = products.find(p => p.id === item.productId);
                    if (!product) return null;

                    const baseUnit = getBaseUnitForProduct(product, allUoms);
                    if (!baseUnit) return null;

                    const billedQtyInBase = convertToUnit(item.quantity, item.unit, baseUnit, baseUnit, allUoms);
                    const alreadyReceivedInBase = receivedQuantitiesInBase[item.productId] || 0;
                    const remainingQtyInBase = billedQtyInBase - alreadyReceivedInBase;
                    const remainingQtyInOriginalUnit = convertToUnit(remainingQtyInBase, baseUnit, item.unit, baseUnit, allUoms);
                    
                    return {
                        productId: item.productId,
                        name: item.name,
                        billedQuantity: item.quantity,
                        receivedQuantity: Math.max(0, remainingQtyInOriginalUnit), 
                        unit: item.unit
                    };
                }).filter((item): item is GoodsReceivedNoteItem => item !== null && item.receivedQuantity > 0.001);

                setItems(grnItems);
            }
        } else {
            setItems([]);
        }
    }, [selectedBillId, bills, allGrns, products, allUoms]);


    const handleReceivedQuantityChange = (productId: string, quantity: number) => {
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
                            <div className="rounded-md border max-h-64 overflow-y-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Product</TableHead>
                                            <TableHead className="text-right">Billed Qty</TableHead>
                                            <TableHead className="w-40 text-right">Receiving Qty</TableHead>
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
