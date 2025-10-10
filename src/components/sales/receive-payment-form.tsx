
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
import type { Invoice, Customer, Account, AppliedInvoice, Vendor, Employee, Payment } from '@/lib/db';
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
    allPayments: Payment[];
}

type InvoiceWithBalance = Invoice & { balanceDue: number };

export function ReceivePaymentForm({ customers, invoices, accounts, vendors, employees, allPayments }: ReceivePaymentFormProps) {
    const [state, dispatch] = useActionState(createPayment, initialState);
    const [isPending, startTransition] = useTransition();
    const [nextId, setNextId] = React.useState('');
    const [selectedCustomerId, setSelectedCustomerId] = React.useState<string | null>(null);
    const [outstandingInvoices, setOutstandingInvoices] = React.useState<InvoiceWithBalance[]>([]);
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
        if (customerId) {
            setSelectedCustomerId(customerId);
        }
    }, [searchParams]);

    React.useEffect(() => {
        if (selectedCustomerId) {
            const customer = customers.find(c => c.id === selectedCustomerId);
            const customerName = customer?.displayName || customer?.name;
            // The logic for finding customer invoices needs to be more robust.
            // It should not rely on the customer name from the invoice record,
            // but rather map invoices to customers via a consistent ID.
            // For now, we assume invoice.customer holds a name that can be matched.
            const customerInvoices = invoices.filter(inv => {
                const invCustomer = customers.find(c => c.displayName === inv.customer || c.name === inv.customer);
                return invCustomer?.id === selectedCustomerId && (inv.status === 'sent' || inv.status === 'overdue' || inv.status === 'partially-paid');
            });
            
            const invoicesWithBalance = customerInvoices.map(invoice => {
                const paymentsForInvoice = allPayments
                    .flatMap(p => p.invoices)
                    .filter(appliedInv => appliedInv.invoiceId === invoice.id);
                const amountPaid = paymentsForInvoice.reduce((sum, p) => sum + p.amount + (p.discount || 0), 0);
                const balanceDue = invoice.totalAmount - amountPaid;
                return { ...invoice, balanceDue };
            }).filter(inv => inv.balanceDue > 0.01);
            
            setOutstandingInvoices(invoicesWithBalance);

            const invoiceIdFromQuery = searchParams.get('invoiceId');
            if (invoiceIdFromQuery) {
                const targetInvoice = invoicesWithBalance.find(inv => inv.id === invoiceIdFromQuery);
                if(targetInvoice) {
                    setAppliedInvoices([{ invoiceId: invoiceIdFromQuery, amount: targetInvoice.balanceDue, discount: 0 }]);
                }
            } else {
                 setAppliedInvoices([]);
            }
        } else {
            setOutstandingInvoices([]);
            setAppliedInvoices([]);
        }
    }, [selectedCustomerId, invoices, customers, allPayments, searchParams]);

    const handleInvoiceSelection = (invoiceId: string, checked: boolean) => {
        const invoice = outstandingInvoices.find(b => b.id === invoiceId);
        if (!invoice) return;

        if (checked) {
            setAppliedInvoices(prev => [...prev, { invoiceId, amount: invoice.balanceDue, discount: 0 }]);
        } else {
            setAppliedInvoices(prev => prev.filter(inv => inv.invoiceId !== invoiceId));
        }
    };

    const handleAppliedAmountChange = (invoiceId: string, newAmount: number, field: 'amount' | 'discount') => {
        setAppliedInvoices(prev => prev.map(inv => {
            if (inv.invoiceId === invoiceId) {
                const balanceDue = outstandingInvoices.find(i => i.id === invoiceId)?.balanceDue || 0;
                let updatedAmount = field === 'amount' ? newAmount : inv.amount;
                let updatedDiscount = field === 'discount' ? newAmount : (inv.discount || 0);
                
                if(field === 'discount') {
                    updatedAmount = balanceDue - updatedDiscount;
                }
                
                return { ...inv, amount: updatedAmount, discount: updatedDiscount };
            }
            return inv;
        }));
    };
    
    React.useEffect(() => {
        const totalApplied = appliedInvoices.reduce((sum, inv) => sum + inv.amount, 0);
        setPaymentAmount(totalApplied);
    }, [appliedInvoices]);
    
    const amountToApply = appliedInvoices.reduce((sum, b) => sum + b.amount + (b.discount || 0), 0);
    const amountDifference = paymentAmount - appliedInvoices.reduce((acc, b) => b.amount, 0);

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
        <form ref={formRef} action={dispatch}>
             <Card>
                <CardHeader>
                    <CardTitle>Receive Payment</CardTitle>
                    <CardDescription>Record a payment received from a customer against their outstanding invoices.</CardDescription>
                </CardHeader>
                 <CardContent className="space-y-6">
                    <input type="hidden" name="id" value={nextId} />
                    <input type="hidden" name="paymentDate" value={paymentDate ? format(paymentDate, 'yyyy-MM-dd') : ''} />
                    <input type="hidden" name="customerId" value={selectedCustomerId || ''} />
                    <input type="hidden" name="paymentMethod" value={paymentMethod} />
                    <input type="hidden" name="depositAccountId" value={depositAccountId} />
                    <input type="hidden" name="invoices" value={JSON.stringify(appliedInvoices)} />
                    <input type="hidden" name="amount" value={String(paymentAmount)} />
                    <input type="hidden" name="notes" value="" /> 

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                        <div className="space-y-1">
                           <Label htmlFor="customerId-select">Customer*</Label>
                           <Select value={selectedCustomerId || ''} onValueChange={setSelectedCustomerId}>
                               <SelectTrigger id="customerId-select"><SelectValue placeholder="Select a customer" /></SelectTrigger>
                               <SelectContent>{customers.map((c) => (<SelectItem key={c.id} value={c.id}>{c.displayName || c.name}</SelectItem>))}</SelectContent>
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
                            <Label htmlFor="depositAccountId-select">Deposit To*</Label>
                            <Select value={depositAccountId} onValueChange={setDepositAccountId}><SelectTrigger id="depositAccountId-select"><SelectValue placeholder="Select an account" /></SelectTrigger><SelectContent>{getDepositOptions()}</SelectContent></Select>
                        </div>
                    </div>
                    
                    {selectedCustomerId && (
                        <div className="space-y-2">
                            <Label>Outstanding Invoices</Label>
                            <div className="rounded-md border max-h-64 overflow-y-auto">
                                <Table>
                                    <TableHeader><TableRow><TableHead className="w-10"></TableHead><TableHead>Invoice #</TableHead><TableHead>Due Date</TableHead><TableHead className="text-right">Amount Due</TableHead><TableHead className="w-32 text-right">Discount</TableHead><TableHead className="w-40 text-right">Payment</TableHead></TableRow></TableHeader>
                                    <TableBody>
                                    {outstandingInvoices.length > 0 ? (
                                        outstandingInvoices.map(invoice => (
                                            <TableRow key={invoice.id} data-state={appliedInvoices.some(ai => ai.invoiceId === invoice.id) && "selected"}>
                                                <TableCell><Checkbox onCheckedChange={(checked) => handleInvoiceSelection(invoice.id, checked as boolean)} checked={appliedInvoices.some(ai => ai.invoiceId === invoice.id)} /></TableCell>
                                                <TableCell>{invoice.id}</TableCell>
                                                <TableCell>{invoice.dueDate}</TableCell>
                                                <TableCell className="text-right font-mono">{formatCurrency(invoice.balanceDue)}</TableCell>
                                                <TableCell>
                                                    <Input type="number" step="0.01" value={appliedInvoices.find(ai => ai.invoiceId === invoice.id)?.discount || ''} onChange={e => handleAppliedAmountChange(invoice.id, Number(e.target.value), 'discount')} disabled={!appliedInvoices.some(ai => ai.invoiceId === invoice.id)} className="h-8 text-right" placeholder="0.00" />
                                                </TableCell>
                                                <TableCell>
                                                    <Input type="number" step="0.01" value={appliedInvoices.find(ai => ai.invoiceId === invoice.id)?.amount || ''} onChange={e => handleAppliedAmountChange(invoice.id, Number(e.target.value), 'amount')} disabled={!appliedInvoices.some(ai => ai.invoiceId === invoice.id)} className="h-8 text-right" />
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow><TableCell colSpan={6} className="h-24 text-center">No outstanding invoices for this customer.</TableCell></TableRow>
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
                             <div className="flex justify-between font-bold text-base border-t pt-2"><span className={cn(amountDifference !== 0 && 'text-destructive')}>Overpayment / Underpayment</span><span className={cn(amountDifference !== 0 && 'text-destructive')}>{formatCurrency(amountDifference)}</span></div>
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
