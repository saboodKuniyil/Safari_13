
import { JournalsList } from "@/components/accounting/journals-list";
import { getJournals, getAccounts } from '@/lib/db';
import type { Journal, Account } from "@/lib/db";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

async function fetchData() {
    const [journals, accounts] = await Promise.all([
        getJournals(),
        getAccounts()
    ]);

    const groupJournals = (type: Journal['type'] | Journal['type'][]) => {
        const types = Array.isArray(type) ? type : [type];
        return journals.filter(j => types.includes(j.type));
    };

    return {
        manualJournals: groupJournals('manual'),
        salesJournals: groupJournals('sales'),
        salesReceipts: groupJournals('sales_receipt'),
        purchaseJournals: groupJournals('purchase'),
        expenseJournals: groupJournals('expense'),
        payrollJournals: groupJournals('payroll'),
        assetJournals: groupJournals(['asset_purchase', 'depreciation']),
        accounts
    };
}


export default async function JournalReportPage() {
  const { 
    manualJournals, 
    salesJournals,
    salesReceipts, 
    purchaseJournals,
    expenseJournals,
    payrollJournals,
    assetJournals,
    accounts 
} = await fetchData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <Card>
            <CardHeader>
                <CardTitle>Journal Report</CardTitle>
                <CardDescription>A detailed record of all financial transactions (journal entries).</CardDescription>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="manual">
                <TabsList>
                    <TabsTrigger value="manual">Manual Entries</TabsTrigger>
                    <TabsTrigger value="sales">Sales</TabsTrigger>
                    <TabsTrigger value="sales_receipts">Sales Receipts</TabsTrigger>
                    <TabsTrigger value="purchases">Purchases</TabsTrigger>
                    <TabsTrigger value="expenses">Expenses</TabsTrigger>
                    <TabsTrigger value="payroll">Payroll</TabsTrigger>
                    <TabsTrigger value="assets">Assets</TabsTrigger>
                </TabsList>
                <TabsContent value="manual">
                    <JournalsList 
                        data={manualJournals} 
                        accounts={accounts} 
                        title="Manual Journal Entries"
                        description="A record of all manual journal entries."
                        showCreateButton={false}
                    />
                </TabsContent>
                <TabsContent value="sales">
                    <JournalsList 
                        data={salesJournals} 
                        accounts={accounts} 
                        title="Sales Vouchers"
                        description="Journal entries created from invoices."
                        showCreateButton={false}
                    />
                </TabsContent>
                <TabsContent value="sales_receipts">
                    <JournalsList 
                        data={salesReceipts} 
                        accounts={accounts} 
                        title="Sales Receipt Vouchers"
                        description="Journal entries created from customer payments."
                        showCreateButton={false}
                    />
                </TabsContent>
                <TabsContent value="purchases">
                    <JournalsList 
                        data={purchaseJournals} 
                        accounts={accounts} 
                        title="Purchase Vouchers"
                        description="Journal entries created from vendor bills."
                        showCreateButton={false}
                    />
                </TabsContent>
                 <TabsContent value="expenses">
                    <JournalsList 
                        data={expenseJournals} 
                        accounts={accounts} 
                        title="Expense Vouchers"
                        description="Journal entries created from expense records."
                        showCreateButton={false}
                    />
                </TabsContent>
                <TabsContent value="payroll">
                    <JournalsList 
                        data={payrollJournals} 
                        accounts={accounts} 
                        title="Payroll Vouchers"
                        description="Journal entries created from monthly salary postings."
                        showCreateButton={false}
                    />
                </TabsContent>
                 <TabsContent value="assets">
                    <JournalsList 
                        data={assetJournals} 
                        accounts={accounts} 
                        title="Asset Vouchers"
                        description="Journal entries related to fixed asset purchases and depreciation."
                        showCreateButton={false}
                    />
                </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    </main>
  );
}
