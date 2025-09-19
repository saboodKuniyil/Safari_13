
'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon } from 'lucide-react';
import { DateRange } from 'react-day-picker';
import { addDays, format, startOfMonth } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Account } from '@/lib/db';
import { getAccountLedgerData, type LedgerEntry } from '@/app/reports/actions';
import { useModules } from '@/context/modules-context';
import { Skeleton } from '../ui/skeleton';

interface AccountLedgerViewProps {
  accounts: Account[];
}

export function AccountLedgerView({ accounts }: AccountLedgerViewProps) {
  const [selectedAccountId, setSelectedAccountId] = React.useState<string | null>(null);
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>({
    from: startOfMonth(new Date()),
    to: new Date(),
  });
  const [ledgerData, setLedgerData] = React.useState<LedgerEntry[]>([]);
  const [openingBalance, setOpeningBalance] = React.useState(0);
  const [isLoading, setIsLoading] = React.useState(false);
  const { currency } = useModules();

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const handleFetchReport = React.useCallback(async () => {
    if (!selectedAccountId || !dateRange?.from || !dateRange?.to) {
        setLedgerData([]);
        setOpeningBalance(0);
        return;
    }
    setIsLoading(true);
    try {
        const { entries, openingBalance } = await getAccountLedgerData({
            accountId: selectedAccountId,
            from: format(dateRange.from, 'yyyy-MM-dd'),
            to: format(dateRange.to, 'yyyy-MM-dd'),
        });
        setLedgerData(entries);
        setOpeningBalance(openingBalance);
    } catch (error) {
        console.error("Failed to fetch ledger data", error);
        setLedgerData([]);
        setOpeningBalance(0);
    } finally {
        setIsLoading(false);
    }
  }, [selectedAccountId, dateRange]);
  
  const selectedAccount = accounts.find(a => a.id === selectedAccountId);
  const hasDebitCreditNature = selectedAccount && ['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold'].includes(selectedAccount.type);

  return (
    <div className="space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-end p-4 border rounded-lg">
            <div className="flex-1 w-full space-y-2">
                <Label htmlFor="account-select">Account</Label>
                <Select onValueChange={setSelectedAccountId}>
                    <SelectTrigger id="account-select">
                        <SelectValue placeholder="Select an account" />
                    </SelectTrigger>
                    <SelectContent>
                        {accounts.map(acc => (
                            <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="flex-1 w-full space-y-2">
                <Label htmlFor="date-range">Date range</Label>
                <Popover>
                    <PopoverTrigger asChild>
                        <Button id="date-range" variant={"outline"} className={cn("w-full justify-start text-left font-normal", !dateRange && "text-muted-foreground")}>
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dateRange?.from ? (dateRange.to ? (<>{format(dateRange.from, "LLL dd, y")} - {format(dateRange.to, "LLL dd, y")}</>) : (format(dateRange.from, "LLL dd, y"))) : (<span>Pick a date</span>)}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                        <Calendar initialFocus mode="range" defaultMonth={dateRange?.from} selected={dateRange} onSelect={setDateRange} numberOfMonths={2} />
                    </PopoverContent>
                </Popover>
            </div>
            <Button onClick={handleFetchReport} disabled={isLoading || !selectedAccountId}>
                {isLoading ? 'Generating...' : 'Generate Report'}
            </Button>
        </div>
        
         <div className="rounded-md border">
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead className="w-[120px]">Date</TableHead>
                    <TableHead>Narration</TableHead>
                    <TableHead className="text-right w-[120px]">Debit</TableHead>
                    <TableHead className="text-right w-[120px]">Credit</TableHead>
                    <TableHead className="text-right w-[150px]">Balance</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                <TableRow className="font-semibold bg-muted/50">
                    <TableCell colSpan={4}>Opening Balance</TableCell>
                    <TableCell className="text-right">{formatCurrency(openingBalance)}</TableCell>
                </TableRow>
                {isLoading ? (
                    <TableRow><TableCell colSpan={5} className="h-24 text-center"><Skeleton className="h-6 w-full" /></TableCell></TableRow>
                ) : ledgerData.length > 0 ? (
                    ledgerData.map((entry, index) => (
                    <TableRow key={index}>
                        <TableCell>{entry.date}</TableCell>
                        <TableCell>{entry.narration}</TableCell>
                        <TableCell className="text-right font-mono">{entry.debit ? formatCurrency(entry.debit) : '-'}</TableCell>
                        <TableCell className="text-right font-mono">{entry.credit ? formatCurrency(entry.credit) : '-'}</TableCell>
                        <TableCell className="text-right font-mono">{formatCurrency(entry.balance)}</TableCell>
                    </TableRow>
                    ))
                ) : (
                    <TableRow><TableCell colSpan={5} className="h-24 text-center">No transactions for this period.</TableCell></TableRow>
                )}
                </TableBody>
                 {ledgerData.length > 0 && (
                    <TableFooter>
                        <TableRow className="font-bold text-lg">
                            <TableCell colSpan={4}>Closing Balance</TableCell>
                            <TableCell className="text-right font-mono">{formatCurrency(ledgerData[ledgerData.length - 1].balance)}</TableCell>
                        </TableRow>
                    </TableFooter>
                )}
            </Table>
        </div>
    </div>
  );
}
