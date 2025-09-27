
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Scale, BookOpen, Landmark, TrendingUp, TrendingDown, Library } from "lucide-react";
import { getAccounts, getAppSettings } from "@/lib/db";
import { getProfitAndLossData, getBalanceSheetData } from "@/app/reports/actions";
import { format, startOfYear } from 'date-fns';
import { useModules } from "@/context/modules-context";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";

async function AccountingDashboard() {
    const today = new Date();
    const from = format(startOfYear(today), 'yyyy-MM-dd');
    const to = format(today, 'yyyy-MM-dd');

    const [accounts, appSettings, pnlData, balanceSheetData] = await Promise.all([
        getAccounts(),
        getAppSettings(),
        getProfitAndLossData({ from, to }),
        getBalanceSheetData({ asOf: to }),
    ]);

    const arAccount = accounts.find(a => a.id === appSettings.accountingSettings?.defaultAccountsReceivableId);
    const apAccount = accounts.find(a => a.id === appSettings.accountingSettings?.defaultAccountsPayableId);
    const cashAccount = accounts.find(a => a.id === appSettings.accountingSettings?.defaultCashAccountId);

    const stats = [
        {
            title: "Total Receivables",
            value: arAccount?.balance ?? 0,
            Icon: DollarSign,
            href: `/accounting/reports/account-ledger?accountId=${arAccount?.id}`
        },
        {
            title: "Total Payables",
            value: apAccount?.balance ?? 0,
            Icon: DollarSign,
            href: `/accounting/reports/account-ledger?accountId=${apAccount?.id}`
        },
        {
            title: "Net Income (YTD)",
            value: pnlData.netIncome,
            Icon: Scale,
            href: '/accounting/reports/profit-and-loss'
        },
         {
            title: "Gross Profit (YTD)",
            value: pnlData.grossProfit,
            Icon: TrendingUp,
            href: '/accounting/reports/profit-and-loss'
        },
        {
            title: "Total Assets",
            value: balanceSheetData.assets.total,
            Icon: Landmark,
            href: '/accounting/reports/balance-sheet'
        },
        {
            title: "Total Liabilities",
            value: balanceSheetData.liabilities.total,
            Icon: TrendingDown,
            href: '/accounting/reports/balance-sheet'
        },
    ];

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: appSettings.currency || 'USD',
        }).format(amount);
    }

  return (
    <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {stats.map((stat) => (
                    <Card key={stat.title} className="hover:shadow-lg transition-shadow duration-300">
                        <Link href={stat.href}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                                <stat.Icon className={`h-4 w-4 text-muted-foreground`} />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{formatCurrency(stat.value)}</div>
                            </CardContent>
                        </Link>
                    </Card>
                ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
                 <CardHeader>
                    <CardTitle>Account Balances</CardTitle>
                    <p className="text-sm text-muted-foreground">A quick look at key account balances.</p>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="grid grid-cols-2 gap-4">
                        <Link href={`/accounting/reports/account-ledger?accountId=${cashAccount?.id}`}>
                            <div className="rounded-lg border p-4 hover:bg-muted/50 transition-colors">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium text-muted-foreground">Cash on Hand</p>
                                    <BookOpen className="h-4 w-4 text-muted-foreground" />
                                </div>
                                <div className="mt-2 text-2xl font-bold">{formatCurrency(cashAccount?.balance ?? 0)}</div>
                                <p className="text-xs text-muted-foreground">{cashAccount?.name}</p>
                            </div>
                        </Link>
                         <Link href="/accounting/reports/balance-sheet">
                            <div className="rounded-lg border p-4 hover:bg-muted/50 transition-colors">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium text-muted-foreground">Total Equity</p>
                                    <Library className="h-4 w-4 text-muted-foreground" />
                                </div>
                                <div className="mt-2 text-2xl font-bold">{formatCurrency(balanceSheetData.equity.total)}</div>
                                <p className="text-xs text-muted-foreground">Owner's equity and retained earnings.</p>
                            </div>
                        </Link>
                    </div>
                    <div className="text-sm text-muted-foreground">
                        <Link href="/accounting/reports/profit-and-loss" className="hover:underline">
                            YTD Revenue: <span className="font-semibold text-foreground">{formatCurrency(pnlData.totalRevenue)}</span>
                        </Link>
                    </div>
                     <div className="text-sm text-muted-foreground">
                        <Link href="/accounting/reports/profit-and-loss" className="hover:underline">
                            YTD Expenses: <span className="font-semibold text-foreground">{formatCurrency(pnlData.totalExpenses)}</span>
                        </Link>
                    </div>
                </CardContent>
            </Card>
        </div>
    </div>
  );
}

function DashboardSkeleton() {
    return (
        <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {[...Array(6)].map((_, i) => (
                    <Card key={i}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-4 w-4" />
                        </CardHeader>
                        <CardContent>
                            <Skeleton className="h-8 w-48" />
                        </CardContent>
                    </Card>
                ))}
            </div>
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-48" />
                        <Skeleton className="h-4 w-64 mt-1" />
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-24 w-full" />
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-4 w-40" />
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}

export default async function AccountingDashboardPage() {
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Accounting Dashboard</h1>
      </div>
       <Suspense fallback={<DashboardSkeleton />}>
            <AccountingDashboard />
        </Suspense>
    </main>
  );
}
