

'use client';

import * as React from 'react';
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { SalesOrder, Product, Customer, Estimation, Project } from "@/lib/db"
import { Button } from "../ui/button"
import { Pencil, Trash2, FileText, CalendarIcon, Briefcase, CheckCircle2, Redo, Send, ShoppingBag, XCircle } from "lucide-react"
import { useModules } from '@/context/modules-context';
import { format, parseISO } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { createInvoiceFromSalesOrder } from '@/app/sales/invoices/actions';
import { updateSalesOrderStatus } from '@/app/sales/sales-orders/actions';
import { useRouter } from 'next/navigation';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { CreateTasksFromEstimationDialog } from './create-tasks-from-estimation-dialog';
import { DeleteSalesOrderDialog } from './delete-sales-order-dialog';
import { EditSalesOrderDialog } from './edit-sales-order-dialog';
import { CreateTaskFromOrderItemDialog } from './create-task-from-order-item-dialog';

const statusColors: Record<SalesOrder['status'], string> = {
  open: 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
  'in-progress': 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300',
  fulfilled: 'bg-green-500/20 text-green-700 dark:text-green-300',
  canceled: 'bg-red-500/20 text-red-700 dark:text-red-300',
  'in-production': 'bg-purple-500/20 text-purple-700 dark:text-purple-300',
};

const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'Not set';
    try {
        const date = parseISO(dateString);
        return format(date, 'MMM dd, yyyy');
    } catch (error) {
        return 'Invalid Date';
    }
};

interface SalesOrderDetailViewProps {
    salesOrder: SalesOrder;
    customer?: Customer;
    products: Product[];
    estimation?: Estimation;
    projects: Project[];
}

