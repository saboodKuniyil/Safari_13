
import { AccountLedgerView } from "@/components/accounting/account-ledger-view";
import { getAccounts } from '@/lib/db';
import type { Account } from "@/lib/db";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

async function fetchAccounts(): Promise<Account[]> {
  const allAccounts = await getAccounts();
  return allAccounts.filter(acc => acc.type === 'Cost of Goods Sold' && (acc.name.toLowerCase().includes('labor') || acc.name.toLowerCase().includes('expense')));
}

export default async function DirectExpenseLedgerPage() {
  const accounts = await fetchAccounts();
  
  return (
    <Card>
      <CardHeader>
          <CardTitle>Direct Expense Ledger</CardTitle>
          <CardDescription>View a detailed transaction history for any direct expense account.</CardDescription>
      </CardHeader>
      <CardContent>
          <AccountLedgerView accounts={accounts} />
      </CardContent>
    </Card>
  );
}
