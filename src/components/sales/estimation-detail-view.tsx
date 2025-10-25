

'use client'

import * as React from 'react';
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { Product, Estimation, EstimationItem, Customer, EstimationTask, Project } from "@/lib/db";
import { Button } from "../ui/button"
import { Pencil, Trash2, FileSignature, Briefcase } from "lucide-react"
import { useModules } from '@/context/modules-context';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { DeleteEstimationDialog } from './delete-estimation-dialog';
import Link from 'next/link';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';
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

export function EstimationDetailView({ estimation, products, customers, projects: initialProjects }: EstimationDetailViewProps) {
    const { currency } = useModules();
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
    const [isCreateTasksDialogOpen, setIsCreateTasksDialogOpen] = React.useState(false);
    const [isCreatingQuote, setIsCreatingQuote] = React.useState(false);
    const [projects, setProjects] = React.useState(initialProjects);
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
                        </div>
                    </div>
                </CardHeader>
                 <CardContent className="space-y-4 p-4 pt-0">
                    <Accordion type="multiple" defaultValue={[]}>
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
