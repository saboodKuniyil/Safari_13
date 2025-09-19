

'use server';

import { getAttendance, getEmployees, getPositions, getWorkHoursPreferences, getAccounts, createJournal, updateAccountBalance, getAppSettings, getJournals } from '@/lib/db';
import { getNextJournalId } from '@/app/accounting/journals/actions';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, isFuture } from 'date-fns';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { Journal } from '@/lib/db';

export type SalaryData = {
    employeeId: string;
    employeeName: string;
    position: string;
    section: 'Administration' | 'Labour';
    workingDays: number;
    daysWorked: number;
    daysOnLeave: number;
    totalOvertimeHours: number;
    baseSalary: number;
    earnedBaseSalary: number;
    allowances: number;
    overtimePay: number;
    grossSalary: number;
    deductions: number;
    netSalary: number;
    status: 'pending' | 'posted';
};


export async function getMonthlySalaryData(year: number, month: number): Promise<Partial<SalaryData>[]> {
    const startDate = startOfMonth(new Date(year, month));
    const endDate = endOfMonth(new Date(year, month));
    const monthString = format(new Date(year, month), 'yyyy-MM');

    const [allAttendance, employees, positions, workSchedules, journals] = await Promise.all([
        getAttendance(),
        getEmployees(),
        getPositions(),
        getWorkHoursPreferences(),
        getJournals(),
    ]);
    
    // Filter attendance for the selected month
    const monthlyAttendance = allAttendance.filter(a => {
        const recordDate = new Date(a.date);
        return recordDate >= startDate && recordDate <= endDate;
    });

    const postedSalaryJournalNotes = new Set(
        journals
            .filter(j => j.notes?.startsWith(`Salary for ${monthString}`))
            .map(j => j.notes)
    );
    
    const salaryData = employees.map(employee => {
        const position = positions.find(p => p.id === employee.positionId);
        const schedule = workSchedules.find(ws => ws.id === employee.workScheduleId);

        if (!position || !schedule) {
            return {
                employeeId: employee.id,
                employeeName: employee.name,
                error: 'Position or work schedule not found.'
            };
        }
        
        const monthDays = eachDayOfInterval({ start: startDate, end: endDate });
        const weeklyHolidays = schedule.weeklyHolidays.map(day => day.toLowerCase());
        
        const workingDaysInMonth = monthDays.filter(day => {
            const dayName = format(day, 'eeee').toLowerCase();
            return !weeklyHolidays.includes(dayName);
        }).length;

        const employeeAttendance = monthlyAttendance.filter(a => a.employeeId === employee.id);
        
        const daysWorked = employeeAttendance.filter(a => !a.onLeave && a.totalHours > 0).length;
        const daysOnLeave = employeeAttendance.filter(a => a.onLeave).length;
        const totalOvertimeHours = employeeAttendance.reduce((sum, a) => sum + (a.overtimeHours || 0), 0);
        
        const baseSalary = employee.baseSalary || 0;
        const perDaySalary = workingDaysInMonth > 0 ? baseSalary / workingDaysInMonth : 0;
        
        const hourlyRate = schedule.dailyWorkingHours > 0 ? perDaySalary / schedule.dailyWorkingHours : 0;
        const overtimeRate = hourlyRate * 1.5; // Assuming 1.5x for overtime
        const overtimePay = totalOvertimeHours * overtimeRate;

        const earnedBaseSalary = daysWorked * perDaySalary;
        const grossSalary = earnedBaseSalary + (employee.allowances || 0) + overtimePay;
        const totalDeductions = employee.otherDeductions || 0;
        const netSalary = grossSalary - totalDeductions;
        
        const isPosted = postedSalaryJournalNotes.has(`Salary for ${monthString} - ${employee.name} (${employee.id})`);

        return {
            employeeId: employee.id,
            employeeName: employee.name,
            position: position.title,
            section: position.section,
            workingDays: workingDaysInMonth,
            daysWorked,
            daysOnLeave,
            totalOvertimeHours: parseFloat(totalOvertimeHours.toFixed(2)),
            baseSalary,
            earnedBaseSalary: parseFloat(earnedBaseSalary.toFixed(2)),
            allowances: employee.allowances || 0,
            overtimePay: parseFloat(overtimePay.toFixed(2)),
            grossSalary: parseFloat(grossSalary.toFixed(2)),
            deductions: totalDeductions,
            netSalary: parseFloat(netSalary.toFixed(2)),
            status: isPosted ? 'posted' : 'pending',
        };
    });
    
    return salaryData;
}


