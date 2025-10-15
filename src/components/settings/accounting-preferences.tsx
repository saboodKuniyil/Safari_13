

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
  const [defaultAccountsReceivableId, setDefaultAccountsReceivableId] = React.useState(appSettings?.accountingSettings?.defaultAccountsReceivableId);
  const [defaultSalesRevenueId, setDefaultSalesRevenueId] = React.useState(appSettings?.accountingSettings?.defaultSalesRevenueId);
  const [defaultPurchaseAccountId, setDefaultPurchaseAccountId] = React.useState(appSettings?.accountingSettings?.defaultPurchaseAccountId);
  const [defaultCashAccountId, setDefaultCashAccountId] = React.useState(appSettings?.accountingSettings?.defaultCashAccountId);
  const [defaultDepreciationExpenseId, setDefaultDepreciationExpenseId] = React.useState(appSettings?.accountingSettings?.defaultDepreciationExpenseId);
  const [defaultWagesPayableId, setDefaultWagesPayableId] = React.useState(appSettings?.accountingSettings?.defaultWagesPayableId);
  const [defaultAdminSalaryExpenseId, setDefaultAdminSalaryExpenseId] = React.useState(appSettings?.accountingSettings?.defaultAdminSalaryExpenseId);
  const [defaultLabourExpenseId, setDefaultLabourExpenseId] = React.useState(appSettings?.accountingSettings?.defaultLabourExpenseId);
  const [defaultSalesDiscountId, setDefaultSalesDiscountId] = React.useState(appSettings?.accountingSettings?.defaultSalesDiscountId);
  const [defaultPurchaseDiscountId, setDefaultPurchaseDiscountId] = React.useState(appSettings?.accountingSettings?.defaultPurchaseDiscountId);

  // Filter accounts for specific dropdowns
  const liabilityAccounts = accounts.filter(a => a.type === 'Current Liability');
  const incomeAccounts = accounts.filter(a => a.type === 'Income');
  const expenseAccounts = accounts.filter(a => a.type === 'Expense');
  const cogsAccounts = accounts.filter(a => a.type === 'Cost of Goods Sold');
  const assetAccounts = accounts.filter(a => a.type === 'Current Assets');


  const handleSave = async () => {
    if (!appSettings) return;

    const newSettings: Partial<AppSettings> = {
      ...appSettings,
      accountingSettings: {
        ...appSettings.accountingSettings,
        defaultAccountsPayableId,
        defaultAccountsReceivableId,
        defaultSalesRevenueId,
        defaultPurchaseAccountId,
        defaultCashAccountId,
        defaultDepreciationExpenseId,
        defaultWagesPayableId,
        defaultAdminSalaryExpenseId,
        defaultLabourExpenseId,
        defaultSalesDiscountId,
        defaultPurchaseDiscountId,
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
                <Select value={defaultSalesRevenueId} onValueChange={setDefaultSalesRevenueId}>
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
                <Select value={defaultAccountsReceivableId} onValueChange={setDefaultAccountsReceivableId}>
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
                <Label>Default Purchase Account</Label>
                 <Select value={defaultPurchaseAccountId} onValueChange={setDefaultPurchaseAccountId}>
                    <SelectTrigger><SelectValue placeholder="Select a purchase account" /></SelectTrigger>
                    <SelectContent>
                        {cogsAccounts.map(acc => (
                            <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <Label>Default Cash/Bank Account</Label>
                 <Select value={defaultCashAccountId} onValueChange={setDefaultCashAccountId}>
                    <SelectTrigger><SelectValue placeholder="Select a cash/bank account" /></SelectTrigger>
                    <SelectContent>
                        {assetAccounts.map(acc => (
                            <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label>Default Depreciation Expense Account</Label>
                 <Select value={defaultDepreciationExpenseId} onValueChange={setDefaultDepreciationExpenseId}>
                    <SelectTrigger><SelectValue placeholder="Select an expense account" /></SelectTrigger>
                    <SelectContent>
                        {expenseAccounts.map(acc => (
                            <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label>Default Wages Payable</Label>
                 <Select value={defaultWagesPayableId} onValueChange={setDefaultWagesPayableId}>
                    <SelectTrigger><SelectValue placeholder="Select a liability account" /></SelectTrigger>
                    <SelectContent>
                        {liabilityAccounts.map(acc => (
                            <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label>Default Admin Salary Expense</Label>
                 <Select value={defaultAdminSalaryExpenseId} onValueChange={setDefaultAdminSalaryExpenseId}>
                    <SelectTrigger><SelectValue placeholder="Select an expense account" /></SelectTrigger>
                    <SelectContent>
                        {expenseAccounts.map(acc => (
                            <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
             <div className="space-y-2">
                <Label>Default Labour Expense (COGS)</Label>
                 <Select value={defaultLabourExpenseId} onValueChange={setDefaultLabourExpenseId}>
                    <SelectTrigger><SelectValue placeholder="Select a COGS account" /></SelectTrigger>
                    <SelectContent>
                        {cogsAccounts.map(acc => (
                            <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <Label>Default Sales Discount Account</Label>
                <Select value={defaultSalesDiscountId} onValueChange={setDefaultSalesDiscountId}>
                    <SelectTrigger><SelectValue placeholder="Select a sales discount account" /></SelectTrigger>
                    <SelectContent>
                        {incomeAccounts.map(acc => (
                            <SelectItem key={acc.id} value={acc.id}>{acc.name} ({acc.id})</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <Label>Default Purchase Discount Account</Label>
                <Select value={defaultPurchaseDiscountId} onValueChange={setDefaultPurchaseDiscountId}>
                    <SelectTrigger><SelectValue placeholder="Select a purchase discount account" /></SelectTrigger>
                    <SelectContent>
                        {cogsAccounts.map(acc => (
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
