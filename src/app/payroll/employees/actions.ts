
'use server';

import { z } from 'zod';
import { getEmployees, createEmployee as createDbEmployee, updateEmployee as updateDbEmployee, deleteEmployee as deleteDbEmployee } from '@/lib/db';
import { revalidatePath } from 'next/cache';

const employeeSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(1, 'Phone number is required'),
  positionId: z.string().min(1, 'Position is required'),
  hireDate: z.string().refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
});

export type EmployeeFormState = {
  message: string;
  errors?: {
    id?: string[];
    name?: string[];
    email?: string[];
    phone?: string[];
    positionId?: string[];
    hireDate?: string[];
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
    email: formData.get('email'),
    phone: formData.get('phone'),
    positionId: formData.get('positionId'),
    hireDate: formData.get('hireDate'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create employee.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
     const employees = await getEmployees();
     const emailExists = employees.some(u => u.email === validatedFields.data.email);
     if (emailExists) {
        return { message: 'Failed to create employee. Email already exists.' };
     }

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
        email: formData.get('email'),
        phone: formData.get('phone'),
        positionId: formData.get('positionId'),
        hireDate: formData.get('hireDate'),
    });

    if (!validatedFields.success) {
        return {
            message: 'Failed to update employee.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const employees = await getEmployees();
        const existingEmployee = employees.find(u => u.id === validatedFields.data.id);
        if (!existingEmployee) {
            return { message: 'Employee not found.' };
        }

        if (validatedFields.data.email !== existingEmployee.email) {
            const emailExists = employees.some(u => u.email === validatedFields.data.email);
            if (emailExists) {
                return { message: 'Failed to update employee. Email already exists.' };
            }
        }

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
