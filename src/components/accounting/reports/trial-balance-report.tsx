'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Printer } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { getTrialBalanceData, type TrialBalanceData } from '@/app/reports/actions';
import { useModules } from '@/context/modules-context';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow, TableFooter } from '@/components/ui/table';
import ReactDOMServer from 'react-dom/server';
import { TrialBalancePrintLayout } from './trial-balance-print-layout';


export function TrialBalanceReport() {
    const [date, setDate] = React.useState<Date | undefined>(new Date());
    const [data, setData] = React.useState<TrialBalanceData | null>(null);
    const [isLoading, setIsLoading] = React.useState(false);
    const { currency, companyProfile } = useModules();

    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    const handleFetchReport = React.useCallback(async () => {
        if (!date) return;
        setIsLoading(true);
        const reportData = await getTrialBalanceData({ asOf: format(date, 'yyyy-MM-dd') });
        setData(reportData);
        setIsLoading(false);
    }, [date]);
    
    React.useEffect(() => {
        handleFetchReport();
    }, [handleFetchReport]);

    const handlePrint = () => {
        if (!data || !date) return;
        const printWindow = window.open('', '_blank', 'height=800,width=800');
        if (printWindow) {
            const printContent = ReactDOMServer.renderToString(
                <TrialBalancePrintLayout
                    data={data}
                    asOfDate={format(date, 'PPP')}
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
        <Card>
            <CardHeader>
                <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                    <div>
                        <CardTitle>Trial Balance</CardTitle>
                        <CardDescription>A list of all accounts and their balances to verify mathematical equality of debits and credits.</CardDescription>
                    </div>
                     <div className="flex gap-2 items-center">
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button id="date" variant={"outline"} className={cn("w-[240px] justify-start text-left font-normal", !date && "text-muted-foreground")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {date ? `As of ${format(date, "PPP")}` : <span>Pick a date</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="end">
                                <Calendar initialFocus mode="single" selected={date} onSelect={setDate} />
                            </PopoverContent>
                        </Popover>
                         <Button onClick={handleFetchReport} disabled={isLoading}>
                            {isLoading ? 'Generating...' : 'Generate Report'}
                        </Button>
                        <Button variant="outline" size="icon" onClick={handlePrint} disabled={!data}>
                            <Printer className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                 <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Account Code</TableHead>
                                <TableHead>Account Name</TableHead>
                                <TableHead className="text-right">Debit</TableHead>
                                <TableHead className="text-right">Credit</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                        {isLoading ? (
                             [...Array(5)].map((_, i) => (
                                <TableRow key={i}>
                                    <TableCell colSpan={4}><Skeleton className="h-6 w-full" /></TableCell>
                                </TableRow>
                            ))
                        ) : data?.accounts.length ? (
                            data.accounts.map((acc) => (
                            <TableRow key={acc.id}>
                                <TableCell className="font-mono">{acc.id}</TableCell>
                                <TableCell>{acc.name}</TableCell>
                                <TableCell className="text-right font-mono">{formatCurrency(acc.debit)}</TableCell>
                                <TableCell className="text-right font-mono">{formatCurrency(acc.credit)}</TableCell>
                            </TableRow>
                            ))
                        ) : (
                            <TableRow>
                            <TableCell colSpan={4} className="h-24 text-center">
                                No data for the selected date.
                            </TableCell>
                            </TableRow>
                        )}
                        </TableBody>
                         {data && (
                             <TableFooter>
                                <TableRow className="font-bold text-lg">
                                    <TableCell colSpan={2}>Totals</TableCell>
                                    <TableCell className="text-right font-mono">{formatCurrency(data.totalDebits)}</TableCell>
                                    <TableCell className="text-right font-mono">{formatCurrency(data.totalCredits)}</TableCell>
                                </TableRow>
                            </TableFooter>
                        )}
                    </Table>
                </div>
                 {data && Math.abs(data.totalDebits - data.totalCredits) > 0.01 && (
                    <div className="mt-4 p-4 text-center bg-destructive/10 text-destructive font-bold rounded-md">
                        Warning: Debits and credits do not balance. Difference: {formatCurrency(data.totalDebits - data.totalCredits)}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
