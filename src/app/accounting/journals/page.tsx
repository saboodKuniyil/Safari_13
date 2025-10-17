
import { JournalsList } from "@/components/accounting/journals-list";
import { getJournals, getAccounts } from '@/lib/db';
import type { Journal, Account } from "@/lib/db";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AddJournalDialog } from "@/components/accounting/add-journal-dialog";

async function fetchData() {
    const [journals, accounts] = await Promise.all([
        getJournals(),
        getAccounts()
    ]);
    const manualJournals = journals.filter(j => j.type === 'manual');
    const salesVouchers = journals.filter(j => j.type === 'sales');
    const salesReceipts = journals.filter(j => j.type === 'sales_receipt');
    const purchaseVouchers = journals.filter(j => j.type === 'purchase');
    const purchasePayments = journals.filter(j => j.type === 'purchase_payment');
    return { manualJournals, salesVouchers, salesReceipts, purchaseVouchers, purchasePayments, accounts };
}


export default async function JournalsPage() {
  const { manualJournals, salesVouchers, salesReceipts, purchaseVouchers, purchasePayments, accounts } = await fetchData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Journals</h1>
        <AddJournalDialog accounts={accounts} />
      </div>
       <Tabs defaultValue="manual">
          <TabsList>
            <TabsTrigger value="manual">Manual Journal</TabsTrigger>
            <TabsTrigger value="sales_vouchers">Sales Vouchers</TabsTrigger>
            <TabsTrigger value="sales_receipts">Sales Receipts</TabsTrigger>
            <TabsTrigger value="purchase_vouchers">Purchase Vouchers</TabsTrigger>
            <TabsTrigger value="purchase_payments">Purchase Payments</TabsTrigger>
          </TabsList>
          <TabsContent value="manual">
            <JournalsList 
                data={manualJournals} 
                accounts={accounts} 
                title="Manual Journal Entries"
                description="A record of all manual journal entries. System-generated journals can be viewed in other tabs."
                showCreateButton={false}
            />
          </TabsContent>
          <TabsContent value="sales_vouchers">
             <JournalsList 
                data={salesVouchers} 
                accounts={accounts} 
                title="Sales Vouchers"
                description="A record of all journal entries created from sales invoices."
                showCreateButton={false}
            />
          </TabsContent>
          <TabsContent value="sales_receipts">
             <JournalsList 
                data={salesReceipts} 
                accounts={accounts} 
                title="Sales Receipts Vouchers"
                description="A record of all journal entries created from customer payments."
                showCreateButton={false}
            />
          </TabsContent>
           <TabsContent value="purchase_vouchers">
             <JournalsList 
                data={purchaseVouchers} 
                accounts={accounts} 
                title="Purchase Vouchers"
                description="A record of all journal entries created from vendor bills."
                showCreateButton={false}
            />
          </TabsContent>
           <TabsContent value="purchase_payments">
             <JournalsList 
                data={purchasePayments} 
                accounts={accounts} 
                title="Purchase Payments"
                description="A record of all journal entries created from vendor payments."
                showCreateButton={false}
            />
          </TabsContent>
        </Tabs>
    </main>
  );
}
