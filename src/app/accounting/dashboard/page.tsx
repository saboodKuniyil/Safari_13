
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAccounts, getAppSettings, getJournals } from "@/lib/db";
import { getProfitAndLossData, getBalanceSheetData } from "@/app/reports/actions";
import { format, startOfYear, parseISO, eachMonthOfInterval, endOfMonth } from 'date-fns';
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { ArrowUp, ArrowDown } from "lucide-react";
import { RadialChart } from "@/components/charts/radial-chart";
import { BarLineChart } from "@/components/charts/bar-line-chart";
import { CashFlowChart } from "@/components/charts/line-chart";
import { useModules } from "@/context/modules-context";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { cn } from "@/lib/utils";


async function getMonthlyData() {
    const journals = await getJournals();
    const accounts = await getAccounts();
    const today = new Date();
    const startOfThisYear = startOfYear(today);
    
    const months = eachMonthOfInterval({ start: startOfThisYear, end: today });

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


async function AccountingDashboard() {
    const today = new Date();
    const from = format(startOfYear(today), 'yyyy-MM-dd');
    const to = format(today, 'yyyy-MM-dd');

    const [accounts, appSettings, pnlData, balanceSheetData, monthlyChartData] = await Promise.all([
        getAccounts(),
        getAppSettings(),
        getProfitAndLossData({ from, to }),
        getBalanceSheetData({ asOf: to }),
        getMonthlyData(),
    ]);

    const arAccount = accounts.find(a => a.id === appSettings.accountingSettings?.defaultAccountsReceivableId);
    const apAccount = accounts.find(a => a.id === appSettings.accountingSettings?.defaultAccountsPayableId);
    const cashAccount = accounts.find(a => a.id === appSettings.accountingSettings?.defaultCashAccountId);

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
    const quickRatio = currentLiabilities > 0 ? (currentAssets - (accounts.find(a => a.id === 'CU-ASS-1003')?.balance || 0)) / currentLiabilities : 0;
    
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
        return { name: d.name, value: (cashAccount?.balance || 0) + prevMonthTotal + d.netProfit };
    });

  return (
    <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            <Card className="lg:col-span-1"><CardHeader className="items-center pb-2"><CardTitle className="text-sm font-medium text-muted-foreground text-center">Total Income</CardTitle></CardHeader><CardContent className="flex flex-col items-center"><div className="text-xl font-bold overflow-hidden truncate">{formatCurrency(pnlData.totalRevenue)}</div><p className="text-xs text-green-500 flex items-center"><ArrowUp className="h-4 w-4"/>16,1% vs previous month</p></CardContent></Card>
            <Card className="lg:col-span-1"><CardHeader className="items-center pb-2"><CardTitle className="text-sm font-medium text-muted-foreground text-center">Total Expenses</CardTitle></CardHeader><CardContent className="flex flex-col items-center"><div className="text-xl font-bold overflow-hidden truncate">{formatCurrency(pnlData.totalExpenses)}</div><p className="text-xs text-red-500 flex items-center"><ArrowDown className="h-4 w-4"/>-25,1% vs previous month</p></CardContent></Card>
            <Card className="lg:col-span-1"><CardHeader className="items-center pb-2"><CardTitle className="text-sm font-medium text-muted-foreground text-center">Net Profit</CardTitle></CardHeader><CardContent className="flex flex-col items-center"><div className="text-xl font-bold overflow-hidden truncate">{formatCurrency(pnlData.netIncome)}</div><p className="text-xs text-red-500 flex items-center"><ArrowDown className="h-4 w-4"/>-8,8% vs previous month</p></CardContent></Card>
            <Card className="lg:col-span-1"><CardHeader className="items-center pb-2"><CardTitle className="text-sm font-medium text-muted-foreground text-center">Cash at end of month</CardTitle></CardHeader><CardContent className="flex flex-col items-center"><div className="text-xl font-bold overflow-hidden truncate">{formatCurrency(cashAccount?.balance ?? 0)}</div><p className="text-xs text-green-500 flex items-center"><ArrowUp className="h-4 w-4"/>4,9% vs previous month</p></CardContent></Card>
            <Card className="lg:col-span-1"><CardHeader className="items-center pb-2"><CardTitle className="text-sm font-medium text-muted-foreground text-center">Accounts Receivable</CardTitle></CardHeader><CardContent className="flex flex-col items-center"><div className="text-xl font-bold overflow-hidden truncate">{formatCurrency(arAccount?.balance ?? 0)}</div><p className="text-xs text-red-500 flex items-center"><ArrowDown className="h-4 w-4"/>-5,1% vs previous month</p></CardContent></Card>
            <Card className="lg:col-span-1"><CardHeader className="items-center pb-2"><CardTitle className="text-sm font-medium text-muted-foreground text-center">Accounts Payable</CardTitle></CardHeader><CardContent className="flex flex-col items-center"><div className="text-xl font-bold overflow-hidden truncate">{formatCurrency(apAccount?.balance ?? 0)}</div><p className="text-xs text-red-500 flex items-center"><ArrowDown className="h-4 w-4"/>-15,7% vs previous month</p></CardContent></Card>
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
             <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
                <Card className="lg:col-span-5"><CardHeader><Skeleton className="h-6 w-1/3" /></CardHeader><CardContent className="h-[250px]"><Skeleton className="h-full w-full" /></CardContent></Card>
                <Card><CardHeader className="pb-2"><Skeleton className="h-4 w-3/4" /></CardHeader><CardContent><Skeleton className="h-8 w-1/2" /><Skeleton className="h-3 w-1/3 mt-1" /></CardContent></Card>
                <Card><CardHeader className="pb-2"><Skeleton className="h-4 w-3/4" /></CardHeader><CardContent><Skeleton className="h-8 w-1/2" /><Skeleton className="h-3 w-1/3 mt-1" /></CardContent></Card>
            </div>
        </div>
    )
}

export default async function AccountingDashboardPage() {
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Financial Dashboard</h1>
        <div className="flex items-center space-x-2">
             <p className="text-sm text-muted-foreground">Last month with data:</p>
             <Button variant="outline" size="sm">DEC</Button>
        </div>
      </div>
       <Suspense fallback={<DashboardSkeleton />}>
            <AccountingDashboard />
        </Suspense>
    </main>
  );
}

    
    

    