const salaryDataSchema = z.object({
  employeeId: z.string(),
  employeeName: z.string(),
  section: z.enum(['Administration', 'Labour']),
  earnedBaseSalary: z.number(),
  overtimePay: z.number(),
  allowances: z.number(),
  grossSalary: z.number(),
  deductions: z.number(),
  netSalary: z.number(),
});

const postSalarySchema = z.object({
    salaryData: salaryDataSchema,
    year: z.number(),
    month: z.number(),
});

export async function postSalaryJournalEntry(
  prevState: { message: string, errors?: any },
  formData: FormData
): Promise<{ message: string, errors?: any }> {
    
    const validatedData = postSalarySchema.safeParse({
        salaryData: JSON.parse(formData.get('salaryData') as string),
        year: Number(formData.get('year')),
        month: Number(formData.get('month')),
    });

    if (!validatedData.success) {
        return { message: "Invalid data submitted.", errors: validatedData.error.flatten().fieldErrors };
    }

    const { salaryData, year, month } = validatedData.data;
    const { employeeId, employeeName, section, grossSalary, deductions, netSalary } = salaryData;
    
    const salaryMonthEndDate = endOfMonth(new Date(year, month));
    
    // Condition check: Month must be completed to post salary
    // In a future version, we could add exceptions for end-of-service or long leave.
    if (isFuture(salaryMonthEndDate)) {
        return { message: "Cannot post salary for a future month. Please wait until the month is complete." };
    }

    try {
        const settings = await getAppSettings();
        const accounts = await getAccounts();

        const wagesPayableAccountId = settings.accountingSettings?.defaultWagesPayableId || 'CU-LIA-2002';
        const adminSalaryExpenseId = settings.accountingSettings?.defaultAdminSalaryExpenseId || 'EXP-6002';
        const labourExpenseId = settings.accountingSettings?.defaultLabourExpenseId || 'COGS-5002';
        
        const wagesPayableAccount = accounts.find(a => a.id === wagesPayableAccountId);
        const adminSalaryAccount = accounts.find(a => a.id === adminSalaryExpenseId);
        const labourExpenseAccount = accounts.find(a => a.id === labourExpenseId);

        if (!wagesPayableAccount || !adminSalaryAccount || !labourExpenseAccount) {
            return { message: "Default salary accounts are not configured properly in preferences." };
        }

        const debitAccountId = section === 'Administration' ? adminSalaryExpenseId : labourExpenseId;

        const journalId = await getNextJournalId();
        const journalDate = format(salaryMonthEndDate, 'yyyy-MM-dd');
        const monthString = format(salaryMonthEndDate, 'yyyy-MM');

        const journalEntries = [
            { accountId: debitAccountId, debit: grossSalary },
            { accountId: wagesPayableAccountId, credit: netSalary },
        ];

        // This assumes deductions are paid out to another party, reducing cash.
        // A more complex system might credit a specific "Deductions Payable" liability account.
        if (deductions > 0) {
            // For simplicity, we are not creating a separate credit for deductions.
            // It's assumed the netSalary is what's payable, and grossSalary is the expense.
            // The difference (deductions) would be handled in a separate payment process.
        }

        const newJournal: Journal = {
            id: journalId,
            date: journalDate,
            notes: `Salary for ${monthString} - ${employeeName} (${employeeId})`,
            entries: journalEntries,
            type: 'payroll'
        };
        await createJournal(newJournal);
        
        // Update account balances
        for (const entry of journalEntries) {
            const account = accounts.find(a => a.id === entry.accountId);
            if(account) {
                const debit = entry.debit || 0;
                const credit = entry.credit || 0;
                let newBalance = account.balance;
                 if (['Fixed Assets', 'Current Assets', 'Expense', 'Cost of Goods Sold'].includes(account.type)) {
                    newBalance += debit - credit;
                } else { // Liabilities, Equity, Income
                    newBalance += credit - debit;
                }
                await updateAccountBalance(account.id, newBalance);
            }
        }
        
        revalidatePath('/payroll/monthly-salary');
        revalidatePath('/accounting/journals');
        revalidatePath('/accounting/chart-of-accounts');
        
        return { message: `Salary for ${employeeName} posted successfully.` };

    } catch (error) {
        console.error("Salary posting error:", error);
        return { message: "Failed to post salary journal entry." };
    }
}
