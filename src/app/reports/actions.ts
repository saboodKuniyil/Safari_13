

'use server';

import { getAccounts, getJournals, getCustomers, getVendors, getProjects, getTasks, getDespatches, getExpenses, getIssues } from '@/lib/db';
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

export type LedgerEntry = {
    date: string;
    narration: string;
    debit?: number;
    credit?: number;
    balance: number;
};

export type ProjectSummaryData = {
    id: string;
    title: string;
    customer: string;
    status: string;
    budget: number;
    actualCost: number;
    variance: number;
    completionPercentage: number;
    taskCount: number;
    issueCount: number;
}[];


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


export async function getAccountLedgerData({ accountId, from, to }: { accountId: string, from: string, to: string }): Promise<{ entries: LedgerEntry[], openingBalance: number }> {
    const allAccounts = await getAccounts();
    const allJournals = await getJournals();
    const targetAccount = allAccounts.find(a => a.id === accountId);
    
    if (!targetAccount) {
        throw new Error("Account not found");
    }

    const startDate = startOfDay(parseISO(from));
    const endDate = endOfDay(parseISO(to));
    
    const isDebitNormal = ['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold'].includes(targetAccount.type);

    // 1. Calculate Opening Balance
    let openingBalance = 0;
    const priorJournals = allJournals.filter(j => parseISO(j.date) < startDate);
    
    for (const journal of priorJournals) {
        for (const entry of journal.entries) {
            if (entry.accountId === accountId) {
                const debit = entry.debit || 0;
                const credit = entry.credit || 0;
                openingBalance += isDebitNormal ? (debit - credit) : (credit - debit);
            }
        }
    }

    // 2. Get transactions within the period
    const periodJournals = allJournals
        .filter(j => {
            const journalDate = parseISO(j.date);
            return isWithinInterval(journalDate, { start: startDate, end: endDate });
        })
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const entries: LedgerEntry[] = [];
    let currentBalance = openingBalance;

    for (const journal of periodJournals) {
        const relevantEntry = journal.entries.find(e => e.accountId === accountId);
        if (relevantEntry) {
            const debit = relevantEntry.debit || 0;
            const credit = relevantEntry.credit || 0;
            
            currentBalance += isDebitNormal ? (debit - credit) : (credit - debit);
            
            entries.push({
                date: journal.date,
                narration: journal.notes,
                debit: relevantEntry.debit,
                credit: relevantEntry.credit,
                balance: currentBalance,
            });
        }
    }

    return { entries, openingBalance };
}

async function getEntityLedgerData(
    entityId: string, 
    entityType: 'customer' | 'vendor',
    from: string, 
    to: string
): Promise<{ entries: LedgerEntry[], openingBalance: number }> {
    const allJournals = await getJournals();
    const allCustomers = await getCustomers();
    const allVendors = await getVendors();

    let entityName: string | undefined;
    if (entityType === 'customer') {
        entityName = allCustomers.find(c => c.id === entityId)?.name;
    } else {
        entityName = allVendors.find(v => v.id === entityId)?.name;
    }
    
    if (!entityName) {
        throw new Error(`${entityType} not found`);
    }

    const startDate = startOfDay(parseISO(from));
    const endDate = endOfDay(parseISO(to));
    
    const isDebitNormal = entityType === 'customer'; // Customers are receivables (asset-like), vendors are payables (liability-like)

    let openingBalance = 0;
    const priorJournals = allJournals.filter(j => {
        const journalDate = parseISO(j.date);
        return journalDate < startDate && (j.notes.includes(entityName!) || j.notes.includes(entityId));
    });

    for (const journal of priorJournals) {
        // Debits increase customer balance, credits decrease it. Vice versa for vendors.
        if (journal.type === 'sales' || journal.type === 'purchase') {
            openingBalance += isDebitNormal ? (journal.entries[0]?.debit || 0) : (journal.entries[0]?.credit || 0);
        } else if (journal.type === 'sales_receipt' || journal.type === 'payment') {
             openingBalance -= isDebitNormal ? (journal.entries[0]?.debit || 0) : (journal.entries[0]?.credit || 0);
        }
    }
    
    const periodJournals = allJournals.filter(j => {
        const journalDate = parseISO(j.date);
        return isWithinInterval(journalDate, { start: startDate, end: endDate }) && (j.notes.includes(entityName!) || j.notes.includes(entityId));
    }).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const entries: LedgerEntry[] = [];
    let currentBalance = openingBalance;

    for (const journal of periodJournals) {
        const debit = journal.entries[0]?.debit || 0;
        const credit = journal.entries[0]?.credit || 0;
        
        if (isDebitNormal) { // Customer
            currentBalance += debit - credit;
        } else { // Vendor
            currentBalance += credit - debit;
        }

        entries.push({
            date: journal.date,
            narration: journal.notes,
            debit: journal.type === 'sales' ? debit : undefined,
            credit: journal.type === 'sales_receipt' ? debit : undefined, // In payment receipt, the cash/bank is debited
            balance: currentBalance,
        });
    }

    return { entries, openingBalance };
}


