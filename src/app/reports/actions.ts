
'use server';

import { getAccounts, getJournals } from '@/lib/db';
import { parseISO, isWithinInterval, startOfDay, endOfDay } from 'date-fns';

// ... (other types)

export type ReportLineItem = {
    accountName: string;
    accountId: string;
    balance: number;
};

export type ProfitAndLossData = {
    revenues: ReportLineItem[];
    totalRevenue: number;
    costOfGoodsSold: ReportLineItem[];
    totalCostOfGoodsSold: number;
    grossProfit: number;
    expenses: ReportLineItem[];
    totalExpenses: number;
    netIncome: number;
};

export type BalanceSheetData = {
    assets: {
        current: ReportLineItem[];
        fixed: ReportLineItem[];
        total: number;
    };
    liabilities: {
        current: ReportLineItem[];
        longTerm: ReportLineItem[];
        total: number;
    };
    equity: {
        items: ReportLineItem[];
        total: number;
    };
    totalLiabilitiesAndEquity: number;
};

export type TrialBalanceData = {
    accounts: {
        id: string;
        name: string;
        debit: number;
        credit: number;
    }[];
    totalDebits: number;
    totalCredits: number;
};


async function calculateAccountBalancesForPeriod(from: string, to: string) {
    const accounts = await getAccounts();
    const journals = await getJournals();

    const periodBalances: { [key: string]: number } = {};

    const startDate = startOfDay(parseISO(from));
    const endDate = endOfDay(parseISO(to));

    // Initialize balances
    accounts.forEach(acc => periodBalances[acc.id] = 0);

    // Filter journals within the period
    const periodJournals = journals.filter(j => {
        const journalDate = parseISO(j.date);
        return isWithinInterval(journalDate, { start: startDate, end: endDate });
    });

    // Calculate balance changes from the period's journals
    for (const journal of periodJournals) {
        for (const entry of journal.entries) {
            const debit = entry.debit || 0;
            const credit = entry.credit || 0;
            const account = accounts.find(a => a.id === entry.accountId);
            if (account) {
                if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold'].includes(account.type)) {
                    periodBalances[account.id] += debit - credit;
                } else {
                    periodBalances[account.id] += credit - debit;
                }
            }
        }
    }
    return periodBalances;
}

export async function getProfitAndLossData({ from, to }: { from: string, to: string }): Promise<ProfitAndLossData> {
    const accounts = await getAccounts();
    const periodBalances = await calculateAccountBalancesForPeriod(from, to);

    const data: ProfitAndLossData = {
        revenues: [], totalRevenue: 0,
        costOfGoodsSold: [], totalCostOfGoodsSold: 0,
        grossProfit: 0,
        expenses: [], totalExpenses: 0,
        netIncome: 0,
    };

    accounts.forEach(acc => {
        const balance = periodBalances[acc.id] || 0;
        if (balance === 0) return;

        if (acc.type === 'Income' || acc.type === 'Indirect income') {
            data.revenues.push({ accountId: acc.id, accountName: acc.name, balance });
            data.totalRevenue += balance;
        } else if (acc.type === 'Cost of Goods Sold') {
            data.costOfGoodsSold.push({ accountId: acc.id, accountName: acc.name, balance });
            data.totalCostOfGoodsSold += balance;
        } else if (acc.type === 'Expense') {
            data.expenses.push({ accountId: acc.id, accountName: acc.name, balance });
            data.totalExpenses += balance;
        }
    });

    data.grossProfit = data.totalRevenue - data.totalCostOfGoodsSold;
    data.netIncome = data.grossProfit - data.totalExpenses;

    return data;
}

async function calculateBalancesAsOf(asOf: string) {
    const accounts = await getAccounts();
    const journals = await getJournals();
    const asOfDate = endOfDay(parseISO(asOf));

    const balances: { [key: string]: number } = {};
    accounts.forEach(acc => balances[acc.id] = 0);

    const relevantJournals = journals.filter(j => parseISO(j.date) <= asOfDate);

    for (const journal of relevantJournals) {
        for (const entry of journal.entries) {
            const debit = entry.debit || 0;
            const credit = entry.credit || 0;
            const account = accounts.find(a => a.id === entry.accountId);
            if (account) {
                 if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold'].includes(account.type)) {
                    balances[account.id] += debit - credit;
                } else {
                    balances[account.id] += credit - debit;
                }
            }
        }
    }
    return balances;
}


export async function getBalanceSheetData({ asOf }: { asOf: string }): Promise<BalanceSheetData> {
    const accounts = await getAccounts();
    const balances = await calculateBalancesAsOf(asOf);

    const data: BalanceSheetData = {
        assets: { current: [], fixed: [], total: 0 },
        liabilities: { current: [], longTerm: [], total: 0 },
        equity: { items: [], total: 0 },
        totalLiabilitiesAndEquity: 0
    };

    accounts.forEach(acc => {
        const balance = balances[acc.id] || 0;
        
        switch (acc.type) {
            case 'Current Assets': data.assets.current.push({ accountId: acc.id, accountName: acc.name, balance }); break;
            case 'Fixed Assets': data.assets.fixed.push({ accountId: acc.id, accountName: acc.name, balance }); break;
            case 'Current Liability': data.liabilities.current.push({ accountId: acc.id, accountName: acc.name, balance }); break;
            case 'Long term liabilities': data.liabilities.longTerm.push({ accountId: acc.id, accountName: acc.name, balance }); break;
            case 'Equity': data.equity.items.push({ accountId: acc.id, accountName: acc.name, balance }); break;
        }
    });

    data.assets.total = data.assets.current.reduce((s, i) => s + i.balance, 0) + data.assets.fixed.reduce((s, i) => s + i.balance, 0);
    data.liabilities.total = data.liabilities.current.reduce((s, i) => s + i.balance, 0) + data.liabilities.longTerm.reduce((s, i) => s + i.balance, 0);
    data.equity.total = data.equity.items.reduce((s, i) => s + i.balance, 0);

    // TODO: Need to calculate net income for the period and add to retained earnings for a correct balance sheet. This is a simplification.
    data.totalLiabilitiesAndEquity = data.liabilities.total + data.equity.total;

    return data;
}


export async function getTrialBalanceData({ asOf }: { asOf: string }): Promise<TrialBalanceData> {
    const accounts = await getAccounts();
    const balances = await calculateBalancesAsOf(asOf);

    const data: TrialBalanceData = { accounts: [], totalDebits: 0, totalCredits: 0 };

    accounts.forEach(acc => {
        const balance = balances[acc.id] || 0;
        let debit = 0;
        let credit = 0;

        if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold'].includes(acc.type)) {
            debit = balance;
        } else {
            credit = balance;
        }

        if (debit !== 0 || credit !== 0) {
           data.accounts.push({ id: acc.id, name: acc.name, debit, credit });
        }
    });

    data.totalDebits = data.accounts.reduce((s, a) => s + a.debit, 0);
    data.totalCredits = data.accounts.reduce((s, a) => s + a.credit, 0);

    return data;
}
