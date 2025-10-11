

'use server';

import { z } from 'zod';
import { getEmployees, createEmployee as createDbEmployee, updateEmployee as updateDbEmployee, deleteEmployee as deleteDbEmployee } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import type { Employee } from '@/lib/db';

const employeeSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required'),
  phone: z.string().optional(),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  gender: z.enum(['male', 'female', 'other']).optional(),
  dateOfBirth: z.string().optional(),
  address: z.string().optional(),
  positionId: z.string().min(1, 'Position is required'),
  department: z.string().optional(),
  hireDate: z.string().optional(),
  workScheduleId: z.string().optional(),
  baseSalary: z.coerce.number().optional(),
  allowances: z.coerce.number().optional(),
  otherDeductions: z.coerce.number().optional(),
});

export type EmployeeFormState = {
  message: string;
  errors?: z.ZodIssue[];
  employee?: Employee;
};

export async function getNextEmployeeId(): Promise<string> {
    const employees = await getEmployees();
    if (employees.length === 0) {
        return 'EMP-001';
    }
    const employeeIds = employees.map(u => parseInt(u.id.replace('EMP-', ''), 10)).filter(num => !isNaN(num));
    if(employeeIds.length === 0) {
      return 'EMP-001';
    }
    const lastIdNumber = Math.max(...employeeIds);
    return `EMP-${(lastIdNumber + 1).toString().padStart(3, '0')}`;
}

export async function createEmployee(
  prevState: EmployeeFormState,
  formData: FormData
): Promise<EmployeeFormState> {
  const validatedFields = employeeSchema.safeParse(Object.fromEntries(formData));

  if (!validatedFields.success) {
    return {
      message: 'Failed to create employee.',
      errors: validatedFields.error.issues,
    };
  }

  try {
    const existingEmployees = await getEmployees();
    if(validatedFields.data.email && validatedFields.data.email.length > 0 && existingEmployees.some(e => e.email === validatedFields.data.email)) {
        return { message: 'An employee with this email already exists.' };
    }
    
    const newEmployee = {
      ...validatedFields.data,
      phone: validatedFields.data.phone ?? '',
      gender: validatedFields.data.gender ?? 'other',
      department: validatedFields.data.department ?? '',
      hireDate: validatedFields.data.hireDate ?? new Date().toISOString(),
      workScheduleId: validatedFields.data.workScheduleId ?? '',
      baseSalary: validatedFields.data.baseSalary ?? 0,
      allowances: validatedFields.data.allowances ?? 0,
      otherDeductions: validatedFields.data.otherDeductions ?? 0,
    };
    await createDbEmployee(newEmployee);

    revalidatePath('/payroll/employees');
    return { message: 'Employee created successfully.', employee: newEmployee };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create employee.' };
  }
}

export async function updateEmployee(
    prevState: EmployeeFormState,
    formData: FormData
): Promise<EmployeeFormState> {
    const validatedFields = employeeSchema.safeParse(Object.fromEntries(formData));

    if (!validatedFields.success) {
        return {
            message: 'Failed to update employee.',
            errors: validatedFields.error.issues,
        };
    }

    try {
        const updatedEmployee = { 
            ...validatedFields.data,
            phone: validatedFields.data.phone ?? '',
            gender: validatedFields.data.gender ?? 'other',
            department: validatedFields.data.department ?? '',
            hireDate: validatedFields.data.hireDate ?? new Date().toISOString(),
            workScheduleId: validatedFields.data.workScheduleId ?? '',
            baseSalary: validatedFields.data.baseSalary ?? 0,
            allowances: validatedFields.data.allowances ?? 0,
            otherDeductions: validatedFields.data.otherDeductions ?? 0,
        };
        await updateDbEmployee(updatedEmployee);
        revalidatePath('/payroll/employees');
        return { message: 'Employee updated successfully.', employee: updatedEmployee };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to update employee.' };
    }
}

export async function deleteEmployeeAction(employeeId: string): Promise<{ message: string }> {
    try {
        await deleteDbEmployee(employeeId);
        revalidatePath('/payroll/employees');
        return { message: 'Employee deleted successfully.' };
    } catch (error: any) {
        console.error('Database Error:', error);
        return { message: 'Failed to delete employee.' };
    }
}