export async function getCustomerLedgerData({ customerId, from, to }: { customerId: string, from: string, to: string }): Promise<{ entries: LedgerEntry[], openingBalance: number }> {
    return getEntityLedgerData(customerId, 'customer', from, to);
}

export async function getVendorLedgerData({ vendorId, from, to }: { vendorId: string, from: string, to: string }): Promise<{ entries: LedgerEntry[], openingBalance: number }> {
    return getEntityLedgerData(vendorId, 'vendor', from, to);
}

export async function getProjectSummaryData({ from, to }: { from: string, to: string }): Promise<ProjectSummaryData> {
    const [projects, tasks, issues, despatches, expenses] = await Promise.all([
        getProjects(),
        getTasks(),
        getIssues(),
        getDespatches(),
        getExpenses()
    ]);
    
    const startDate = startOfDay(parseISO(from));
    const endDate = endOfDay(parseISO(to));

    // Filter projects that are active within the date range
    const relevantProjects = projects.filter(p => {
        const projectStart = parseISO(p.startDate);
        const projectEnd = parseISO(p.endDate);
        return (projectStart <= endDate && projectEnd >= startDate);
    });
    
    return relevantProjects.map(project => {
        const projectTasks = tasks.filter(t => t.projectId === project.id);
        const taskIds = new Set(projectTasks.map(t => t.id));
        
        const projectIssues = issues.filter(i => taskIds.has(i.taskId));
        const openIssuesCount = projectIssues.filter(i => i.status === 'open').length;

        const projectDespatches = despatches.filter(d => taskIds.has(d.taskId) && isWithinInterval(parseISO(d.despatchDate), { start: startDate, end: endDate }));
        const projectExpenses = expenses.filter(e => e.taskId && taskIds.has(e.taskId) && isWithinInterval(parseISO(e.date), { start: startDate, end: endDate }));

        const actualMaterialCost = projectDespatches.reduce((sum, d) => sum + d.totalCost, 0);
        const actualExpenseCost = projectExpenses.reduce((sum, e) => sum + e.amount, 0);
        
        // Note: Labor cost is more complex and might require payroll data. This is a simplification.
        const actualCost = actualMaterialCost + actualExpenseCost;
        
        const totalBudget = projectTasks.reduce((sum, t) => sum + (t.budget || 0), 0);
        
        const totalCompletion = projectTasks.reduce((sum, t) => sum + (t.completionPercentage || 0), 0);
        const overallProgress = projectTasks.length > 0 ? totalCompletion / projectTasks.length : 0;
        
        return {
            id: project.id,
            title: project.title,
            customer: project.customer,
            status: project.status,
            budget: totalBudget,
            actualCost: actualCost,
            variance: totalBudget - actualCost,
            completionPercentage: overallProgress,
            taskCount: projectTasks.length,
            issueCount: openIssuesCount,
        };
    });
}
