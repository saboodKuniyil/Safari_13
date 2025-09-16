

'use server';

import { z } from 'zod';
import { getEmployees, createEmployee as createDbEmployee, updateEmployee as updateDbEmployee, deleteEmployee as deleteDbEmployee } from '@/lib/db';
import { revalidatePath } from 'next/cache';

const employeeSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required'),
  phone: z.string().min(1, 'Phone number is required'),
  positionId: z.string().min(1, 'Position is required'),
  hireDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  workScheduleId: z.string().min(1, 'Work schedule is required'),
  baseSalary: z.coerce.number().min(0, 'Base salary must be non-negative'),
  allowances: z.coerce.number().min(0, 'Allowances must be non-negative'),
  otherDeductions: z.coerce.number().min(0, 'Other deductions must be non-negative'),
});

export type EmployeeFormState = {
  message: string;
  errors?: {
    id?: string[];
    name?: string[];
    phone?: string[];
    positionId?: string[];
    hireDate?: string[];
    workScheduleId?: string[];
    baseSalary?: string[];
    allowances?: string[];
    otherDeductions?: string[];
  };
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
  const validatedFields = employeeSchema.safeParse({
    id: formData.get('id'),
    name: formData.get('name'),
    phone: formData.get('phone'),
    positionId: formData.get('positionId'),
    hireDate: formData.get('hireDate'),
    workScheduleId: formData.get('workScheduleId'),
    baseSalary: formData.get('baseSalary'),
    allowances: formData.get('allowances'),
    otherDeductions: formData.get('otherDeductions'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create employee.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
    await createDbEmployee(validatedFields.data);

    revalidatePath('/payroll/employees');
    return { message: 'Employee created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create employee.' };
  }
}

export async function updateEmployee(
    prevState: EmployeeFormState,
    formData: FormData
): Promise<EmployeeFormState> {
    const validatedFields = employeeSchema.safeParse({
        id: formData.get('id'),
        name: formData.get('name'),
        phone: formData.get('phone'),
        positionId: formData.get('positionId'),
        hireDate: formData.get('hireDate'),
        workScheduleId: formData.get('workScheduleId'),
        baseSalary: formData.get('baseSalary'),
        allowances: formData.get('allowances'),
        otherDeductions: formData.get('otherDeductions'),
    });

    if (!validatedFields.success) {
        return {
            message: 'Failed to update employee.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        await updateDbEmployee(validatedFields.data);
        revalidatePath('/payroll/employees');
        return { message: 'Employee updated successfully.' };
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
