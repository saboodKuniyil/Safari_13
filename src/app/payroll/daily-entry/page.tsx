
import { getEmployees, getPositions, getProjects, getTasks, getAttendanceByDate, getWorkHoursPreferences } from '@/lib/db';
import type { Employee, Position, Project, Task, Attendance, WorkHoursSettings } from '@/lib/db';
import { DailyAttendanceForm } from '@/components/payroll/daily-attendance-form';
import { format } from 'date-fns';

async function getData() {
    const today = format(new Date(), 'yyyy-MM-dd');
    const [employees, positions, projects, tasks, attendance, workSchedules] = await Promise.all([
        getEmployees(),
        getPositions(),
        getProjects(),
        getTasks(),
        getAttendanceByDate(today),
        getWorkHoursPreferences()
    ]);

    const labourPositions = positions.filter(p => p.section === 'Labour').map(p => p.id);
    const labourEmployees = employees.filter(e => labourPositions.includes(e.positionId));

    return { labourEmployees, projects, tasks, attendanceForToday: attendance, workSchedules };
}

export default async function DailyPayrollEntryPage() {
    const { labourEmployees, projects, tasks, attendanceForToday, workSchedules } = await getData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Daily Attendance Entry (Labour)</h1>
      </div>
      <DailyAttendanceForm 
        labourers={labourEmployees} 
        projects={projects} 
        tasks={tasks}
        initialAttendance={attendanceForToday}
        workSchedules={workSchedules}
      />
    </main>
  );
}

    
