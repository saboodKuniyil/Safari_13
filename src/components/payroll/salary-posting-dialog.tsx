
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
import { useToast } from '@/hooks/use-toast';
import { postSalaryJournalEntry, type SalaryData } from '@/app/payroll/monthly-salary/actions';
import { useModules } from '@/context/modules-context';
import { Send } from 'lucide-react';

const initialState = { message: '', errors: {} };

interface SalaryPostingDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  salaryData: SalaryData;
  onPostSuccess: (employeeId: string) => void;
  selectedMonth: number;
  selectedYear: number;
}

export function SalaryPostingDialog({ isOpen, setIsOpen, salaryData, onPostSuccess, selectedMonth, selectedYear }: SalaryPostingDialogProps) {
  const [state, dispatch] = useActionState(postSalaryJournalEntry, initialState);
  const { toast } = useToast();
  const [editedSalary, setEditedSalary] = React.useState(salaryData);

  const { currency } = useModules();

   const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  React.useEffect(() => {
    if (state.message) {
      if (state.errors || state.message.includes('Cannot post')) {
        toast({ variant: 'destructive', title: 'Error', description: state.message });
      } else {
        toast({ title: 'Success', description: state.message });
        onPostSuccess(salaryData.employeeId);
        setIsOpen(false);
      }
    }
  }, [state, toast, setIsOpen, onPostSuccess, salaryData.employeeId]);

  React.useEffect(() => {
    setEditedSalary(salaryData);
  }, [salaryData]);
  
  React.useEffect(() => {
    const gross = (editedSalary.earnedBaseSalary || 0) + (editedSalary.overtimePay || 0) + (editedSalary.allowances || 0);
    const net = gross - (editedSalary.deductions || 0);
    setEditedSalary(prev => ({ ...prev, grossSalary: parseFloat(gross.toFixed(2)), netSalary: parseFloat(net.toFixed(2)) }));
  }, [editedSalary.earnedBaseSalary, editedSalary.overtimePay, editedSalary.allowances, editedSalary.deductions]);

  const handleFieldChange = (field: keyof SalaryData, value: string) => {
    setEditedSalary(prev => ({
        ...prev,
        [field]: parseFloat(value) || 0
    }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Post Salary for {salaryData.employeeName}</DialogTitle>
          <DialogDescription>Review, edit, and post the salary to accounting.</DialogDescription>
        </DialogHeader>
        <form action={dispatch}>
            <input type="hidden" name="salaryData" value={JSON.stringify(editedSalary)} />
            <input type="hidden" name="month" value={selectedMonth} />
            <input type="hidden" name="year" value={selectedYear} />
            <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1"><Label>Earned Base Salary</Label><Input type="number" step="0.01" value={editedSalary.earnedBaseSalary} onChange={(e) => handleFieldChange('earnedBaseSalary', e.target.value)} /></div>
                    <div className="space-y-1"><Label>Overtime Pay</Label><Input type="number" step="0.01" value={editedSalary.overtimePay} onChange={(e) => handleFieldChange('overtimePay', e.target.value)} /></div>
                    <div className="space-y-1"><Label>Allowances</Label><Input type="number" step="0.01" value={editedSalary.allowances} onChange={(e) => handleFieldChange('allowances', e.target.value)} /></div>
                    <div className="space-y-1"><Label>Deductions</Label><Input type="number" step="0.01" value={editedSalary.deductions} onChange={(e) => handleFieldChange('deductions', e.target.value)} /></div>
                </div>
                 <div className="space-y-2 border-t pt-4">
                    <div className="flex justify-between"><span className="text-muted-foreground">Gross Salary</span><span>{formatCurrency(editedSalary.grossSalary)}</span></div>
                    <div className="flex justify-between font-bold text-lg"><span >Net Salary</span><span>{formatCurrency(editedSalary.netSalary)}</span></div>
                </div>
            </div>

            <DialogFooter>
                <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                <Button type="submit">
                    <Send className="mr-2 h-4 w-4" />
                    Post to Accounts
                </Button>
            </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
