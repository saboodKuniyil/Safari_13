
import { AccountingPreferences } from "@/components/settings/accounting-preferences";
import { getAccounts } from '@/lib/db';
import type { Account } from "@/lib/db";

async function fetchAccounts(): Promise<Account[]> {
  return getAccounts();
}

export default async function AccountingPreferencePage() {
  const accounts = await fetchAccounts();
  
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Accounting Preferences</h1>
      </div>
      <div className="grid gap-6 lg:grid-cols-1">
        <AccountingPreferences accounts={accounts} />
      </div>
    </main>
  );
}
