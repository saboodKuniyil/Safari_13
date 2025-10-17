

'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Printer } from 'lucide-react';
import { DateRange } from 'react-day-picker';
import { addDays, format, startOfYear } from 'date-fns';
import { cn } from '@/lib/utils';
import { getProfitAndLossData, type ProfitAndLossData } from '@/app/reports/actions';
import { useModules } from '@/context/modules-context';
import { Skeleton } from '@/components/ui/skeleton';
import ReactDOMServer from 'react-dom/server';
import { ProfitAndLossPrintLayout } from './profit-and-loss-print-layout';
import Link from 'next/link';

export function ProfitAndLossReport() {
    const [date, setDate] = React.useState<DateRange | undefined>({
        from: startOfYear(new Date()),
        to: new Date(),
    });
    const [data, setData] = React.useState<ProfitAndLossData | null>(null);
    const [isLoading, setIsLoading] = React.useState(false);
    const { currency, companyProfile } = useModules();
    
    const formatCurrency = React.useCallback((amount: number) => {
        if (!currency) {
            return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.code }).format(amount);
    }, [currency]);

    const handleFetchReport = React.useCallback(async () => {
        if (!date?.from || !date?.to) return;
        setIsLoading(true);
        const reportData = await getProfitAndLossData({ from: format(date.from, 'yyyy-MM-dd'), to: format(date.to, 'yyyy-MM-dd') });
        setData(reportData);
        setIsLoading(false);
    }, [date]);

    // Fetch report on initial load
    React.useEffect(() => {
        handleFetchReport();
    }, [handleFetchReport]);

    const handlePrint = () => {
        if (!data || !date?.from || !date?.to) return;
        const printWindow = window.open('', '_blank', 'height=800,width=800');
        if (printWindow) {
            const printContent = ReactDOMServer.renderToString(
                <ProfitAndLossPrintLayout
                    data={data}
                    fromDate={format(date.from, 'PPP')}
                    toDate={format(date.to, 'PPP')}
                    companyProfile={companyProfile}
                    currency={currency}
                />
            );
            printWindow.document.write(printContent);
            printWindow.document.close();
            printWindow.focus();
        }
    };
    
    const totalCogs = data ? data.openingStock + data.totalCostOfGoodsSold - data.closingStock : 0;

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                    <div>
                        <CardTitle>Profit and Loss Statement</CardTitle>
                        <CardDescription>An overview of revenues and expenses for the selected period.</CardDescription>
                    </div>
                     <div className="flex gap-2 items-center">
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button id="date" variant={"outline"} className={cn("w-[300px] justify-start text-left font-normal", !date && "text-muted-foreground")}>
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {date?.from ? (date.to ? (<>{format(date.from, "LLL dd, y")} - {format(date.to, "LLL dd, y")}</>) : (format(date.from, "LLL dd, y"))) : (<span>Pick a date</span>)}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="end">
                                <Calendar initialFocus mode="range" defaultMonth={date?.from} selected={date} onSelect={setDate} numberOfMonths={2} />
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
                {isLoading ? (
                    <div className="space-y-4">
                        <Skeleton className="h-8 w-1/4" />
                        <Skeleton className="h-6 w-full" />
                        <Skeleton className="h-6 w-3/4" />
                        <Skeleton className="h-8 w-1/3 mt-4" />
                        <Skeleton className="h-6 w-full" />
                    </div>
                ) : data ? (
                    <div className="space-y-6 text-sm">
                        <div>
                            <h3 className="text-lg font-semibold mb-2 border-b pb-1">Revenue</h3>
                            {data.revenues.map(item => (
                                <div key={item.accountId} className="flex justify-between py-1">
                                    <Link href={`/accounting/reports/account-ledger?accountId=${item.accountId}`} className="text-primary hover:underline">{item.accountName}</Link>
                                    <span className="font-mono">{formatCurrency(item.balance)}</span>
                                </div>
                            ))}
                            <div className="flex justify-between font-semibold border-t mt-1 pt-1">
                                <span>Total Revenue</span>
                                <span>{formatCurrency(data.totalRevenue)}</span>
                            </div>
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold mb-2 border-b pb-1">Cost of Goods Sold</h3>
                             <div className="flex justify-between py-1">
                                <span className="pl-4">Opening Stock</span>
                                <span className="font-mono">{formatCurrency(data.openingStock)}</span>
                            </div>
                            {data.costOfGoodsSold.map(item => (
                                <div key={item.accountId} className="flex justify-between py-1">
                                     <Link href={`/accounting/reports/account-ledger?accountId=${item.accountId}`} className="text-primary hover:underline pl-4">{item.accountName}</Link>
                                    <span className="font-mono">{formatCurrency(item.balance)}</span>
                                </div>
                            ))}
                             <div className="flex justify-between py-1">
                                <span className="pl-4 text-muted-foreground">Less: Closing Stock</span>
                                <span className="font-mono text-muted-foreground">({formatCurrency(data.closingStock)})</span>
                            </div>
                             <div className="flex justify-between font-semibold border-t mt-1 pt-1">
                                <span>Total Cost of Goods Sold</span>
                                <span>{formatCurrency(totalCogs)}</span>
                            </div>
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold mb-2 border-b pb-1">Direct Expenses</h3>
                            {data.directExpenses.map(item => (
                                <div key={item.accountId} className="flex justify-between py-1">
                                    <Link href={`/accounting/reports/direct-expense-ledger?accountId=${item.accountId}`} className="text-primary hover:underline">{item.accountName}</Link>
                                    <span className="font-mono">{formatCurrency(item.balance)}</span>
                                </div>
                            ))}
                            <div className="flex justify-between font-semibold border-t mt-1 pt-1">
                                <span>Total Direct Expenses</span>
                                <span>{formatCurrency(data.totalDirectExpenses)}</span>
                            </div>
                        </div>
                         <div className="flex justify-between font-bold text-lg border-y-2 py-2 my-2">
                            <span>Gross Profit</span>
                            <span>{formatCurrency(data.grossProfit)}</span>
                        </div>
                         <div>
                            <h3 className="text-lg font-semibold mb-2 border-b pb-1">Operating Expenses</h3>
                            {data.expenses.map(item => (
                                <div key={item.accountId} className="flex justify-between py-1">
                                     <Link href={`/accounting/reports/account-ledger?accountId=${item.accountId}`} className="text-primary hover:underline">{item.accountName}</Link>
                                    <span className="font-mono">{formatCurrency(item.balance)}</span>
                                </div>
                            ))}
                             <div className="flex justify-between font-semibold border-t mt-1 pt-1">
                                <span>Total Expenses</span>
                                <span>{formatCurrency(data.totalExpenses)}</span>
                            </div>
                        </div>
                         <div className="flex justify-between font-bold text-xl border-y-4 py-3 my-4 bg-muted/50 px-2 rounded-md">
                            <span>Net Income</span>
                            <span>{formatCurrency(data.netIncome)}</span>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-12 text-muted-foreground">Please select a date range and generate the report.</div>
                )}
            </CardContent>
        </Card>
    );
}
