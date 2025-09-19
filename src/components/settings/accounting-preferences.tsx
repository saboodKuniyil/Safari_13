

'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Button } from '../ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import type { Account, AppSettings } from '@/lib/db';
import { updateAppSettings } from '@/app/settings/preferences/currency/actions';
import { useModules } from '@/context/modules-context';

interface AccountingPreferencesProps {
    accounts: Account[];
}

export function AccountingPreferences({ accounts }: AccountingPreferencesProps) {
  const { toast } = useToast();
  const { appSettings, setAppSettings } = useModules();
  
  const [defaultAccountsPayableId, setDefaultAccountsPayableId] = React.useState(appSettings?.accountingSettings?.defaultAccountsPayableId);

  // Filter accounts for specific dropdowns
  const liabilityAccounts = accounts.filter(a => a.type === 'Current Liability');
  const incomeAccounts = accounts.filter(a => a.type === 'Income');
  const expenseAccounts = accounts.filter(a => a.type === 'Expense');
  const assetAccounts = accounts.filter(a => a.type === 'Current Assets' || a.type === 'Fixed Assets');


  const handleSave = async () => {
    if (!appSettings) return;

    const newSettings: Partial<AppSettings> = {
      ...appSettings,
      accountingSettings: {
        ...appSettings.accountingSettings,
        defaultAccountsPayableId: defaultAccountsPayableId,
      },
    };
    
    const result = await updateAppSettings(newSettings);
    
    if (result.message.includes('success')) {
      setAppSettings(newSettings as AppSettings);
      toast({ title: 'Success', description: 'Accounting preferences saved.' });
    } else {
      toast({ variant: 'destructive', title: 'Error', description: result.message });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Default Accounts</CardTitle>
        <CardDescription>
          Set the default accounts for automated journal entries from sales, purchases, and other transactions.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-2">
                <Label>Default Sales Revenue Account</Label>
                <Select>
                    <SelectTrigger><SelectValue placeholder="Select an income account" /></SelectTrigger>
                    <SelectContent>
                        {incomeAccounts.map(acc => (
                            <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label>Default Accounts Receivable</Label>
                <Select>
                    <SelectTrigger><SelectValue placeholder="Select an asset account" /></SelectTrigger>
                    <SelectContent>
                        {assetAccounts.map(acc => (
                            <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label>Default Accounts Payable</Label>
                 <Select value={defaultAccountsPayableId} onValueChange={setDefaultAccountsPayableId}>
                    <SelectTrigger><SelectValue placeholder="Select a liability account" /></SelectTrigger>
                    <SelectContent>
                        {liabilityAccounts.map(acc => (
                            <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label>Default Utilities Expense Account</Label>
                 <Select>
                    <SelectTrigger><SelectValue placeholder="Select an expense account" /></SelectTrigger>
                    <SelectContent>
                        {expenseAccounts.map(acc => (
                            <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button onClick={handleSave}>Save Preferences</Button>
        </div>
      </CardContent>
    </Card>
  );
}
