
'use client'

import * as React from 'react';
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { Product, Estimation, EstimationItem, Customer, EstimationTask, Project } from "@/lib/db";
import { Button } from "../ui/button"
import { Pencil, Trash2, FileSignature, Briefcase, CheckCircle2, Redo, Send, XCircle } from "lucide-react"
import { useModules } from '@/context/modules-context';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { DeleteEstimationDialog } from './delete-estimation-dialog';
import Link from 'next/link';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';
import { updateEstimationStatus } from '@/app/sales/estimations/actions';
import { createQuotationFromEstimation } from '@/app/sales/quotations/actions';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { CreateTasksFromEstimationDialog } from './create-tasks-from-estimation-dialog';
import { getProjects as fetchProjects } from '@/lib/db';

interface EstimationDetailViewProps {
    estimation: Estimation;
    products: Product[];
    customers: Customer[];
    projects: Project[];
}

const statusColors: Record<Estimation['status'], string> = {
    draft: 'bg-gray-500/20 text-gray-700 dark:text-gray-300',
    sent: 'bg-blue-500/20 text-blue-700 dark:text-blue-300',
    approved: 'bg-green-500/20 text-green-700 dark:text-green-300',
    rejected: 'bg-red-500/20 text-red-700 dark:text-red-300',
    converted: 'bg-purple-500/20 text-purple-700 dark:text-purple-300',
};


