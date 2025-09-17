

export type AttendanceEntry = {
    projectId: string;
    taskId: string;
    hours: number;
};

export type Attendance = {
    id: string; // e.g., 'ATT-2024-08-01-EMP-001'
    date: string; // YYYY-MM-DD
    employeeId: string;
    startTime: string; // HH:mm
    endTime: string; // HH:mm
    breakHours: number;
    totalHours: number;
    overtimeHours: number;
    entries: AttendanceEntry[];
    onLeave: boolean;
};

    

    