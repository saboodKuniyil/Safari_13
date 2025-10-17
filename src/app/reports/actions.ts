

'use server';

import { getAccounts, getJournals, getCustomers, getVendors, getProjects, getTasks, getDespatches, getExpenses, getIssues, getAppSettings, getProducts } from '@/lib/db';
import { parseISO, isWithinInterval, startOfDay, endOfDay, format, subDays, isToday } from 'date-fns';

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
    directExpenses: ReportLineItem[];
    totalDirectExpenses: number;
    grossProfit: number;
    expenses: ReportLineItem[];
    totalExpenses: number;
    netIncome: number;
    openingStock: number;
    closingStock: number;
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
                if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Bank', 'Cash', 'Inventory'].includes(account.type)) {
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

    // Get balances for Opening and Closing Stock
    const toDate = parseISO(to);
    const yesterday = subDays(parseISO(from), 1);
    const openingBalances = await calculateBalancesAsOf(format(yesterday, 'yyyy-MM-dd'));
    
    let closingStock = 0;
    if (isToday(toDate)) {
        // If the report is for today, get the live stock value
        const products = await getProducts();
        closingStock = products.reduce((total, product) => total + (product.stock * product.purchasePrice), 0);
    } else {
        const closingBalances = await calculateBalancesAsOf(to);
        const inventoryAccount = accounts.find(a => a.type === 'Inventory');
        closingStock = inventoryAccount ? closingBalances[inventoryAccount.id] || 0 : 0;
    }

    const inventoryAccount = accounts.find(a => a.type === 'Inventory');
    const openingStock = inventoryAccount ? openingBalances[inventoryAccount.id] || 0 : 0;
    

    const data: ProfitAndLossData = {
        revenues: [], totalRevenue: 0,
        costOfGoodsSold: [], totalCostOfGoodsSold: 0,
        directExpenses: [], totalDirectExpenses: 0,
        grossProfit: 0,
        expenses: [], totalExpenses: 0,
        netIncome: 0,
        openingStock: openingStock,
        closingStock: closingStock,
    };

    accounts.forEach(acc => {
        const balance = periodBalances[acc.id] || 0;
        if (balance === 0) return;

        if (acc.type === 'Income' || acc.type === 'Indirect income') {
            data.revenues.push({ accountId: acc.id, accountName: acc.name, balance });
            data.totalRevenue += balance;
        } else if (acc.type === 'Cost of Goods Sold') {
            // Separate different types of COGS
            if (acc.name.toLowerCase().includes('labor') || acc.name.toLowerCase().includes('expense')) {
                data.directExpenses.push({ accountId: acc.id, accountName: acc.name, balance });
                data.totalDirectExpenses += balance;
            } else {
                data.costOfGoodsSold.push({ accountId: acc.id, accountName: acc.name, balance });
                data.totalCostOfGoodsSold += balance;
            }
        } else if (acc.type === 'Expense') {
            data.expenses.push({ accountId: acc.id, accountName: acc.name, balance });
            data.totalExpenses += balance;
        }
    });

    const cogsTotal = data.openingStock + data.totalCostOfGoodsSold - data.closingStock;
    data.grossProfit = data.totalRevenue - (cogsTotal + data.totalDirectExpenses);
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
                // Asset, Expense, and COGS accounts have a normal debit balance
                 if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Bank', 'Cash', 'Inventory'].includes(account.type)) {
                    balances[account.id] += debit - credit;
                } else { // Liability, Equity, and Income accounts have a normal credit balance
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
    const journals = await getJournals();
    const asOfDate = endOfDay(parseISO(asOf));
    
    // Find the start of the financial year (assuming calendar year for now)
    const yearStart = startOfDay(new Date(asOfDate.getFullYear(), 0, 1));
    const yearStartDateString = format(yearStart, 'yyyy-MM-dd');
    const asOfDateString = format(asOfDate, 'yyyy-MM-dd');

    const pnlForYear = await getProfitAndLossData({ from: yearStartDateString, to: asOfDateString });

    const data: BalanceSheetData = {
        assets: { current: [], fixed: [], total: 0 },
        liabilities: { current: [], longTerm: [], total: 0 },
        equity: { items: [], total: 0 },
        totalLiabilitiesAndEquity: 0
    };

    accounts.forEach(acc => {
        const balance = balances[acc.id] || 0;
        
        switch (acc.type) {
            case 'Current Assets': 
            case 'Bank':
            case 'Cash':
            case 'Inventory':
                if (balance !== 0) data.assets.current.push({ accountId: acc.id, accountName: acc.name, balance }); 
                break;
            case 'Fixed Assets': 
                if (balance !== 0) data.assets.fixed.push({ accountId: acc.id, accountName: acc.name, balance }); 
                break;
            case 'Current Liability': 
                if (balance !== 0) data.liabilities.current.push({ accountId: acc.id, accountName: acc.name, balance }); 
                break;
            case 'Long term liabilities': 
                if (balance !== 0) data.liabilities.longTerm.push({ accountId: acc.id, accountName: acc.name, balance }); 
                break;
            case 'Equity': 
                if (balance !== 0) data.equity.items.push({ accountId: acc.id, accountName: acc.name, balance }); 
                break;
        }
    });

    data.assets.total = data.assets.current.reduce((s, i) => s + i.balance, 0) + data.assets.fixed.reduce((s, i) => s + i.balance, 0);
    data.liabilities.total = data.liabilities.current.reduce((s, i) => s + i.balance, 0) + data.liabilities.longTerm.reduce((s, i) => s + i.balance, 0);
    
    // Add current year's net income to Retained Earnings for a correct balance sheet.
    const retainedEarningsIndex = data.equity.items.findIndex(item => item.accountName.toLowerCase().includes('retained earnings'));
    if (retainedEarningsIndex !== -1) {
        data.equity.items[retainedEarningsIndex].balance += pnlForYear.netIncome;
    } else {
        data.equity.items.push({ accountId: 'retained-earnings-current', accountName: "Current Year's Earnings", balance: pnlForYear.netIncome });
    }

    data.equity.total = data.equity.items.reduce((s, i) => s + i.balance, 0);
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

        if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Bank', 'Cash', 'Inventory'].includes(acc.type)) {
            // For debit-normal accounts, a positive balance is a debit balance
            if (balance >= 0) {
              debit = balance;
            } else {
              credit = -balance;
            }
        } else {
            // For credit-normal accounts, a positive balance is a credit balance
            if (balance >= 0) {
              credit = balance;
            } else {
              debit = -balance;
            }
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
    
    const isDebitNormal = ['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold', 'Bank', 'Cash', 'Inventory'].includes(targetAccount.type);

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
    const allAccounts = await getAccounts();
    const settings = await getAppSettings();

    const arAccountId = settings.accountingSettings?.defaultAccountsReceivableId || 'CU-ASS-1002';
    const apAccountId = settings.accountingSettings?.defaultAccountsPayableId || 'CU-LIA-2001';

    let relevantAccountId: string;
    let entityIdKey: string;

    if (entityType === 'customer') {
        relevantAccountId = arAccountId;
        entityIdKey = `(customerId: ${entityId})`;
    } else {
        relevantAccountId = apAccountId;
        entityIdKey = `(vendorId: ${entityId})`;
    }
    
    const startDate = startOfDay(parseISO(from));
    const endDate = endOfDay(parseISO(to));
    
    // Customers (A/R) are assets (debit normal), Vendors (A/P) are liabilities (credit normal).
    const isDebitNormal = entityType === 'customer'; 

    const entityJournals = allJournals.filter(j => j.notes?.includes(entityIdKey));

    let openingBalance = 0;
    const priorJournals = entityJournals.filter(j => {
        const journalDate = parseISO(j.date);
        return journalDate < startDate;
    });
    
    for (const journal of priorJournals) {
       for (const entry of journal.entries) {
            if(entry.accountId === relevantAccountId) {
                const debit = entry.debit || 0;
                const credit = entry.credit || 0;
                openingBalance += isDebitNormal ? (debit - credit) : (credit - debit);
            }
        }
    }
    
    const periodJournals = entityJournals.filter(j => {
        const journalDate = parseISO(j.date);
        return isWithinInterval(journalDate, { start: startDate, end: endDate });
    }).sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    const entries: LedgerEntry[] = [];
    let currentBalance = openingBalance;

    for (const journal of periodJournals) {
        // Find the net effect on the relevant A/R or A/P account in this journal
        let netChange = 0;
        let debitEntry = 0;
        let creditEntry = 0;
        for (const entry of journal.entries) {
            if (entry.accountId === relevantAccountId) {
                const debit = entry.debit || 0;
                const credit = entry.credit || 0;
                debitEntry += debit;
                creditEntry += credit;
                netChange += isDebitNormal ? (debit - credit) : (credit - debit);
            }
        }
        
        // If there was any change, create a ledger entry
        if (netChange !== 0) {
            currentBalance += netChange;
            entries.push({
                date: journal.date,
                narration: journal.notes,
                debit: debitEntry || undefined,
                credit: creditEntry || undefined,
                balance: currentBalance,
            });
        }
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

        const projectDespatches = despatches.filter(d => d.taskId && taskIds.has(d.taskId) && isWithinInterval(parseISO(d.despatchDate), { start: startDate, end: endDate }));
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
