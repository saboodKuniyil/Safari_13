
'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAccounts, getAppSettings, getJournals } from "@/lib/db";
import { getProfitAndLossData, getBalanceSheetData } from "@/app/reports/actions";
import { format, startOfYear, parseISO, eachMonthOfInterval, endOfMonth } from 'date-fns';
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { ArrowUp, ArrowDown, CalendarIcon } from "lucide-react";
import { RadialChart } from "@/components/charts/radial-chart";
import { BarLineChart } from "@/components/charts/bar-line-chart";
import { CashFlowChart } from "@/components/charts/line-chart";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { DateRange } from "react-day-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";

async function getMonthlyData(dateRange: DateRange) {
    const journals = await getJournals();
    const accounts = await getAccounts();
    
    const interval = {
        start: dateRange.from || startOfYear(new Date()),
        end: dateRange.to || new Date()
    };
    
    const months = eachMonthOfInterval(interval);

    const incomeAccountTypes = ['Income', 'Indirect income'];
    const expenseAccountTypes = ['Expense', 'Cost of Goods Sold'];

    const monthlyData = months.map(monthStart => {
        const monthEnd = endOfMonth(monthStart);
        const monthName = format(monthStart, 'MMM');

        let totalIncome = 0;
        let totalExpenses = 0;

        journals.forEach(journal => {
            const journalDate = parseISO(journal.date);
            if (journalDate >= monthStart && journalDate <= monthEnd) {
                journal.entries.forEach(entry => {
                    const account = accounts.find(a => a.id === entry.accountId);
                    if (account) {
                        if (incomeAccountTypes.includes(account.type)) {
                            totalIncome += (entry.credit || 0) - (entry.debit || 0);
                        } else if (expenseAccountTypes.includes(account.type)) {
                            totalExpenses += (entry.debit || 0) - (entry.credit || 0);
                        }
                    }
                });
            }
        });
        
        return {
            name: monthName,
            totalIncome,
            totalExpenses,
            netProfit: totalIncome - totalExpenses,
        };
    });

    return monthlyData;
}

type AccountingDashboardData = {
    pnlData: Awaited<ReturnType<typeof getProfitAndLossData>>;
    balanceSheetData: Awaited<ReturnType<typeof getBalanceSheetData>>;
    monthlyChartData: Awaited<ReturnType<typeof getMonthlyData>>;
    arBalance: number;
    apBalance: number;
    cashBalance: number;
}

function DashboardSkeleton() {
    return (
        <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                {[...Array(7)].map((_, i) => (
                    <Card key={i}>
                        <CardHeader className="pb-2"><Skeleton className="h-4 w-3/4" /></CardHeader>
                        <CardContent><Skeleton className="h-8 w-1/2" /><Skeleton className="h-3 w-1/3 mt-1" /></CardContent>
                    </Card>
                ))}
            </div>
             <div className="grid grid-cols-1 lg:grid-cols-6 gap-4">
                <Card className="lg:col-span-4"><CardHeader><Skeleton className="h-6 w-1/3" /></CardHeader><CardContent className="h-[250px]"><Skeleton className="h-full w-full" /></CardContent></Card>
                <Card><CardHeader className="pb-2"><Skeleton className="h-4 w-3/4" /></CardHeader><CardContent><Skeleton className="h-8 w-1/2" /><Skeleton className="h-3 w-1/3 mt-1" /></CardContent></Card>
                <Card><CardHeader className="pb-2"><Skeleton className="h-4 w-3/4" /></CardHeader><CardContent><Skeleton className="h-8 w-1/2" /><Skeleton className="h-3 w-1/3 mt-1" /></CardContent></Card>
            </div>
        </div>
    )
}

