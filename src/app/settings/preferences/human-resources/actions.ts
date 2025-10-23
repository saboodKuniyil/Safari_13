'use server';

import { z } from 'zod';
import { getDepartments, createDepartment as createDbDepartment, deleteDepartment as deleteDbDepartment, getPositions, createPosition as createDbPosition, updatePosition as updateDbPosition, deletePosition as deleteDbPosition, getEmployees } from '@/lib/db';
import { revalidatePath } from 'next/cache';

const departmentSchema = z.object({
  name: z.string().min(1, 'Department name is required'),
});

export type DepartmentFormState = {
  message: string;
  errors?: {
    name?: string[];
  };
};

export async function createDepartment(
  prevState: DepartmentFormState,
  formData: FormData
): Promise<DepartmentFormState> {
  const validatedFields = departmentSchema.safeParse({
    name: formData.get('name'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create department.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { name } = validatedFields.data;

  try {
    const departments = await getDepartments();
    const nameExists = departments.some(d => d.name.toLowerCase() === name.toLowerCase());
    if (nameExists) {
        return { message: 'A department with this name already exists.' };
    }

    await createDbDepartment({ name });
    revalidatePath('/settings/preferences/department');
    return { message: 'Department created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create department.' };
  }
}

export async function deleteDepartment(departmentName: string): Promise<{ message: string }> {
    // In a real app, you might check if the department is in use before deleting
    try {
        await deleteDbDepartment(departmentName);
        revalidatePath('/settings/preferences/department');
        return { message: 'Department deleted successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to delete department.' };
    }
}


const positionSchema = z.object({
  id: z.string(),
  title: z.string().min(1, 'Title is required'),
  department: z.string().min(1, 'Department is required'),
  section: z.enum(['Administration', 'Labour']),
  baseSalary: z.coerce.number().min(0, 'Base salary must be non-negative'),
});

export type PositionFormState = {
  message: string;
  errors?: {
    id?: string[];
    title?: string[];
    department?: string[];
    section?: string[];
    baseSalary?: string[];
  };
};

export async function getNextPositionId(): Promise<string> {
    const positions = await getPositions();
    if (positions.length === 0) {
        return 'POS-001';
    }
    const positionIds = positions.map(u => parseInt(u.id.replace('POS-', ''), 10)).filter(num => !isNaN(num));
    if(positionIds.length === 0) {
      return 'POS-001';
    }
    const lastIdNumber = Math.max(...positionIds);
    return `POS-${(lastIdNumber + 1).toString().padStart(3, '0')}`;
}

export async function createPosition(
  prevState: PositionFormState,
  formData: FormData
): Promise<PositionFormState> {
  const validatedFields = positionSchema.safeParse({
    id: formData.get('id'),
    title: formData.get('title'),
    department: formData.get('department'),
    section: formData.get('section'),
    baseSalary: formData.get('baseSalary'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Failed to create position.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  try {
     const positions = await getPositions();
     const titleExists = positions.some(u => u.title.toLowerCase() === validatedFields.data.title.toLowerCase());
     if (titleExists) {
        return { message: 'Failed to create position. A position with this title already exists.' };
     }

    await createDbPosition(validatedFields.data);

    revalidatePath('/payroll/positions');
    revalidatePath('/settings/preferences/human-resources');
    return { message: 'Position created successfully.' };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Failed to create position.' };
  }
}

export async function updatePosition(
    prevState: PositionFormState,
    formData: FormData
): Promise<PositionFormState> {
    const validatedFields = positionSchema.safeParse({
        id: formData.get('id'),
        title: formData.get('title'),
        department: formData.get('department'),
        section: formData.get('section'),
        baseSalary: formData.get('baseSalary'),
    });

    if (!validatedFields.success) {
        return {
            message: 'Failed to update position.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const positions = await getPositions();
        const existingPosition = positions.find(u => u.id === validatedFields.data.id);
        if (!existingPosition) {
            return { message: 'Position not found.' };
        }

        if (validatedFields.data.title !== existingPosition.title) {
            const titleExists = positions.some(u => u.title.toLowerCase() === validatedFields.data.title.toLowerCase());
            if (titleExists) {
                return { message: 'Failed to update position. A position with this title already exists.' };
            }
        }

        await updateDbPosition(validatedFields.data);
        revalidatePath('/payroll/positions');
        revalidatePath('/settings/preferences/human-resources');
        return { message: 'Position updated successfully.' };
    } catch (error) {
        console.error('Database Error:', error);
        return { message: 'Failed to update position.' };
    }
}

export async function deletePositionAction(positionId: string): Promise<{ message: string }> {
    try {
        const employees = await getEmployees();
        const isPositionInUse = employees.some(emp => emp.positionId === positionId);
        if (isPositionInUse) {
            return { message: 'Failed to delete position. It is currently assigned to one or more employees.'}
        }
        await deleteDbPosition(positionId);
        revalidatePath('/payroll/positions');
        revalidatePath('/settings/preferences/human-resources');
        return { message: 'Position deleted successfully.' };
    } catch (error: any) {
        console.error('Database Error:', error);
        return { message: 'Failed to delete position.' };
    }
}
