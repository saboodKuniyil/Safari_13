
import { AccountingPreferences } from "@/components/settings/accounting-preferences";
import { getAccounts } from '@/lib/db';
import type { Account } from "@/lib/db";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

async function fetchAccounts(): Promise<Account[]> {
  return getAccounts();
}

export default async function AccountingSettingsPage() {
  const accounts = await fetchAccounts();
  
  return (
    <Card>
        <CardHeader>
            <CardTitle>Accounting Settings</CardTitle>
            <CardDescription>Manage default accounts and other accounting preferences.</CardDescription>
        </CardHeader>
        <CardContent>
            <AccountingPreferences accounts={accounts} />
        </CardContent>
    </Card>
  );
}
