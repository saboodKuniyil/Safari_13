
'use client';

import * as React from 'react';
import { useActionState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CalendarIcon } from 'lucide-react';
import { createVendorPayment, getNextPurchasePaymentId } from '@/app/purchase/payment/actions';
import { useToast } from '@/hooks/use-toast';
import { useModules } from '@/context/modules-context';
import type { Bill, Vendor, Account, AppliedBill, Customer, Employee, PurchasePayment } from '@/lib/db';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../ui/card';
import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { useRouter, useSearchParams } from 'next/navigation';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Checkbox } from '../ui/checkbox';

const initialState = { message: '', errors: [] };

interface VendorPaymentFormProps {
    vendors: Vendor[];
    bills: Bill[];
    accounts: Account[];
    customers: Customer[];
    employees: Employee[];
    allPayments: PurchasePayment[];
}

type BillWithBalance = Bill & { balanceDue: number };

export function VendorPaymentForm({ vendors, bills, accounts, customers, employees, allPayments }: VendorPaymentFormProps) {
    const [state, dispatch] = useActionState(createVendorPayment, initialState);
    const [isPending, startTransition] = useTransition();
    const [nextId, setNextId] = React.useState('');
    const [selectedVendorId, setSelectedVendorId] = React.useState<string | null>(null);
    const [outstandingBills, setOutstandingBills] = React.useState<BillWithBalance[]>([]);
    const [appliedBills, setAppliedBills] = React.useState<AppliedBill[]>([]);
    const [paymentAmount, setPaymentAmount] = React.useState<number>(0);
    const [paymentDate, setPaymentDate] = React.useState<Date | undefined>(new Date());
    const [paymentMethod, setPaymentMethod] = React.useState<string>('');
    const [paidFromAccountId, setPaidFromAccountId] = React.useState<string>('');
    
    const { toast } = useToast();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { currency } = useModules();
    const formRef = React.useRef<HTMLFormElement>(null);

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    React.useEffect(() => {
        if (state.message) {
            if (state.errors && state.errors.length > 0) {
                const errorMessages = state.errors.map(e => `${e.path.join('.')}: ${e.message}`).join('\n');
                toast({ variant: 'destructive', title: 'Error', description: errorMessages || state.message });
            } else {
                toast({ title: 'Success', description: state.message });
                router.push('/purchase/payment');
            }
        }
    }, [state, toast, router]);

    React.useEffect(() => {
        getNextPurchasePaymentId().then(setNextId);
    }, []);

    // Pre-fill form from URL query parameters
    React.useEffect(() => {
        const vendorId = searchParams.get('vendorId');
        const billId = searchParams.get('billId');
        const amount = searchParams.get('amount');

        if (vendorId) {
            setSelectedVendorId(vendorId);
        }
        if (billId && amount) {
             const bill = bills.find(b => b.id === billId);
             if(bill) {
                setAppliedBills([{ billId, amount: parseFloat(amount), discount: 0 }]);
             }
        }
    }, [searchParams, bills]);

    React.useEffect(() => {
        if (selectedVendorId) {
            const vendorBills = bills.filter(b => b.vendorId === selectedVendorId && (b.status === 'open' || b.status === 'partially-paid'));
            
            const billsWithBalance = vendorBills.map(bill => {
                const paymentsForBill = allPayments
                    .flatMap(p => p.bills)
                    .filter(appliedBill => appliedBill.billId === bill.id);
                const amountPaid = paymentsForBill.reduce((sum, p) => sum + p.amount + (p.discount || 0), 0);
                const balanceDue = bill.totalAmount - amountPaid;
                return { ...bill, balanceDue };
            }).filter(b => b.balanceDue > 0.01);

            setOutstandingBills(billsWithBalance);
            
            const billIdFromQuery = searchParams.get('billId');
            if (!billIdFromQuery) {
                setAppliedBills([]);
            }
        } else {
            setOutstandingBills([]);
            setAppliedBills([]);
        }
    }, [selectedVendorId, bills, allPayments, searchParams]);

    const handleBillSelection = (billId: string, checked: boolean) => {
        const bill = outstandingBills.find(b => b.id === billId);
        if (!bill) return;

        if (checked) {
            setAppliedBills(prev => [...prev, { billId, amount: bill.balanceDue, discount: 0 }]);
        } else {
            setAppliedBills(prev => prev.filter(b => b.billId !== billId));
        }
    };

    const handleAppliedAmountChange = (billId: string, newAmount: number, field: 'amount' | 'discount') => {
        setAppliedBills(prev => prev.map(bill => {
            if (bill.billId === billId) {
                const balanceDue = outstandingBills.find(i => i.id === billId)?.balanceDue || 0;
                let updatedAmount = field === 'amount' ? newAmount : bill.amount;
                let updatedDiscount = field === 'discount' ? newAmount : (bill.discount || 0);

                if(field === 'discount') {
                    updatedAmount = balanceDue - updatedDiscount;
                }
                
                return { ...bill, amount: updatedAmount, discount: updatedDiscount };
            }
            return bill;
        }));
    };
    
    React.useEffect(() => {
        const totalApplied = appliedBills.reduce((sum, b) => sum + b.amount, 0);
        setPaymentAmount(totalApplied);
    }, [appliedBills]);
    
    const amountToApply = appliedBills.reduce((sum, b) => sum + b.amount + (b.discount || 0), 0);
    const amountDifference = paymentAmount - appliedBills.reduce((acc, b) => b.amount, 0);

    const cashAccounts = accounts.filter(a => a.type === 'Cash');
    const bankAccounts = accounts.filter(a => a.type === 'Bank');

    const getPaidFromOptions = () => {
        switch (paymentMethod) {
            case 'Cash':
                return cashAccounts.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>);
            case 'Bank':
                return bankAccounts.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>);
            case 'Vendor':
                return vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>);
            case 'Customer':
                 return customers.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>);
            case 'Employee':
                 return employees.map(e => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>);
            default:
                return [];
        }
    };

    return (
        <form ref={formRef} action={dispatch}>
             <Card>
                <CardHeader>
                    <CardTitle>Vendor Payment Voucher</CardTitle>
                    <CardDescription>Record a payment made to a vendor against their outstanding bills.</CardDescription>
                </CardHeader>
                 <CardContent className="space-y-6">
                    <input type="hidden" name="id" value={nextId} />
                    <input type="hidden" name="paymentDate" value={paymentDate ? format(paymentDate, 'yyyy-MM-dd') : ''} />
                    <input type="hidden" name="vendorId" value={selectedVendorId || ''} />
                    <input type="hidden" name="paymentMethod" value={paymentMethod} />
                    <input type="hidden" name="paidFromAccountId" value={paidFromAccountId} />
                    <input type="hidden" name="bills" value={JSON.stringify(appliedBills)} />
                    <input type="hidden" name="amount" value={String(paymentAmount)} />
                    <input type="hidden" name="notes" value="" />

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                        <div className="space-y-1">
                           <Label htmlFor="vendorId-select">Vendor*</Label>
                           <Select value={selectedVendorId || ''} onValueChange={setSelectedVendorId}>
                               <SelectTrigger id="vendorId-select"><SelectValue placeholder="Select a vendor" /></SelectTrigger>
                               <SelectContent>{vendors.map((v) => (<SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>))}</SelectContent>
                           </Select>
                        </div>
                        <div className="space-y-1">
                            <Label>Payment Date*</Label>
                            <Popover>
                                <PopoverTrigger asChild><Button variant={'outline'} className={cn('w-full justify-start text-left font-normal', !paymentDate && 'text-muted-foreground')}><CalendarIcon className="mr-2 h-4 w-4" />{paymentDate ? format(paymentDate, 'dd MMM yyyy') : <span>Pick a date</span>}</Button></PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={paymentDate} onSelect={setPaymentDate} initialFocus /></PopoverContent>
                            </Popover>
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="paymentMethod-select">Payment Method*</Label>
                            <Select value={paymentMethod} onValueChange={setPaymentMethod}><SelectTrigger id="paymentMethod-select"><SelectValue placeholder="Select a method" /></SelectTrigger><SelectContent><SelectItem value="Cash">Cash</SelectItem><SelectItem value="Bank">Bank</SelectItem><SelectItem value="Vendor">Vendor</SelectItem><SelectItem value="Customer">Customer</SelectItem><SelectItem value="Employee">Employee</SelectItem></SelectContent></Select>
                        </div>
                         <div className="space-y-1">
                            <Label htmlFor="paidFromAccountId-select">Paid From*</Label>
                            <Select value={paidFromAccountId} onValueChange={setPaidFromAccountId}><SelectTrigger id="paidFromAccountId-select"><SelectValue placeholder="Select an account" /></SelectTrigger><SelectContent>{getPaidFromOptions()}</SelectContent></Select>
                        </div>
                    </div>
                    
                    {selectedVendorId && (
                        <div className="space-y-2">
                            <Label>Outstanding Bills</Label>
                            <div className="rounded-md border max-h-64 overflow-y-auto">
                                <Table>
                                    <TableHeader><TableRow><TableHead className="w-10"></TableHead><TableHead>Bill #</TableHead><TableHead>Due Date</TableHead><TableHead className="text-right">Amount Due</TableHead><TableHead className="w-32 text-right">Discount</TableHead><TableHead className="w-40 text-right">Payment</TableHead></TableRow></TableHeader>
                                    <TableBody>
                                    {outstandingBills.length > 0 ? (
                                        outstandingBills.map(bill => (
                                            <TableRow key={bill.id} data-state={appliedBills.some(ab => ab.billId === bill.id) && "selected"}>
                                                <TableCell><Checkbox onCheckedChange={(checked) => handleBillSelection(bill.id, checked as boolean)} checked={appliedBills.some(ab => ab.billId === bill.id)} /></TableCell>
                                                <TableCell>{bill.id}</TableCell>
                                                <TableCell>{bill.dueDate}</TableCell>
                                                <TableCell className="text-right font-mono">{formatCurrency(bill.balanceDue)}</TableCell>
                                                <TableCell>
                                                    <Input type="number" step="0.01" value={appliedBills.find(ab => ab.billId === bill.id)?.discount || ''} onChange={e => handleAppliedAmountChange(bill.id, Number(e.target.value), 'discount')} disabled={!appliedBills.some(ab => ab.billId === bill.id)} className="h-8 text-right" placeholder="0.00" />
                                                </TableCell>
                                                <TableCell>
                                                    <Input type="number" step="0.01" value={appliedBills.find(ab => ab.billId === bill.id)?.amount || ''} onChange={e => handleAppliedAmountChange(bill.id, Number(e.target.value), 'amount')} disabled={!appliedBills.some(ab => ab.billId === bill.id)} className="h-8 text-right" />
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow><TableCell colSpan={6} className="h-24 text-center">No outstanding bills for this vendor.</TableCell></TableRow>
                                    )}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    )}
                    <div className="flex justify-end pt-4">
                        <div className="w-96 space-y-2">
                             <div className="flex justify-between items-center"><Label htmlFor="payment-amount">Payment Amount</Label><Input id="payment-amount" type="number" step="0.01" value={paymentAmount} onChange={e => setPaymentAmount(Number(e.target.value))} className="w-32 text-right font-semibold" /></div>
                             <div className="flex justify-between text-sm"><span className="text-muted-foreground">Amount Applied</span><span>{formatCurrency(amountToApply)}</span></div>
                             <div className="flex justify-between font-bold text-base border-t pt-2"><span className={cn(amountDifference !== 0 && 'text-destructive')}>Overpayment / Underpayment</span><span className={cn(amountDifference !== 0 && 'text-destructive')}>{formatCurrency(amountDifference)}</span></div>
                        </div>
                    </div>
                 </CardContent>
                 <CardFooter className="justify-end gap-2">
                     <Button variant="outline" asChild><Link href="/purchase/payment">Cancel</Link></Button>
                    <Button type="submit" disabled={isPending || !selectedVendorId || paymentAmount <= 0}>
                        {isPending ? 'Recording Payment...' : 'Record Payment'}
                    </Button>
                 </CardFooter>
            </Card>
        </form>
    );
}
