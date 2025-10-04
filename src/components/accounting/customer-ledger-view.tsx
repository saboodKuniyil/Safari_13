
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
import { CalendarIcon, Printer } from 'lucide-react';
import { format, startOfMonth } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Customer } from '@/lib/db';
import { getCustomerLedgerData, type LedgerEntry } from '@/app/reports/actions';
import { useModules } from '@/context/modules-context';
import { Skeleton } from '../ui/skeleton';
import ReactDOMServer from 'react-dom/server';
import { AccountLedgerPrintLayout } from './reports/account-ledger-print-layout';
import { useSearchParams } from 'next/navigation';

interface CustomerLedgerViewProps {
  customers: Customer[];
}

export function CustomerLedgerView({ customers }: CustomerLedgerViewProps) {
  const searchParams = useSearchParams();
  const customerIdFromUrl = searchParams.get('customerId');
  
  const [selectedCustomerId, setSelectedCustomerId] = React.useState<string | null>(customerIdFromUrl);
  const [startDate, setStartDate] = React.useState<Date | undefined>(startOfMonth(new Date()));
  const [endDate, setEndDate] = React.useState<Date | undefined>(new Date());
  const [ledgerData, setLedgerData] = React.useState<LedgerEntry[]>([]);
  const [openingBalance, setOpeningBalance] = React.useState(0);
  const [isLoading, setIsLoading] = React.useState(false);
  const { currency, companyProfile } = useModules();

  const formatCurrency = React.useCallback((amount: number) => {
    if (!currency) {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
    }
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
  }, [currency]);

  const handleFetchReport = React.useCallback(async () => {
    if (!selectedCustomerId || !startDate || !endDate) {
        setLedgerData([]);
        setOpeningBalance(0);
        return;
    }
    setIsLoading(true);
    try {
        const { entries, openingBalance } = await getCustomerLedgerData({
            customerId: selectedCustomerId,
            from: format(startDate, 'yyyy-MM-dd'),
            to: format(endDate, 'yyyy-MM-dd'),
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
  }, [selectedCustomerId, startDate, endDate]);

  React.useEffect(() => {
    if (customerIdFromUrl) {
      handleFetchReport();
    }
  }, [customerIdFromUrl, handleFetchReport]);
  
  const selectedCustomer = customers.find(c => c.id === selectedCustomerId);

  const handlePrint = () => {
    if (!selectedCustomer || !ledgerData || !startDate) return;
    const printWindow = window.open('', '_blank', 'height=800,width=800');
    if (printWindow) {
      const printContent = ReactDOMServer.renderToString(
        <AccountLedgerPrintLayout
          accountName={`Customer: ${selectedCustomer.name}`}
          accountId={selectedCustomer.id}
          entries={ledgerData}
          openingBalance={openingBalance}
          fromDate={format(startDate, 'PPP')}
          toDate={endDate ? format(endDate, 'PPP') : ''}
          companyProfile={companyProfile}
          currency={currency}
        />
      );
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.focus();
    }
  };

  return (
    <div className="space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-end p-4 border rounded-lg">
            <div className="flex-1 w-full space-y-2">
                <Label htmlFor="customer-select">Customer</Label>
                <Select value={selectedCustomerId || ''} onValueChange={setSelectedCustomerId}>
                    <SelectTrigger id="customer-select">
                        <SelectValue placeholder="Select a customer" />
                    </SelectTrigger>
                    <SelectContent>
                        {customers.map(cust => (
                            <SelectItem key={cust.id} value={cust.id}>{cust.name} ({cust.id})</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="flex-1 w-full space-y-2">
                <Label htmlFor="start-date">Starting Date</Label>
                <Popover>
                    <PopoverTrigger asChild>
                        <Button id="start-date" variant={"outline"} className={cn("w-full justify-start text-left font-normal", !startDate && "text-muted-foreground")}>
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {startDate ? format(startDate, "PPP") : <span>Pick a date</span>}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                        <Calendar mode="single" selected={startDate} onSelect={setStartDate} initialFocus />
                    </PopoverContent>
                </Popover>
            </div>
             <div className="flex-1 w-full space-y-2">
                <Label htmlFor="end-date">Ending Date</Label>
                <Popover>
                    <PopoverTrigger asChild>
                        <Button id="end-date" variant={"outline"} className={cn("w-full justify-start text-left font-normal", !endDate && "text-muted-foreground")}>
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {endDate ? format(endDate, "PPP") : <span>Pick a date</span>}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                        <Calendar mode="single" selected={endDate} onSelect={setEndDate} initialFocus />
                    </PopoverContent>
                </Popover>
            </div>
            <Button onClick={handleFetchReport} disabled={isLoading || !selectedCustomerId}>
                {isLoading ? 'Generating...' : 'Generate Report'}
            </Button>
            <Button variant="outline" size="icon" onClick={handlePrint} disabled={!selectedCustomer || ledgerData.length === 0}>
                <Printer className="h-4 w-4" />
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
