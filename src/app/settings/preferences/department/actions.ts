
'use server';

import { z } from 'zod';
import { getDepartments, createDepartment as createDbDepartment, deleteDepartment as deleteDbDepartment } from '@/lib/db';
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