export function EstimationDetailView({ estimation, products, customers, projects: initialProjects }: EstimationDetailViewProps) {
    const { currency } = useModules();
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const [isCreateTasksDialogOpen, setIsCreateTasksDialogOpen] = React.useState(false);
    const [isCreatingQuote, setIsCreatingQuote] = React.useState(false);
    const [isChangingStatus, setIsChangingStatus] = React.useState(false);
    const [projects, setProjects] = React.useState(initialProjects);
    const [currentStatus, setCurrentStatus] = React.useState(estimation.status);
    const { toast } = useToast();
    const router = useRouter();

    const refreshProjects = async () => {
        const updatedProjects = await fetchProjects();
        setProjects(updatedProjects);
    };
    
    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);
    
    const handleCreateQuotation = async () => {
        setIsCreatingQuote(true);
        const result = await createQuotationFromEstimation(estimation.id);
        if (result.quotationId) {
            toast({
                title: 'Success',
                description: result.message,
            });
            router.push(`/sales/quotations/${result.quotationId}`);
        } else {
             toast({
                variant: 'destructive',
                title: 'Error',
                description: result.message || 'Failed to create quotation.',
            });
        }
        setIsCreatingQuote(false);
    };
    
    const handleChangeStatus = async (newStatus: Estimation['status']) => {
        setIsChangingStatus(true);
        const result = await updateEstimationStatus(estimation.id, newStatus);
        if (result.success) {
            toast({ variant: 'success', title: 'Success', description: result.message });
            setCurrentStatus(newStatus);
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.message });
        }
        setIsChangingStatus(false);
    };


    return (
        <div className="space-y-6">
             <Card>
                <CardHeader className="p-4">
                    <div className="flex items-start justify-between">
                        <div>
                            <CardTitle className="text-3xl font-bold font-headline">{estimation.estimationName}</CardTitle>
                            <CardDescription>{estimation.id}</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button type="button" onClick={() => setIsCreateTasksDialogOpen(true)}>
                                <Briefcase className="mr-2 h-4 w-4" />
                                Create Tasks for Project
                             </Button>
                             <Button type="button" onClick={handleCreateQuotation} disabled={isCreatingQuote}>
                                <FileSignature className="mr-2 h-4 w-4" />
                                {isCreatingQuote ? 'Creating...' : 'Create Quotation'}
                             </Button>
                             <Button variant="outline" size="icon" asChild>
                                <Link href={`/sales/estimations/edit/${estimation.id}`}>
                                    <Pencil className="h-4 w-4" />
                                    <span className="sr-only">Edit Estimation</span>
                                </Link>
                            </Button>
                            <Button variant="destructive" size="icon" onClick={() => setIsDeleteDialogOpen(true)}>
                                <Trash2 className="h-4 w-4" />
                                <span className="sr-only">Delete Estimation</span>
                            </Button>
                            <Badge variant="outline" className={`capitalize text-lg border-0 ${statusColors[currentStatus]}`}>
                                {currentStatus}
                            </Badge>
                        </div>
                    </div>
                     <div className="border-t my-4" />
                     <div className="flex items-center gap-2 flex-wrap">
                        {currentStatus === 'draft' && (
                            <Button type="button" size="sm" onClick={() => handleChangeStatus('sent')} disabled={isChangingStatus}><Send className="mr-2 h-4 w-4" />Mark as Sent</Button>
                        )}
                        {currentStatus === 'sent' && (
                            <>
                                <Button type="button" size="sm" onClick={() => handleChangeStatus('approved')} disabled={isChangingStatus}><CheckCircle2 className="mr-2 h-4 w-4" />Approve</Button>
                                <Button type="button" size="sm" variant="destructive" onClick={() => handleChangeStatus('rejected')} disabled={isChangingStatus}><XCircle className="mr-2 h-4 w-4" />Reject</Button>
                            </>
                        )}
                         {(currentStatus === 'approved' || currentStatus === 'rejected') && (
                                <Button type="button" size="sm" variant="outline" onClick={() => handleChangeStatus('draft')} disabled={isChangingStatus}><Redo className="mr-2 h-4 w-4" />Re-draft</Button>
                         )}
                    </div>
                </CardHeader>
                 <CardContent className="space-y-4 p-4 pt-0">
                    <Accordion type="multiple" defaultValue={[]} className="w-full">
                        {estimation.tasks.map(task => (
                            <AccordionItem value={task.id} key={task.id}>
                                <AccordionTrigger className="text-lg font-semibold">
                                    <div className="flex justify-between w-full pr-4">
                                        <span>{task.title} (Qty: {task.quantity})</span>
                                        <span className="font-semibold text-lg">{formatCurrency((task.items.reduce((acc, item) => acc + item.cost * item.quantity, 0) * task.quantity) + (task.marginAmount || 0))}</span>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent>
                                    {task.description && <p className="text-sm text-muted-foreground mb-4">{task.description}</p>}
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Item Details</TableHead>
                                                <TableHead className="text-right">Quantity</TableHead>
                                                <TableHead className="text-right">Rate</TableHead>
                                                <TableHead className="text-right">Amount</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {task.items.map(item => (
                                                <TableRow key={item.id}>
                                                    <TableCell className="font-medium">
                                                        <div>{item.name}</div>
                                                        <div className="text-xs text-muted-foreground">{item.description}</div>
                                                    </TableCell>
                                                    <TableCell className="text-right">{item.quantity}</TableCell>
                                                    <TableCell className="text-right">{formatCurrency(item.cost)}</TableCell>
                                                    <TableCell className="text-right">{formatCurrency(item.cost * item.quantity)}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>

                     <div className="flex justify-end">
                        <div className="w-80 space-y-2 text-sm">
                            <div className="flex justify-between"><span>Sub Total</span><span>{formatCurrency(estimation.subTotal)}</span></div>
                            {estimation.roundOff !== 0 && <div className="flex justify-between"><span>Round Off</span><span>{formatCurrency(estimation.roundOff || 0)}</span></div>}
                            <div className="flex justify-between font-bold text-base border-t pt-2"><span>Total</span><span>{formatCurrency(estimation.totalCost)}</span></div>
                        </div>
                    </div>
                 </CardContent>
            </Card>
            <DeleteEstimationDialog
                isOpen={isDeleteDialogOpen}
                setIsOpen={setIsDeleteDialogOpen}
                estimation={estimation}
            />
            <CreateTasksFromEstimationDialog
                isOpen={isCreateTasksDialogOpen}
                setIsOpen={setIsCreateTasksDialogOpen}
                estimation={estimation}
                projects={projects}
                onProjectCreated={refreshProjects}
            />
        </div>
    )
}
