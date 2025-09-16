
import { ExpensesList } from "@/components/accounting/expenses-list";
import { getExpenses, getTasks, getProjects } from '@/lib/db';
import type { Expense, Task, Project } from "@/lib/db";

async function fetchData() {
  const [expenses, tasks, projects] = await Promise.all([
    getExpenses(),
    getTasks(),
    getProjects()
  ]);
  return { expenses, tasks, projects };
}

export default async function ExpensesPage() {
  const { expenses, tasks, projects } = await fetchData();

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Other Expenses</h1>
      </div>
      <ExpensesList data={expenses} tasks={tasks} projects={projects} />
    </main>
  );
}
