
'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Button } from '../ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import type { Account } from '@/lib/db';

interface AccountingPreferencesProps {
    accounts: Account[];
}

export function AccountingPreferences({ accounts }: AccountingPreferencesProps) {
  const { toast } = useToast();
  
  // Filter accounts for specific dropdowns
  const assetAccounts = accounts.filter(a => a.type === 'Assets');
  const incomeAccounts = accounts.filter(a => a.type === 'Income');
  const expenseAccounts = accounts.filter(a => a.type === 'Expense');

  const handleSave = () => {
    // This is a placeholder for the actual save logic
    toast({ title: "In Progress", description: "Saving accounting preferences is not yet implemented." });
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
                <Label>Default Cash Account</Label>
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