export function SalesOrderDetailView({ salesOrder, customer, products, estimation, projects }: SalesOrderDetailViewProps) {
    const { currency } = useModules();
    const { toast } = useToast();
    const router = useRouter();
    const [isCreatingInvoice, setIsCreatingInvoice] = React.useState(false);
    const [isCreateTasksDialogOpen, setIsCreateTasksDialogOpen] = React.useState(false);
    const [isCreateTaskFromItemOpen, setIsCreateTaskFromItemOpen] = React.useState(false);
    const [selectedOrderItemId, setSelectedOrderItemId] = React.useState<string | null>(null);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

    const [completionDate, setCompletionDate] = React.useState<Date | undefined>(
        salesOrder.completionDate ? parseISO(salesOrder.completionDate) : undefined
    );
    const [status, setStatus] = React.useState(salesOrder.status);
    const [isChangingStatus, startTransition] = React.useTransition();


    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);
    
    const handleCreateInvoice = async () => {
        setIsCreatingInvoice(true);
        const result = await createInvoiceFromSalesOrder(salesOrder.id, salesOrder.items);
        if (result.invoiceId) {
            toast({
                title: 'Success',
                description: result.message,
            });
            router.push(`/sales/invoices/${result.invoiceId}`);
        } else {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: result.message || 'Failed to create invoice.',
            });
        }
        setIsCreatingInvoice(false);
    };

    const handleDateChange = async (date: Date | undefined) => {
        setCompletionDate(date);
        startTransition(async () => {
            const result = await updateSalesOrderStatus(
                salesOrder.id,
                salesOrder.status,
                date ? format(date, 'yyyy-MM-dd') : null
            );
            if (result.message.includes('success')) {
                toast({ variant: 'success', title: 'Success', description: 'Completion date updated.' });
                router.refresh();
            } else {
                toast({ variant: 'destructive', title: 'Error', description: result.message });
            }
        });
    };
    
    const handleStatusChange = async (newStatus: SalesOrder['status']) => {
        startTransition(async () => {
            const result = await updateSalesOrderStatus(salesOrder.id, newStatus);
            if (result.message.includes('success')) {
                toast({ variant: 'success', title: 'Success', description: `Status updated to ${newStatus}.` });
                setStatus(newStatus);
            } else {
                toast({ variant: 'destructive', title: 'Error', description: result.message });
            }
        });
    }

    const handleCreateTaskForItem = (itemId: string) => {
        setSelectedOrderItemId(itemId);
        setIsCreateTaskFromItemOpen(true);
    };

    const isAnyTaskCreated = salesOrder.items.some(item => item.isTaskCreated);

    return (
         <>
            <Card>
                <CardHeader className="p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-3xl font-bold font-headline">{salesOrder.title}</CardTitle>
                            <CardDescription>Sales Order #{salesOrder.id}</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                             <Button variant="outline" size="icon" onClick={() => setIsEditDialogOpen(true)}>
                                <Pencil className="h-4 w-4" />
                                <span className="sr-only">Edit Sales Order</span>
                            </Button>
                            <Button variant="destructive" size="icon" onClick={() => setIsDeleteDialogOpen(true)} disabled={isAnyTaskCreated}>
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Delete Sales Order</span>
                            </Button>
                             <Badge variant="outline" className={`capitalize text-lg border-0 ${statusColors[status]}`}>
                                {status.replace('-', ' ')}
                            </Badge>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6 p-4 pt-0">
                     <div className="border-t pt-4 flex items-center gap-2">
                        {status === 'open' && (
                            <>
                                <Button onClick={() => handleStatusChange('in-production')} disabled={isChangingStatus || isAnyTaskCreated}>
                                    <Send className="mr-2 h-4 w-4"/>Go to Production
                                </Button>
                                {estimation && (
                                    <Button variant="secondary" onClick={() => setIsCreateTasksDialogOpen(true)}>
                                        <Briefcase className="mr-2 h-4 w-4" />
                                        Create Project Tasks
                                    </Button>
                                )}
                            </>
                         )}
                         {(status === 'in-progress' || status === 'in-production') && (
                            <>
                                <Button onClick={() => handleStatusChange('fulfilled')} disabled={isChangingStatus}><CheckCircle2 className="mr-2 h-4 w-4"/>Mark as Fulfilled</Button>
                                <Button variant="destructive" onClick={() => handleStatusChange('canceled')} disabled={isChangingStatus}><XCircle className="mr-2 h-4 w-4" />Cancel Order</Button>
                            </>
                         )}
                         {(status === 'canceled' || status === 'fulfilled') && (
                            <Button variant="outline" onClick={() => handleStatusChange('open')} disabled={isChangingStatus}><Redo className="mr-2 h-4 w-4"/>Re-open Order</Button>
                         )}
                         {status === 'fulfilled' && (
                             <Button onClick={handleCreateInvoice} disabled={isCreatingInvoice}>
                                <FileText className="mr-2 h-4 w-4" />
                                {isCreatingInvoice ? 'Creating...' : 'Create Invoice'}
                            </Button>
                         )}
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm border-t pt-4">
                        <div>
                            <p className="font-semibold">Customer</p>
                            <p>{salesOrder.customer}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Order Date</p>
                            <p>{formatDate(salesOrder.orderDate)}</p>
                        </div>
                        <div>
                            <p className="font-semibold">Quotation ID</p>
                            <Link href={`/sales/quotations/${salesOrder.quotationId}`} className="text-primary hover:underline">{salesOrder.quotationId}</Link>
                        </div>
                         <div>
                            <p className="font-semibold">Completion Date</p>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                    variant={'outline'}
                                    className={cn('w-full justify-start text-left font-normal', !completionDate && 'text-muted-foreground')}
                                    >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {completionDate ? format(completionDate, 'PPP') : <span>Set Date</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={completionDate} onSelect={handleDateChange} initialFocus /></PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Product</TableHead>
                                <TableHead className="text-right">Quantity</TableHead>
                                <TableHead className="text-right">Rate</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                                <TableHead className="w-[100px]"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {salesOrder.items.map((item, index) => {
                                const product = products.find(p => p.id === item.id);
                                const isFinishedGood = product?.type === 'Finished Good';

                                return (
                                    <TableRow key={index}>
                                        <TableCell className="font-medium">
                                            <div>{item.title}</div>
                                            {item.description && <p className="text-xs text-muted-foreground mt-1">{item.description}</p>}
                                        </TableCell>
                                        <TableCell className="text-right">{item.quantity}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(item.rate)}</TableCell>
                                        <TableCell className="text-right font-semibold">{formatCurrency(item.quantity * item.rate)}</TableCell>
                                        <TableCell className="text-right">
                                             {isFinishedGood && (
                                                item.isTaskCreated ? (
                                                    <Badge variant="secondary" className="border-green-600">
                                                        <CheckCircle2 className="mr-1 h-3 w-3 text-green-600"/>
                                                        Task Created
                                                    </Badge>
                                                ) : (
                                                    <Button variant="outline" size="sm" onClick={() => handleCreateTaskForItem(item.id)}>
                                                        <Briefcase className="h-4 w-4" />
                                                    </Button>
                                                )
                                            )}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>

                     <div className="flex justify-end">
                        <div className="w-64 space-y-2">
                            <div className="flex justify-between font-bold text-lg border-t pt-2">
                                <span>Total Amount:</span>
                                <span>{formatCurrency(salesOrder.totalCost)}</span>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>
            <EditSalesOrderDialog 
                isOpen={isEditDialogOpen}
                setIsOpen={setIsEditDialogOpen}
                salesOrder={salesOrder}
                products={products}
            />
            {estimation && (
                <CreateTasksFromEstimationDialog
                    isOpen={isCreateTasksDialogOpen}
                    setIsOpen={setIsCreateTasksDialogOpen}
                    estimation={estimation}
                    projects={projects}
                    onProjectCreated={router.refresh}
                />
            )}
            {selectedOrderItemId && (
                <CreateTaskFromOrderItemDialog
                    isOpen={isCreateTaskFromItemOpen}
                    setIsOpen={setIsCreateTaskFromItemOpen}
                    projects={projects}
                    salesOrderItemId={selectedOrderItemId}
                    salesOrderId={salesOrder.id}
                    onProjectCreated={router.refresh}
                />
            )}
            <DeleteSalesOrderDialog
                isOpen={isDeleteDialogOpen}
                setIsOpen={setIsDeleteDialogOpen}
                salesOrder={salesOrder}
            />
        </>
    )
}