function AccountingDashboard({ data }: { data: AccountingDashboardData }) {
    
    const { pnlData, balanceSheetData, monthlyChartData, arBalance, apBalance, cashBalance } = data;

    const formatCurrency = (amount: number, decimals = 2) => {
        return new Intl.NumberFormat('en-US', {
            style: 'decimal',
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
        }).format(amount);
    }
    
    const netProfitMargin = pnlData.totalRevenue > 0 ? (pnlData.netIncome / pnlData.totalRevenue) * 100 : 0;
    const currentAssets = balanceSheetData.assets.current.reduce((sum, item) => sum + item.balance, 0);
    const currentLiabilities = balanceSheetData.liabilities.current.reduce((sum, item) => sum + item.balance, 0);
    const currentRatio = currentLiabilities > 0 ? currentAssets / currentLiabilities : 0;
    // Simplified Quick Ratio (assuming all current assets except inventory are "quick")
    const quickRatio = currentLiabilities > 0 ? (currentAssets - (data.arBalance || 0)) / currentLiabilities : 0;
    
    // Mock budget data
    const incomeBudget = 50000;
    const expenseBudget = 35000;
    const incomeBudgetPercentage = incomeBudget > 0 ? (pnlData.totalRevenue / incomeBudget) * 100 : 0;
    const expenseBudgetPercentage = expenseBudget > 0 ? (pnlData.totalExpenses / expenseBudget) * 100 : 0;
    
    const incomeStatementData = [
        { label: "Total Income", value: pnlData.totalRevenue, percentage: 100 },
        { label: "Cost of Goods Sold", value: -pnlData.totalCostOfGoodsSold, percentage: pnlData.totalRevenue > 0 ? (-pnlData.totalCostOfGoodsSold / pnlData.totalRevenue) * 100 : 0 },
        { label: "Gross Profit", value: pnlData.grossProfit, percentage: pnlData.totalRevenue > 0 ? (pnlData.grossProfit / pnlData.totalRevenue) * 100 : 0, isBold: true },
        { label: "Total Operating Expenses", value: -pnlData.totalExpenses, percentage: pnlData.totalRevenue > 0 ? (-pnlData.totalExpenses / pnlData.totalRevenue) * 100 : 0 },
        { label: "Operating Profit (EBIT)", value: pnlData.grossProfit - pnlData.totalExpenses, percentage: pnlData.totalRevenue > 0 ? ((pnlData.grossProfit - pnlData.totalExpenses) / pnlData.totalRevenue) * 100 : 0, isBold: true },
        { label: "Taxes", value: 0, percentage: 0 }, // Placeholder for taxes
        { label: "Net Profit", value: pnlData.netIncome, percentage: pnlData.totalRevenue > 0 ? (pnlData.netIncome / pnlData.totalRevenue) * 100 : 0, isBold: true },
    ];
    
    const cashEndOfMonthData = monthlyChartData.map((d, i) => {
        const prevMonthTotal = i > 0 ? monthlyChartData.slice(0, i).reduce((acc, curr) => acc + curr.netProfit, 0) : 0;
        return { name: d.name, value: cashBalance + prevMonthTotal + d.netProfit };
    });

  return (
    <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            <Card className="lg:col-span-1"><CardHeader className="items-center pb-2"><CardTitle className="text-sm font-medium text-muted-foreground text-center">Total Income</CardTitle></CardHeader><CardContent className="flex flex-col items-center"><div className="text-lg md:text-xl font-bold break-all">{formatCurrency(pnlData.totalRevenue)}</div><p className="text-xs text-green-500 flex items-center"><ArrowUp className="h-4 w-4"/>16,1% vs previous month</p></CardContent></Card>
            <Card className="lg:col-span-1"><CardHeader className="items-center pb-2"><CardTitle className="text-sm font-medium text-muted-foreground text-center">Total Expenses</CardTitle></CardHeader><CardContent className="flex flex-col items-center"><div className="text-lg md:text-xl font-bold break-all">{formatCurrency(pnlData.totalExpenses)}</div><p className="text-xs text-red-500 flex items-center"><ArrowDown className="h-4 w-4"/>-25,1% vs previous month</p></CardContent></Card>
            <Card className="lg:col-span-1"><CardHeader className="items-center pb-2"><CardTitle className="text-sm font-medium text-muted-foreground text-center">Net Profit</CardTitle></CardHeader><CardContent className="flex flex-col items-center"><div className="text-lg md:text-xl font-bold break-all">{formatCurrency(pnlData.netIncome)}</div><p className="text-xs text-red-500 flex items-center"><ArrowDown className="h-4 w-4"/>-8,8% vs previous month</p></CardContent></Card>
            <Card className="lg:col-span-1"><CardHeader className="items-center pb-2"><CardTitle className="text-sm font-medium text-muted-foreground text-center">Cash at end of month</CardTitle></CardHeader><CardContent className="flex flex-col items-center"><div className="text-lg md:text-xl font-bold break-all">{formatCurrency(cashBalance)}</div><p className="text-xs text-green-500 flex items-center"><ArrowUp className="h-4 w-4"/>4,9% vs previous month</p></CardContent></Card>
            <Card className="lg:col-span-1"><CardHeader className="items-center pb-2"><CardTitle className="text-sm font-medium text-muted-foreground text-center">Accounts Receivable</CardTitle></CardHeader><CardContent className="flex flex-col items-center"><div className="text-lg md:text-xl font-bold break-all">{formatCurrency(arBalance)}</div><p className="text-xs text-red-500 flex items-center"><ArrowDown className="h-4 w-4"/>-5,1% vs previous month</p></CardContent></Card>
            <Card className="lg:col-span-1"><CardHeader className="items-center pb-2"><CardTitle className="text-sm font-medium text-muted-foreground text-center">Accounts Payable</CardTitle></CardHeader><CardContent className="flex flex-col items-center"><div className="text-lg md:text-xl font-bold break-all">{formatCurrency(apBalance)}</div><p className="text-xs text-red-500 flex items-center"><ArrowDown className="h-4 w-4"/>-15,7% vs previous month</p></CardContent></Card>
            <RadialChart value={netProfitMargin} label="Net Profit Margin %" target={12} color="hsl(var(--chart-2))" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-6 gap-4">
             <Card className="lg:col-span-4"><CardHeader><CardTitle>Income and Expenses</CardTitle></CardHeader><CardContent className="h-[250px]"><BarLineChart data={monthlyChartData} /></CardContent></Card>
             <Card className="lg:col-span-1"><CardHeader className="items-center pb-2"><CardTitle className="text-sm font-medium text-muted-foreground text-center">Quick Ratio</CardTitle></CardHeader><CardContent className="flex flex-col items-center"><div className="text-2xl font-bold">{formatCurrency(quickRatio, 2)}</div><p className="text-xs text-muted-foreground">1 or higher</p></CardContent></Card>
             <Card className="lg:col-span-1"><CardHeader className="items-center pb-2"><CardTitle className="text-sm font-medium text-muted-foreground text-center">Current Ratio</CardTitle></CardHeader><CardContent className="flex flex-col items-center"><div className="text-2xl font-bold">{formatCurrency(currentRatio, 2)}</div><p className="text-xs text-muted-foreground">3 or higher</p></CardContent></Card>
        </div>
         <div className="grid grid-cols-1 lg:grid-cols-6 gap-4">
            <Card className="lg:col-span-4"><CardHeader><CardTitle>Cash at end of month</CardTitle></CardHeader><CardContent className="h-[250px]"><CashFlowChart data={cashEndOfMonthData} /></CardContent></Card>
            <RadialChart value={incomeBudgetPercentage} label="% of Income Budget" budget={incomeBudget} balance={pnlData.totalRevenue - incomeBudget} color="hsl(var(--chart-2))" />
            <RadialChart value={expenseBudgetPercentage} label="% of Expenses Budget" budget={expenseBudget} balance={pnlData.totalExpenses - expenseBudget} color="hsl(var(--destructive))" />
         </div>
          <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
             <Card className="lg:col-span-7"><CardHeader><CardTitle>Income Statement</CardTitle></CardHeader>
                <CardContent>
                    <Table>
                        <TableBody>
                            {incomeStatementData.map((item, index) => (
                                <TableRow key={index} className={cn(item.isBold ? 'font-bold' : '', 'border-b')}>
                                    <TableCell>{item.label}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(item.value)}</TableCell>
                                    <TableCell className="text-right w-24">{item.percentage.toFixed(0)}%</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
             </Card>
          </div>
    </div>
  );
}

export default function AccountingDashboardPage() {
    const [data, setData] = React.useState<AccountingDashboardData | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);
    const [date, setDate] = React.useState<DateRange | undefined>({
        from: startOfYear(new Date()),
        to: new Date(),
    });

    const fetchData = React.useCallback(async () => {
        if (!date?.from || !date?.to) return;
        setIsLoading(true);

        const from = format(date.from, 'yyyy-MM-dd');
        const to = format(date.to, 'yyyy-MM-dd');
        
        const [appSettings, pnlData, balanceSheetData, monthlyChartData] = await Promise.all([
            getAppSettings(),
            getProfitAndLossData({ from, to }),
            getBalanceSheetData({ asOf: to }),
            getMonthlyData(date),
        ]);

        const arAccount = balanceSheetData.assets.current.find(a => a.accountId === appSettings.accountingSettings?.defaultAccountsReceivableId);
        const apAccount = balanceSheetData.liabilities.current.find(a => a.accountId === appSettings.accountingSettings?.defaultAccountsPayableId);
        const cashAccount = balanceSheetData.assets.current.find(a => a.accountId === appSettings.accountingSettings?.defaultCashAccountId);
        
        const arBalance = arAccount?.balance ?? 0;
        const apBalance = apAccount?.balance ?? 0;
        const cashBalance = cashAccount?.balance ?? 0;

        setData({ pnlData, balanceSheetData, monthlyChartData, arBalance, apBalance, cashBalance });
        setIsLoading(false);
    }, [date]);

    React.useEffect(() => {
        fetchData();
    }, [fetchData]);

    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <div className="flex items-center justify-between space-y-2">
            <h1 className="text-3xl font-bold tracking-tight font-headline">Financial Dashboard</h1>
            <div className="flex items-center space-x-2">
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
                 <Button onClick={fetchData} disabled={isLoading}>
                    {isLoading ? 'Generating...' : 'Generate'}
                </Button>
            </div>
        </div>
        {isLoading || !data ? <DashboardSkeleton /> : <AccountingDashboard data={data} />}
        </main>
    );
}
