

'use server';

import { getAttendance, getEmployees, getPositions, getWorkHoursPreferences } from '@/lib/db';
import { startOfMonth, endOfMonth, getDaysInMonth, eachDayOfInterval, format, isSameDay } from 'date-fns';

export async function getMonthlySalaryData(year: number, month: number) {
    const startDate = startOfMonth(new Date(year, month));
    const endDate = endOfMonth(new Date(year, month));

    const [allAttendance, employees, positions, workSchedules] = await Promise.all([
        getAttendance(),
        getEmployees(),
        getPositions(),
        getWorkHoursPreferences()
    ]);
    
    // Filter attendance for the selected month
    const monthlyAttendance = allAttendance.filter(a => {
        const recordDate = new Date(a.date);
        return recordDate >= startDate && recordDate <= endDate;
    });
    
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
        
        // Overtime rate is often higher, e.g., 1.5x. This logic can be more complex.
        // For simplicity, we'll calculate hourly rate and then overtime.
        const hourlyRate = schedule.dailyWorkingHours > 0 ? perDaySalary / schedule.dailyWorkingHours : 0;
        const overtimeRate = hourlyRate * 1.5; // Assuming 1.5x for overtime
        const overtimePay = totalOvertimeHours * overtimeRate;

        const earnedBaseSalary = daysWorked * perDaySalary;
        const grossSalary = earnedBaseSalary + (employee.allowances || 0) + overtimePay;
        const totalDeductions = employee.otherDeductions || 0;
        const netSalary = grossSalary - totalDeductions;
        
        return {
            employeeId: employee.id,
            employeeName: employee.name,
            position: position.title,
            workingDays: workingDaysInMonth,
            daysWorked,
            daysOnLeave,
            totalOvertimeHours: totalOvertimeHours.toFixed(2),
            baseSalary,
            earnedBaseSalary,
            allowances: employee.allowances || 0,
            overtimePay,
            grossSalary,
            deductions: totalDeductions,
            netSalary,
        };
    });
    
    return salaryData;
}
