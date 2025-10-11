

'use server';

import { z } from 'zod';
import { getEmployees, createEmployee as createDbEmployee, updateEmployee as updateDbEmployee, deleteEmployee as deleteDbEmployee } from '@/lib/db';
import { revalidatePath } from 'next/cache';

const employeeSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required'),
  phone: z.string().min(1, 'Phone number is required'),
  email: z.string().email('Invalid email address').optional(),
  gender: z.enum(['male', 'female', 'other']),
  dateOfBirth: z.string().optional(),
  address: z.string().optional(),
  positionId: z.string().min(1, 'Position is required'),
  department: z.string().min(1, 'Department is required'),
  hireDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  workScheduleId: z.string().min(1, 'Work schedule is required'),
  baseSalary: z.coerce.number().min(0, 'Base salary must be non-negative'),
  allowances: z.coerce.number().min(0, 'Allowances must be non-negative'),
  otherDeductions: z.coerce.number().min(0, 'Other deductions must be non-negative'),
});

export type EmployeeFormState = {
  message: string;
  errors?: z.ZodIssue[];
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
  // A default is needed for fields not in the simplified form
  const data = {
    ...Object.fromEntries(formData),
    gender: 'other',
    address: '',
    workScheduleId: 'whp-default',
    baseSalary: 0,
    allowances: 0,
    otherDeductions: 0,
  }
  const validatedFields = employeeSchema.safeParse(data);

  if (!validatedFields.success) {
    return {
      message: 'Failed to create employee.',
      errors: validatedFields.error.issues,
    };
  }

  try {
    const existingEmployees = await getEmployees();
    if(validatedFields.data.email && existingEmployees.some(e => e.email === validatedFields.data.email)) {
        return { message: 'An employee with this email already exists.' };
    }
    
    // Find the first position in the selected department to assign by default
    const { getPositions } = await import('@/lib/db');
    const positions = await getPositions();
    const positionInDepartment = positions.find(p => p.department === validatedFields.data.department);
    
    if (!positionInDepartment) {
        return { message: `No positions found for the "${validatedFields.data.department}" department. Please create a position first.` };
    }

    await createDbEmployee({
        ...validatedFields.data,
        positionId: positionInDepartment.id, // Assign default position
    });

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
    const validatedFields = employeeSchema.safeParse(Object.fromEntries(formData));

    if (!validatedFields.success) {
        return {
            message: 'Failed to update employee.',
            errors: validatedFields.error.issues,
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
