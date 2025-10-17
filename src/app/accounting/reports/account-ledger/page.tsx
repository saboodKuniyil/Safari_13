
import { AccountLedgerView } from "@/components/accounting/account-ledger-view";
import { getAccounts } from '@/lib/db';
import type { Account } from "@/lib/db";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

async function fetchAccounts(): Promise<Account[]> {
  const allAccounts = await getAccounts();
  const uniqueAccounts = allAccounts.filter((account, index, self) =>
    index === self.findIndex((a) => (
      a.id === account.id
    ))
  );
  return uniqueAccounts;
}

export default async function AccountLedgerPage() {
  const accounts = await fetchAccounts();
  
  return (
    <Card>
      <CardHeader>
          <CardTitle>Account Ledger / General Ledger</CardTitle>
          <CardDescription>View a detailed transaction history for any account.</CardDescription>
      </CardHeader>
      <CardContent>
          <AccountLedgerView accounts={accounts} />
      </CardContent>
    </Card>
  );
}
