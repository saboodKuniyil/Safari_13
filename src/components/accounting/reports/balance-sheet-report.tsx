
'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Printer } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { getBalanceSheetData, type BalanceSheetData } from '@/app/reports/actions';
import { useModules } from '@/context/modules-context';
import { Skeleton } from '@/components/ui/skeleton';
import ReactDOMServer from 'react-dom/server';
import { BalanceSheetPrintLayout } from './balance-sheet-print-layout';

export function BalanceSheetReport() {
    const [date, setDate] = React.useState<Date | undefined>(new Date());
    const [data, setData] = React.useState<BalanceSheetData | null>(null);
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
        const reportData = await getBalanceSheetData({ asOf: format(date, 'yyyy-MM-dd') });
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
                <BalanceSheetPrintLayout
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
                        <CardTitle>Balance Sheet</CardTitle>
                        <CardDescription>A snapshot of your company's financial condition.</CardDescription>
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
                {isLoading ? (
                     <div className="space-y-4">
                        <Skeleton className="h-8 w-1/4" />
                        <Skeleton className="h-6 w-full" />
                        <Skeleton className="h-6 w-3/4" />
                        <Skeleton className="h-8 w-1/3 mt-4" />
                        <Skeleton className="h-6 w-full" />
                     </div>
                ) : data ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Assets */}
                        <div>
                            <h3 className="text-lg font-semibold mb-2 border-b pb-1">Assets</h3>
                            <div className="space-y-2">
                                {data.assets.current.length > 0 && <h4 className="font-medium text-muted-foreground">Current Assets</h4>}
                                {data.assets.current.map(item => (
                                    <div key={item.accountId} className="flex justify-between text-sm ml-4">
                                        <span>{item.accountName}</span>
                                        <span className="font-mono">{formatCurrency(item.balance)}</span>
                                    </div>
                                ))}
                                {data.assets.fixed.length > 0 && <h4 className="font-medium text-muted-foreground mt-2">Fixed Assets</h4>}
                                {data.assets.fixed.map(item => (
                                    <div key={item.accountId} className="flex justify-between text-sm ml-4">
                                        <span>{item.accountName}</span>
                                        <span className="font-mono">{formatCurrency(item.balance)}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="flex justify-between font-bold text-lg border-t mt-4 pt-2">
                                <span>Total Assets</span>
                                <span>{formatCurrency(data.assets.total)}</span>
                            </div>
                        </div>

                        {/* Liabilities and Equity */}
                        <div>
                            <h3 className="text-lg font-semibold mb-2 border-b pb-1">Liabilities &amp; Equity</h3>
                             <div className="space-y-2">
                                {data.liabilities.current.length > 0 && <h4 className="font-medium text-muted-foreground">Current Liabilities</h4>}
                                {data.liabilities.current.map(item => (
                                    <div key={item.accountId} className="flex justify-between text-sm ml-4">
                                        <span>{item.accountName}</span>
                                        <span className="font-mono">{formatCurrency(item.balance)}</span>
                                    </div>
                                ))}
                                {data.liabilities.longTerm.length > 0 && <h4 className="font-medium text-muted-foreground mt-2">Long-Term Liabilities</h4>}
                                {data.liabilities.longTerm.map(item => (
                                    <div key={item.accountId} className="flex justify-between text-sm ml-4">
                                        <span>{item.accountName}</span>
                                        <span className="font-mono">{formatCurrency(item.balance)}</span>
                                    </div>
                                ))}
                                 <div className="flex justify-between font-semibold border-t mt-2 pt-2">
                                    <span>Total Liabilities</span>
                                    <span>{formatCurrency(data.liabilities.total)}</span>
                                </div>

                                {data.equity.items.length > 0 && <h4 className="font-medium text-muted-foreground mt-4">Equity</h4>}
                                {data.equity.items.map(item => (
                                    <div key={item.accountId} className="flex justify-between text-sm ml-4">
                                        <span>{item.accountName}</span>
                                        <span className="font-mono">{formatCurrency(item.balance)}</span>
                                    </div>
                                ))}
                                 <div className="flex justify-between font-semibold border-t mt-2 pt-2">
                                    <span>Total Equity</span>
                                    <span>{formatCurrency(data.equity.total)}</span>
                                </div>
                            </div>
                            <div className="flex justify-between font-bold text-lg border-t mt-4 pt-2">
                                <span>Total Liabilities &amp; Equity</span>
                                <span>{formatCurrency(data.totalLiabilitiesAndEquity)}</span>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-12 text-muted-foreground">Please select a date and generate the report.</div>
                )}
            </CardContent>
        </Card>
    );
}
