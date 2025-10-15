
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CalendarIcon, PlusCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import type { Task, Project, Account, Vendor, Expense } from '@/lib/db';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { updateExpense } from '@/app/accounting/expenses/actions';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';

const initialState = { message: '', errors: [] };

interface EditExpenseDialogProps {
    expense: Expense;
    tasks: Task[];
    projects: Project[];
    accounts: Account[];
    vendors: Vendor[];
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
}

export function EditExpenseDialog({ expense, tasks, projects, accounts, vendors, isOpen, setIsOpen }: EditExpenseDialogProps) {
  const [state, dispatch] = useActionState(updateExpense, initialState);
  const [date, setDate] = React.useState<Date | undefined>(new Date(expense.date));
  const [expenseType, setExpenseType] = React.useState<'direct' | 'indirect'>(expense.type);
  // @ts-ignore
  const [paymentMethod, setPaymentMethod] = React.useState<'cash' | 'credit'>(expense.paymentMethod || 'cash');
  
  const [selectedProjectId, setSelectedProjectId] = React.useState<string | null>(null);
  const [availableTasks, setAvailableTasks] = React.useState<Task[]>([]);
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(expense.taskId || null);

  const { toast } = useToast();
  
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => {
    if (expense.type === 'direct' && expense.taskId) {
        const task = tasks.find(t => t.id === expense.taskId);
        if (task) {
            setSelectedProjectId(task.projectId);
        }
    }
  }, [expense, tasks]);
  
  React.useEffect(() => {
    if (state.message) {
      if (state.errors && state.errors.length > 0) {
        const errorMessages = state.errors.map(e => e.message).join('\n');
        toast({ variant: 'destructive', title: 'Error', description: errorMessages });
      } else {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
      }
    }
  }, [state, toast, setIsOpen]);

  React.useEffect(() => {
    if (selectedProjectId) {
      setAvailableTasks(tasks.filter(t => t.projectId === selectedProjectId));
    } else {
      setAvailableTasks([]);
    }
  }, [selectedProjectId, tasks]);

  const expenseAccounts = React.useMemo(() => {
    if (expenseType === 'direct') {
        return accounts.filter(a => a.type === 'Cost of Goods Sold');
    }
    return accounts.filter(a => a.type === 'Expense');
  }, [accounts, expenseType]);

  const cashAccounts = React.useMemo(() =>
    accounts.filter(a => a.type === 'Cash' || a.type === 'Bank'),
    [accounts]
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit Expense #{expense.id}</DialogTitle>
          <DialogDescription>Update the details for this expense.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
          <input type="hidden" name="id" value={expense.id} />
          <input type="hidden" name="date" value={date?.toISOString() ?? ''} />
          <input type="hidden" name="paymentMethod" value={paymentMethod} />
          {expenseType === 'direct' && <input type="hidden" name="taskId" value={selectedTaskId ?? ''} />}
          <ScrollArea className="h-[70vh] pr-4">
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                  <Label>Expense Type</Label>
                  <RadioGroup name="type" value={expenseType} onValueChange={(v) => setExpenseType(v as 'direct' | 'indirect')} className="flex gap-4">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="direct" id="direct-edit" />
                        <Label htmlFor="direct-edit">Direct</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="indirect" id="indirect-edit" />
                        <Label htmlFor="indirect-edit">Indirect</Label>
                      </div>
                  </RadioGroup>
              </div>
                <div className="space-y-2">
                    <Label>Expense Date</Label>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                            variant={'outline'}
                            className={cn('w-full justify-start text-left font-normal', !date && 'text-muted-foreground')}
                            >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {date ? format(date, 'PPP') : <span>Pick a date</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={date} onSelect={setDate} initialFocus /></PopoverContent>
                    </Popover>
                    {state.errors?.find(e => e.path.includes('date')) && <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('date'))?.message}</p>}
                </div>

              {expenseType === 'direct' && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Project</Label>
                    <Select value={selectedProjectId || ''} onValueChange={setSelectedProjectId}>
                        <SelectTrigger><SelectValue placeholder="Select a project" /></SelectTrigger>
                        <SelectContent>
                            {projects.map(project => <SelectItem key={project.id} value={project.id}>{project.title} ({project.id})</SelectItem>)}
                        </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Job / Task</Label>
                    <Select onValueChange={setSelectedTaskId} value={selectedTaskId || ''} disabled={!selectedProjectId}>
                        <SelectTrigger><SelectValue placeholder={selectedProjectId ? "Select a task" : "Select a project first"} /></SelectTrigger>
                        <SelectContent>
                            {availableTasks.map(task => <SelectItem key={task.id} value={task.id}>{task.title} ({task.id})</SelectItem>)}
                        </SelectContent>
                    </Select>
                    {state.errors?.find(e => e.path.includes('taskId')) && <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('taskId'))?.message}</p>}
                  </div>
                </div>
              )}

               <div className="space-y-2">
                    <Label htmlFor="amount">Amount</Label>
                    <Input id="amount" name="amount" type="number" step="0.01" defaultValue={expense.amount} />
                    {state.errors?.find(e => e.path.includes('amount')) && <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('amount'))?.message}</p>}
                </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" defaultValue={expense.description} placeholder={expenseType === 'direct' ? "e.g., Fuel for generator, transportation costs..." : "e.g., Office rent, utility bill..."} />
                 {state.errors?.find(e => e.path.includes('description')) && <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('description'))?.message}</p>}
             </div>
             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="expenseAccountId">Expense Account (Debit)</Label>
                    {/* @ts-ignore */}
                    <Select name="expenseAccountId" defaultValue={expense.expenseAccountId}>
                        <SelectTrigger><SelectValue placeholder="Select an expense account" /></SelectTrigger>
                        <SelectContent>
                            {expenseAccounts.map(acc => <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>)}
                        </SelectContent>
                    </Select>
                    {state.errors?.find(e => e.path.includes('expenseAccountId')) && <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('expenseAccountId'))?.message}</p>}
                </div>
                <div className="space-y-2">
                    <Label>Payment Method</Label>
                     <RadioGroup value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as 'cash' | 'credit')} className="flex gap-4 pt-2">
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="cash" id="cash-edit" />
                            <Label htmlFor="cash-edit">Cash</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="credit" id="credit-edit" />
                            <Label htmlFor="credit-edit">Credit</Label>
                        </div>
                    </RadioGroup>
                </div>
             </div>
              <div className="space-y-2">
                {paymentMethod === 'cash' ? (
                    <>
                        <Label htmlFor="creditAccountId">Paid From (Credit)</Label>
                        {/* @ts-ignore */}
                        <Select name="creditAccountId" defaultValue={expense.creditAccountId}>
                            <SelectTrigger><SelectValue placeholder="Select a cash/bank account" /></SelectTrigger>
                            <SelectContent>
                                {cashAccounts.map(acc => <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>)}
                            </SelectContent>
                        </Select>
                         {state.errors?.find(e => e.path.includes('creditAccountId')) && <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('creditAccountId'))?.message}</p>}
                    </>
                ) : (
                    <>
                        <Label htmlFor="vendorId">Vendor</Label>
                        {/* @ts-ignore */}
                        <Select name="vendorId" defaultValue={expense.vendorId}>
                            <SelectTrigger><SelectValue placeholder="Select a vendor" /></SelectTrigger>
                            <SelectContent>
                                {vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                         {state.errors?.find(e => e.path.includes('vendorId')) && <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('vendorId'))?.message}</p>}
                    </>
                )}
             </div>
             <div className="space-y-2">
                <Label>Notes (Optional)</Label>
                <Textarea name="notes" defaultValue={expense.notes} placeholder="Add any additional notes for this expense..." />
             </div>
          </div>
          </ScrollArea>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline" type="button">Cancel</Button></DialogClose>
            <Button type="submit">Save Changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
