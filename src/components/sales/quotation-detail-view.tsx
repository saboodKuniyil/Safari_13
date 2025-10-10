

'use client';

import * as React from 'react';
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { Quotation, QuotationItem } from "@/lib/db";
import { Button } from "../ui/button"
import { Pencil, Save, Trash2, Plus, Printer, X, ShoppingBag, Send, CheckCircle2, XCircle, FileSignature, Redo } from "lucide-react"
import { useModules } from '@/context/modules-context';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { useActionState } from 'react';
import { updateQuotationAction, updateQuotationStatus } from '@/app/sales/quotations/actions';
import { useToast } from '@/hooks/use-toast';
import { QuotationPrintLayout } from './quotation-print-layout';
import ReactDOMServer from 'react-dom/server';
import Image from 'next/image';
import { createSalesOrderFromQuotation } from '@/app/sales/sales-orders/actions';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { getCustomers } from '@/lib/db';
import type { Customer } from '@/lib/db';
import { DeleteQuotationDialog } from './delete-quotation-dialog';

interface QuotationDetailViewProps {
    quotation: Quotation;
}

const statusColors: Record<Quotation['status'], string> = {
    draft: 'bg-gray-500/20 text-gray-700 dark:text-gray-300',
    sent: 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
    approved: 'bg-green-500/20 text-green-700 dark:text-green-300',
    rejected: 'bg-red-500/20 text-red-700 dark:text-red-300',
    converted: 'bg-purple-500/20 text-purple-700 dark:text-purple-300',
};

const initialState = { message: '', errors: {} };

// This function adapts the old data structure (with tasks) to the new one (with items)
const adaptQuotationData = (quotation: Quotation): QuotationItem[] => {
    if (quotation.items) {
        // Ensure total is calculated correctly if it's missing
        return quotation.items.map(item => ({
            ...item,
            marginPercent: item.marginPercent || 0,
            marginAmount: item.marginAmount || 0,
            total: item.quantity * item.rate
        }));
    }
    // @ts-ignore - Handle old data structure for backward compatibility
    if (quotation.tasks) {
         // @ts-ignore
        return quotation.tasks.map(task => ({
            id: task.id,
            title: task.title,
            description: task.description || '',
            quantity: 1,
            rate: task.totalCost,
            total: task.totalCost,
            marginAmount: 0,
            marginPercent: 0,
        }));
    }
    return [];
}

