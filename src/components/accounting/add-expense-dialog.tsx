
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import type { Task, Project, Account, Vendor } from '@/lib/db';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { getNextExpenseId, createExpense } from '@/app/accounting/expenses/actions';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';

const initialState = { message: '', errors: {} };

interface AddExpenseDialogProps {
    tasks: Task[];
    projects: Project[];
    accounts: Account[];
    vendors: Vendor[];
    initialExpenseType: 'direct' | 'indirect';
}

export function AddExpenseDialog({ tasks, projects, accounts, vendors, initialExpenseType }: AddExpenseDialogProps) {
  const [state, dispatch] = useActionState(createExpense, initialState);
  const [isOpen, setIsOpen] = React.useState(false);
  const [nextId, setNextId] = React.useState('');
  const [date, setDate] = React.useState<Date | undefined>(new Date());
  const [expenseType, setExpenseType] = React.useState<'direct' | 'indirect'>(initialExpenseType);
  const [paymentMethod, setPaymentMethod] = React.useState<'cash' | 'credit'>('cash');
  
  const [selectedProjectId, setSelectedProjectId] = React.useState<string | null>(null);
  const [availableTasks, setAvailableTasks] = React.useState<Task[]>([]);
  const [selectedTaskId, setSelectedTaskId] = React.useState<string | null>(null);

  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);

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


  const resetForm = React.useCallback(() => {
    formRef.current?.reset();
    setDate(new Date());
    setSelectedProjectId(null);
    setAvailableTasks([]);
    setSelectedTaskId(null);
    setExpenseType(initialExpenseType);
    setPaymentMethod('cash');
  }, [initialExpenseType]);

  React.useEffect(() => {
    if (state.message) {
      if (state.errors && Object.keys(state.errors).length > 0) {
        toast({ variant: 'destructive', title: 'Error', description: state.message });
      } else {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
        resetForm();
      }
    }
  }, [state, toast, resetForm]);

  React.useEffect(() => {
    if (isOpen) {
      getNextExpenseId().then(setNextId);
    }
  }, [isOpen]);
  
  React.useEffect(() => {
    if (selectedProjectId) {
      setAvailableTasks(tasks.filter(t => t.projectId === selectedProjectId));
      setSelectedTaskId(null);
    } else {
      setAvailableTasks([]);
      setSelectedTaskId(null);
    }
  }, [selectedProjectId, tasks]);
  
   React.useEffect(() => {
    setExpenseType(initialExpenseType);
  }, [initialExpenseType]);


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          New Expense
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Record New Expense</DialogTitle>
          <DialogDescription>Enter the details for a miscellaneous business expense.</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={dispatch}>
          <input type="hidden" name="id" value={nextId} />
          <input type="hidden" name="date" value={date?.toISOString() ?? ''} />
          <input type="hidden" name="paymentMethod" value={paymentMethod} />
          {expenseType === 'direct' && <input type="hidden" name="taskId" value={selectedTaskId ?? ''} />}
          <ScrollArea className="h-[70vh] pr-4">
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                  <Label>Expense Type</Label>
                  <RadioGroup name="type" value={expenseType} onValueChange={(v) => setExpenseType(v as 'direct' | 'indirect')} className="flex gap-4">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="direct" id="direct" />
                        <Label htmlFor="direct">Direct</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="indirect" id="indirect" />
                        <Label htmlFor="indirect">Indirect</Label>
                      </div>
                  </RadioGroup>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label>Expense ID</Label>
                    <Input value={nextId} readOnly className="bg-muted" />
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
                    {state.errors?.date && <p className="text-red-500 text-xs">{state.errors.date[0]}</p>}
                </div>
              </div>

              {expenseType === 'direct' && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Project</Label>
                    <Select onValueChange={setSelectedProjectId}>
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
                    {state.errors?.taskId && <p className="text-red-500 text-xs">{state.errors.taskId[0]}</p>}
                  </div>
                </div>
              )}

               <div className="space-y-2">
                    <Label htmlFor="amount">Amount</Label>
                    <Input id="amount" name="amount" type="number" step="0.01" />
                    {state.errors?.amount && <p className="text-red-500 text-xs">{state.errors.amount[0]}</p>}
                </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" placeholder={expenseType === 'direct' ? "e.g., Fuel for generator, transportation costs..." : "e.g., Office rent, utility bill..."} />
                 {state.errors?.description && <p className="text-red-500 text-xs">{state.errors.description[0]}</p>}
             </div>
             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="expenseAccountId">Expense Account (Debit)</Label>
                    <Select name="expenseAccountId">
                        <SelectTrigger><SelectValue placeholder="Select an expense account" /></SelectTrigger>
                        <SelectContent>
                            {expenseAccounts.map(acc => <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>)}
                        </SelectContent>
                    </Select>
                    {state.errors?.expenseAccountId && <p className="text-red-500 text-xs">{state.errors.expenseAccountId[0]}</p>}
                </div>
                <div className="space-y-2">
                    <Label>Payment Method</Label>
                     <RadioGroup value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as 'cash' | 'credit')} className="flex gap-4 pt-2">
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="cash" id="cash" />
                            <Label htmlFor="cash">Cash</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="credit" id="credit" />
                            <Label htmlFor="credit">Credit</Label>
                        </div>
                    </RadioGroup>
                </div>
             </div>
              <div className="space-y-2">
                {paymentMethod === 'cash' ? (
                    <>
                        <Label htmlFor="creditAccountId">Paid From (Credit)</Label>
                        <Select name="creditAccountId">
                            <SelectTrigger><SelectValue placeholder="Select a cash/bank account" /></SelectTrigger>
                            <SelectContent>
                                {cashAccounts.map(acc => <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>)}
                            </SelectContent>
                        </Select>
                         {state.errors?.creditAccountId && <p className="text-red-500 text-xs">{state.errors.creditAccountId[0]}</p>}
                    </>
                ) : (
                    <>
                        <Label htmlFor="vendorId">Vendor</Label>
                        <Select name="vendorId">
                            <SelectTrigger><SelectValue placeholder="Select a vendor" /></SelectTrigger>
                            <SelectContent>
                                {vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                         {state.errors?.vendorId && <p className="text-red-500 text-xs">{state.errors.vendorId[0]}</p>}
                    </>
                )}
             </div>
             <div className="space-y-2">
                <Label>Notes (Optional)</Label>
                <Textarea name="notes" placeholder="Add any additional notes for this expense..." />
             </div>
          </div>
          </ScrollArea>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button type="submit">Create Expense</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
