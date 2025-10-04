
'use client';

import * as React from 'react';
import { useActionState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CalendarIcon } from 'lucide-react';
import { createPayment, getNextPaymentId } from '@/app/sales/receipts/actions';
import { useToast } from '@/hooks/use-toast';
import { useModules } from '@/context/modules-context';
import type { Invoice, Customer, Account, AppliedInvoice, Vendor, Employee } from '@/lib/db';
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

interface ReceivePaymentFormProps {
    customers: Customer[];
    invoices: Invoice[];
    accounts: Account[];
    vendors: Vendor[];
    employees: Employee[];
}

export function ReceivePaymentForm({ customers, invoices, accounts, vendors, employees }: ReceivePaymentFormProps) {
    const [state, dispatch] = useActionState(createPayment, initialState);
    const [isPending, startTransition] = useTransition();
    const [nextId, setNextId] = React.useState('');
    const [selectedCustomerId, setSelectedCustomerId] = React.useState<string | null>(null);
    const [outstandingInvoices, setOutstandingInvoices] = React.useState<Invoice[]>([]);
    const [appliedInvoices, setAppliedInvoices] = React.useState<AppliedInvoice[]>([]);
    const [paymentAmount, setPaymentAmount] = React.useState<number>(0);
    const [paymentDate, setPaymentDate] = React.useState<Date | undefined>(new Date());
    const [paymentMethod, setPaymentMethod] = React.useState<string>('');
    const [depositAccountId, setDepositAccountId] = React.useState<string>('');
    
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
                router.push('/sales/receipts');
            }
        }
    }, [state, toast, router]);

    React.useEffect(() => {
        getNextPaymentId().then(setNextId);
    }, []);
    
    // Pre-fill form from URL query parameters
    React.useEffect(() => {
        const customerId = searchParams.get('customerId');
        const invoiceId = searchParams.get('invoiceId');
        const amount = searchParams.get('amount');

        if (customerId) {
            setSelectedCustomerId(customerId);
        }
        if (invoiceId && amount) {
             const invoice = invoices.find(inv => inv.id === invoiceId);
             if(invoice) {
                setAppliedInvoices([{ invoiceId, amount: parseFloat(amount) }]);
             }
        }
    }, [searchParams, invoices]);

    React.useEffect(() => {
        if (selectedCustomerId) {
            const customerName = customers.find(c => c.id === selectedCustomerId)?.name;
            const openInvoices = invoices.filter(inv => inv.customer === customerName && (inv.status === 'sent' || inv.status === 'overdue'));
            setOutstandingInvoices(openInvoices);
            
            const invoiceIdFromQuery = searchParams.get('invoiceId');
            if (!invoiceIdFromQuery) {
                setAppliedInvoices([]);
            }
        } else {
            setOutstandingInvoices([]);
            setAppliedInvoices([]);
        }
    }, [selectedCustomerId, invoices, customers, searchParams]);

    const handleInvoiceSelection = (invoiceId: string, checked: boolean) => {
        const invoice = outstandingInvoices.find(inv => inv.id === invoiceId);
        if (!invoice) return;

        if (checked) {
            setAppliedInvoices(prev => [...prev, { invoiceId, amount: invoice.totalAmount }]);
        } else {
            setAppliedInvoices(prev => prev.filter(inv => inv.invoiceId !== invoiceId));
        }
    };
    
    React.useEffect(() => {
        const totalApplied = appliedInvoices.reduce((sum, inv) => sum + inv.amount, 0);
        setPaymentAmount(totalApplied);
    }, [appliedInvoices]);
    
    const amountToApply = appliedInvoices.reduce((sum, b) => sum + b.amount, 0);
    const amountDifference = paymentAmount - amountToApply;

    const handleSubmitWrapper = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        
        if (!selectedCustomerId || !paymentMethod || !depositAccountId) {
            toast({ variant: 'destructive', title: 'Missing Information', description: 'Please fill all required fields.'});
            return;
        }

        const formData = new FormData(formRef.current!);
        formData.set('customerId', selectedCustomerId);
        formData.set('paymentMethod', paymentMethod);
        formData.set('depositAccountId', depositAccountId);
        formData.set('invoices', JSON.stringify(appliedInvoices));
        formData.set('amount', String(paymentAmount));
        
        startTransition(() => {
            dispatch(formData);
        });
    };
    
    const cashAccounts = accounts.filter(a => a.type === 'Cash');
    const bankAccounts = accounts.filter(a => a.type === 'Bank');

    const getDepositOptions = () => {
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
        <form ref={formRef} onSubmit={handleSubmitWrapper}>
             <Card>
                <CardHeader>
                    <CardTitle>Receive Payment</CardTitle>
                    <CardDescription>Record a payment received from a customer against their outstanding invoices.</CardDescription>
                </CardHeader>
                 <CardContent className="space-y-6">
                    <input type="hidden" name="id" value={nextId} />
                    <input type="hidden" name="paymentDate" value={paymentDate ? format(paymentDate, 'yyyy-MM-dd') : ''} />

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                        <div className="space-y-1">
                           <Label htmlFor="customerId">Customer*</Label>
                           <Select value={selectedCustomerId || ''} onValueChange={setSelectedCustomerId}>
                               <SelectTrigger><SelectValue placeholder="Select a customer" /></SelectTrigger>
                               <SelectContent>{customers.map((c) => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}</SelectContent>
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
                            <Label htmlFor="paymentMethod">Payment Method*</Label>
                            <Select name="paymentMethod" value={paymentMethod} onValueChange={setPaymentMethod}>
                                <SelectTrigger><SelectValue placeholder="Select a method" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Cash">Cash</SelectItem>
                                    <SelectItem value="Bank">Bank</SelectItem>
                                    <SelectItem value="Vendor">Vendor</SelectItem>
                                    <SelectItem value="Customer">Customer</SelectItem>
                                    <SelectItem value="Employee">Employee</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                         <div className="space-y-1">
                            <Label htmlFor="depositAccountId">Deposit To*</Label>
                            <Select name="depositAccountId" value={depositAccountId} onValueChange={setDepositAccountId}>
                                <SelectTrigger><SelectValue placeholder="Select an account" /></SelectTrigger>
                                <SelectContent>{getDepositOptions()}</SelectContent>
                            </Select>
                        </div>
                    </div>
                    
                    {selectedCustomerId && (
                        <div className="space-y-2">
                            <Label>Outstanding Invoices</Label>
                            <div className="rounded-md border max-h-64 overflow-y-auto">
                                <Table>
                                    <TableHeader><TableRow><TableHead className="w-10"></TableHead><TableHead>Invoice #</TableHead><TableHead>Due Date</TableHead><TableHead className="text-right">Amount Due</TableHead></TableRow></TableHeader>
                                    <TableBody>
                                    {outstandingInvoices.length > 0 ? (
                                        outstandingInvoices.map(inv => (
                                            <TableRow key={inv.id}>
                                                <TableCell><Checkbox onCheckedChange={(checked) => handleInvoiceSelection(inv.id, checked as boolean)} checked={appliedInvoices.some(ai => ai.invoiceId === inv.id)} /></TableCell>
                                                <TableCell>{inv.id}</TableCell>
                                                <TableCell>{inv.dueDate}</TableCell>
                                                <TableCell className="text-right font-mono">{formatCurrency(inv.totalAmount)}</TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow><TableCell colSpan={4} className="h-24 text-center">No outstanding invoices for this customer.</TableCell></TableRow>
                                    )}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    )}
                    <div className="flex justify-end pt-4">
                        <div className="w-96 space-y-2">
                             <div className="flex justify-between items-center"><Label htmlFor="payment-amount">Payment Amount</Label><Input id="payment-amount" type="number" step="0.01" value={paymentAmount} onChange={e => setPaymentAmount(Number(e.target.value))} className="w-32 text-right font-semibold" /></div>
                             <div className="flex justify-between text-sm"><span className="text-muted-foreground">Amount to Apply</span><span>{formatCurrency(amountToApply)}</span></div>
                             <div className="flex justify-between font-bold text-base border-t pt-2"><span className={cn(amountDifference !== 0 && 'text-destructive')}>Amount to Credit</span><span className={cn(amountDifference !== 0 && 'text-destructive')}>{formatCurrency(amountDifference)}</span></div>
                        </div>
                    </div>
                 </CardContent>
                 <CardFooter className="justify-end gap-2">
                     <Button variant="outline" asChild><Link href="/sales/receipts">Cancel</Link></Button>
                    <Button type="submit" disabled={isPending || !selectedCustomerId || paymentAmount <= 0}>
                        {isPending ? 'Recording Payment...' : 'Record Payment'}
                    </Button>
                 </CardFooter>
            </Card>
        </form>
    );
}