export function QuotationDetailView({ quotation }: QuotationDetailViewProps) {
    const [updateState, updateDispatch] = useActionState(updateQuotationAction, initialState);
    const { currency, companyProfile, appSettings } = useModules();
    const [isEditing, setIsEditing] = React.useState(false);
    const [originalItems, setOriginalItems] = React.useState<QuotationItem[]>([]);
    const [items, setItems] = React.useState<QuotationItem[]>(adaptQuotationData(quotation));
    const [isCreatingSO, setIsCreatingSO] = React.useState(false);
    const [isChangingStatus, setIsChangingStatus] = React.useState(false);
    const [customerName, setCustomerName] = React.useState(quotation.customer);
    const [customerId, setCustomerId] = React.useState('');
    const [customers, setCustomers] = React.useState<Customer[]>([]);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const [title, setTitle] = React.useState(quotation.title);

    const { toast } = useToast();
    const router = useRouter();
    const formRef = React.useRef<HTMLFormElement>(null);
    
    React.useEffect(() => {
        getCustomers().then(customers => {
            setCustomers(customers);
            const currentCustomer = customers.find(c => c.name === quotation.customer || c.displayName === quotation.customer);
            if (currentCustomer) {
                setCustomerId(currentCustomer.id);
            }
        });
    }, [quotation.customer]);
    
    React.useEffect(() => {
        const cust = customers.find(c => c.id === customerId);
        if(cust) {
            setCustomerName(cust.displayName || cust.name);
        }
    }, [customerId, customers]);

    const subtotal = items.reduce((acc, item) => acc + item.total, 0);
    const taxPercentage = appSettings?.quotationSettings?.taxPercentage ?? 0;
    const taxAmount = subtotal * (taxPercentage / 100);
    const totalCost = subtotal + taxAmount;


    React.useEffect(() => {
        if (updateState.message) {
            if (updateState.errors) {
                toast({ variant: 'destructive', title: 'Error', description: updateState.message });
            } else {
                toast({ title: 'Success', description: updateState.message });
                setIsEditing(false);
            }
        }
    }, [updateState, toast]);

    const handleItemChange = (itemId: string, field: keyof QuotationItem, value: string | number) => {
        setItems(prevItems =>
            prevItems.map(item => {
                if (item.id === itemId) {
                    const updatedValue = typeof value === 'string' && (field === 'quantity' || field === 'rate' || field === 'marginPercent' || field === 'marginAmount') ? parseFloat(value) || 0 : value;
                    const updatedItem = { ...item, [field]: updatedValue };
                    
                    const isMarginApplied = (updatedItem.marginAmount ?? 0) > 0 || (updatedItem.marginPercent ?? 0) > 0;
                    const cost = isMarginApplied ? item.rate - (item.marginAmount || 0) : updatedItem.rate;

                    if (field === 'marginPercent') {
                        const newMarginAmount = cost * (Number(updatedItem.marginPercent) / 100);
                        updatedItem.marginAmount = parseFloat(newMarginAmount.toFixed(2));
                    } else if (field === 'marginAmount') {
                         if (cost > 0) {
                            const newMarginPercent = (Number(updatedItem.marginAmount) / cost) * 100;
                            updatedItem.marginPercent = parseFloat(newMarginPercent.toFixed(2));
                        } else {
                            updatedItem.marginPercent = 0;
                        }
                    }
                    
                    updatedItem.rate = parseFloat((cost + (updatedItem.marginAmount || 0)).toFixed(2));
                    updatedItem.total = parseFloat((updatedItem.quantity * updatedItem.rate).toFixed(2));
                    
                    return updatedItem;
                }
                return item;
            })
        );
    };

    const handleProductSelect = (itemId: string, productId: string) => {
        const product = products.find(p => p.id === productId);
        if (product) {
            setItems(prevItems =>
                prevItems.map(item => {
                    if (item.id === itemId) {
                        const rate = product.salesPrice;
                        const total = item.quantity * rate;
                        return {
                            ...item,
                            id: product.id,
                            title: product.name,
                            description: product.description || '',
                            rate,
                            imageUrl: product.imageUrl || '',
                            total,
                            marginAmount: 0,
                            marginPercent: 0,
                        };
                    }
                    return item;
                })
            );
        }
    }
    
    const handleAddItem = () => {
        const newItem: QuotationItem = {
            id: `manual-${Date.now()}`,
            title: 'New Item',
            description: '',
            quantity: 1,
            rate: 0,
            total: 0,
            imageUrl: '',
            marginAmount: 0,
            marginPercent: 0,
        };
        setItems(prevItems => [...prevItems, newItem]);
    };
    
    const handleRemoveItem = (itemId: string) => {
        if (items.length > 1) {
            setItems(items.filter(item => item.id !== itemId));
        }
    };
    
    const termsAndConditions = appSettings?.quotationSettings?.termsAndConditions || "1. Payment in 50% advance 40% in progress and 10% in delivery\n2. Variation should be calculated and charged accordingly\n3. Delivery of goods as per approved schedule by both party\n4. All Material included in quotation are as per approval of customer";
    
    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    const handlePrint = () => {
        const printWindow = window.open('', '_blank', 'height=800,width=800');
        if (printWindow) {
            const printContent = ReactDOMServer.renderToString(
                <QuotationPrintLayout
                    quotation={{ ...quotation, title, items, totalCost: subtotal, customer: customerName, customerId: customerId }} // Pass subtotal as it was before tax
                    companyProfile={companyProfile}
                    currency={currency}
                    appSettings={appSettings}
                />
            );
            printWindow.document.write(printContent);
            printWindow.document.close();
            printWindow.focus();
        }
    };

    const handleEditClick = () => {
        setOriginalItems(JSON.parse(JSON.stringify(items))); // Deep copy
        setIsEditing(true);
    };

    const handleCancelClick = () => {
        setItems(originalItems);
        setTitle(quotation.title);
        setCustomerName(quotation.customer);
        const currentCustomer = customers.find(c => c.name === quotation.customer || c.displayName === quotation.customer);
        if (currentCustomer) {
            setCustomerId(currentCustomer.id);
        }
        setIsEditing(false);
    };
    
    const handleChangeStatus = async (newStatus: Quotation['status']) => {
        setIsChangingStatus(true);
        const result = await updateQuotationStatus(quotation.id, newStatus);
        if (result.message.includes('success')) {
            toast({ variant: 'success', title: 'Success', description: result.message });
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.message });
        }
        setIsChangingStatus(false);
    };

    const handleCreateSalesOrder = async () => {
        setIsCreatingSO(true);
        const result = await createSalesOrderFromQuotation(quotation.id);
        if (result.salesOrderId) {
            toast({
                title: 'Success',
                description: 'Sales Order created successfully.',
            });
            router.push(`/sales/sales-orders`);
        } else {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: result.message || 'Failed to create Sales Order.',
            });
        }
        setIsCreatingSO(false);
    };

    return (
        <>
        <form ref={formRef} action={updateDispatch}>
            <input type="hidden" name="id" value={quotation.id} />
            <input type="hidden" name="items" value={JSON.stringify(items)} />
             <input type="hidden" name="customer" value={customerName} />
             <input type="hidden" name="customerId" value={customerId} />
            <Card className="p-4 md:p-6">
                <CardHeader className="p-0">
                    <div className="flex flex-col md:flex-row items-start justify-between gap-4">
                        <div>
                            {isEditing ? (
                                <Input 
                                    name="title" 
                                    value={title} 
                                    onChange={(e) => setTitle(e.target.value)} 
                                    className="text-3xl font-bold font-headline h-auto p-0 border-0 shadow-none focus-visible:ring-0"
                                />
                            ) : (
                                <h1 className="text-3xl font-bold font-headline">{title}</h1>
                            )}
                            <p className="text-muted-foreground">Quotation #{quotation.id}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap justify-end">
                             <Button type="button" variant="outline" onClick={handlePrint}>
                                <Printer className="mr-2 h-4 w-4" />
                                Print
                            </Button>
                            {isEditing ? (
                                <>
                                <Button type="submit">
                                    <Save className="mr-2 h-4 w-4" />
                                    Save
                                </Button>
                                <Button type="button" variant="ghost" onClick={handleCancelClick}>
                                    <X className="mr-2 h-4 w-4" />
                                    Cancel
                                </Button>
                                </>
                            ) : (
                                <Button type="button" variant="outline" onClick={handleEditClick}>
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Edit
                                </Button>
                            )}
                             <Button variant="destructive" size="icon" onClick={() => setIsDeleteDialogOpen(true)}>
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Delete Quotation</span>
                            </Button>
                            <Badge variant="outline" className={`capitalize text-lg border-0 ${statusColors[quotation.status]}`}>{quotation.status}</Badge>
                        </div>
                    </div>
                     <div className="border-t my-4" />
                    <div className="flex items-center gap-2 flex-wrap">
                        {quotation.status === 'draft' && (
                            <>
                                <Button type="button" size="sm" onClick={() => handleChangeStatus('sent')} disabled={isChangingStatus}><Send className="mr-2 h-4 w-4" />Mark as Sent</Button>
                                <Button type="button" size="sm" variant="secondary" onClick={() => handleChangeStatus('approved')} disabled={isChangingStatus}><CheckCircle2 className="mr-2 h-4 w-4" />Approve</Button>
                            </>
                        )}
                        {quotation.status === 'sent' && (
                             <>
                                <Button type="button" size="sm" onClick={() => handleChangeStatus('approved')} disabled={isChangingStatus}><CheckCircle2 className="mr-2 h-4 w-4" />Approve</Button>
                                <Button type="button" size="sm" variant="destructive" onClick={() => handleChangeStatus('rejected')} disabled={isChangingStatus}><XCircle className="mr-2 h-4 w-4" />Reject</Button>
                            </>
                        )}
                         {(quotation.status === 'approved' || quotation.status === 'rejected') && (
                                <Button type="button" size="sm" variant="outline" onClick={() => handleChangeStatus('draft')} disabled={isChangingStatus}><Redo className="mr-2 h-4 w-4" />Re-draft</Button>
                         )}
                         {quotation.status === 'approved' && (
                                <Button type="button" size="sm" variant="default" className="bg-blue-600 hover:bg-blue-700" onClick={handleCreateSalesOrder} disabled={isCreatingSO}>
                                    <ShoppingBag className="mr-2 h-4 w-4" />
                                    {isCreatingSO ? 'Creating...' : 'Create Sales Order'}
                                </Button>
                            )}
                    </div>

                     <div className="grid md:grid-cols-2 gap-4 pt-6 text-sm">
                        <div>
                            <h3 className="font-semibold mb-2">Billed To:</h3>
                            <div className="text-muted-foreground">
                                {isEditing ? (
                                    <Select value={customerId} onValueChange={setCustomerId}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a customer" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {customers.map((c) => (
                                                <SelectItem key={c.id} value={c.id}>
                                                    {c.displayName || c.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                ) : (
                                    <p className="font-bold text-foreground">{customerName}</p>
                                )}
                                <p>123 Customer Lane</p>
                                <p>City, State, 12345</p>
                            </div>
                        </div>
                        <div className="text-left md:text-right">
                             <h3 className="font-semibold mb-2">From:</h3>
                            <div className="text-muted-foreground">
                                <p className="font-bold text-foreground">{companyProfile?.companyName}</p>
                                <p>{companyProfile?.address}</p>
                                 <p>TRN: {companyProfile?.trnNumber}</p>
                            </div>
                        </div>
                    </div>

                </CardHeader>
                <CardContent className="p-0 mt-6">
                    <div className="rounded-lg border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-2/5 p-3">ITEM</TableHead>
                                    <TableHead className="w-[100px] text-right p-3">QTY</TableHead>
                                    <TableHead className="w-[120px] text-right p-3">RATE</TableHead>
                                    <TableHead className="w-[120px] text-right p-3">MARGIN %</TableHead>
                                    <TableHead className="w-[120px] text-right p-3">MARGIN AMT</TableHead>
                                    <TableHead className="w-[120px] text-right p-3">TOTAL</TableHead>
                                    {isEditing && <TableHead className="w-[50px]"></TableHead>}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {items.map(item => {
                                    const isMarginApplied = (item.marginAmount ?? 0) > 0 || (item.marginPercent ?? 0) > 0;
                                    return (
                                        <TableRow key={item.id}>
                                            <TableCell className="p-2 align-top">
                                                {isEditing ? (
                                                    <Input 
                                                        value={item.title}
                                                        onChange={(e) => handleItemChange(item.id, 'title', e.target.value)}
                                                        className="font-medium"
                                                    />
                                                ) : (
                                                    <p className="font-medium">{item.title}</p>
                                                )}
                                                 <Textarea 
                                                    value={item.description}
                                                    onChange={(e) => handleItemChange(item.id, 'description', e.target.value)}
                                                    className="text-xs text-muted-foreground mt-1"
                                                    rows={1}
                                                    disabled={!isEditing}
                                                />
                                            </TableCell>
                                            <TableCell className="p-2 align-top text-right">
                                                {isEditing ? (
                                                    <Input
                                                        type="number"
                                                        value={item.quantity}
                                                        onChange={(e) => handleItemChange(item.id, 'quantity', e.target.value)}
                                                        className="text-right h-8"
                                                    />
                                                ) : item.quantity }
                                            </TableCell>
                                            <TableCell className="p-2 align-top text-right">
                                                {isEditing ? (
                                                    <Input
                                                        type="number"
                                                        step="0.01"
                                                        value={item.rate}
                                                        onChange={(e) => handleItemChange(item.id, 'rate', e.target.value)}
                                                        className="text-right h-8"
                                                        disabled={isMarginApplied}
                                                    />
                                                ) : <span>{formatCurrency(item.rate)}</span> }
                                            </TableCell>
                                             <TableCell className="p-2 align-top text-right">
                                                {isEditing ? (
                                                    <Input
                                                        type="number"
                                                        step="0.01"
                                                        value={item.marginPercent || ''}
                                                        onChange={(e) => handleItemChange(item.id, 'marginPercent', e.target.value)}
                                                        className="text-right h-8"
                                                    />
                                                ) : (
                                                    <span>{item.marginPercent || 0}%</span>
                                                )}
                                            </TableCell>
                                             <TableCell className="p-2 align-top text-right">
                                                {isEditing ? (
                                                    <Input
                                                        type="number"
                                                        step="0.01"
                                                        value={item.marginAmount || ''}
                                                        onChange={(e) => handleItemChange(item.id, 'marginAmount', e.target.value)}
                                                        className="text-right h-8"
                                                    />
                                                ) : (
                                                    <span>{formatCurrency(item.marginAmount || 0)}</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="p-2 align-top text-right font-medium">
                                                {formatCurrency(item.total)}
                                            </TableCell>
                                            {isEditing && (
                                                <TableCell className="p-2 align-top text-right">
                                                    <Button variant="ghost" size="icon" type="button" onClick={() => handleRemoveItem(item.id)}>
                                                        <Trash2 className="h-4 w-4 text-destructive" />
                                                    </Button>
                                                </TableCell>
                                            )}
                                        </TableRow>
                                    )
                                })}
                            </TableBody>
                        </Table>
                    </div>
                    <div className="flex justify-between mt-4">
                         {isEditing ? (
                            <Button type="button" variant="outline" onClick={handleAddItem}>
                                <Plus className="h-4 w-4 mr-2"/>
                                Add Item
                            </Button>
                        ) : <div></div>}
                        <div className="w-full md:w-1/3 text-right space-y-2">
                             <div className="flex justify-between items-center">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span>{currency?.symbol} {subtotal.toFixed(2)}</span>
                            </div>
                             <div className="flex justify-between items-center">
                                <span className="text-muted-foreground">Tax ({taxPercentage}%)</span>
                                <span>{currency?.symbol} {taxAmount.toFixed(2)}</span>
                            </div>
                             <div className="flex justify-between items-center border-t pt-2">
                                <span className="font-semibold text-lg">Grand Total</span>
                                <span className="font-bold text-xl">{currency?.symbol} {totalCost.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                     <div className="border-t mt-6 pt-4 text-xs text-muted-foreground">
                        <h4 className="font-semibold text-sm mb-2 text-foreground">Terms & Conditions</h4>
                        <p className="whitespace-pre-line">{appSettings?.quotationSettings?.termsAndConditions}</p>
                    </div>
                </CardContent>
            </Card>
        </form>
         <DeleteQuotationDialog
            isOpen={isDeleteDialogOpen}
            setIsOpen={setIsDeleteDialogOpen}
            quotation={quotation}
        />
        </>
    )
}
