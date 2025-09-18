
import { ExpensesList } from "@/components/accounting/expenses-list";
import { getExpenses, getTasks, getProjects, getAccounts, getVendors } from '@/lib/db';
import type { Expense, Task, Project, Account, Vendor } from "@/lib/db";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, TrendingDown } from "lucide-react";

async function fetchData() {
  const [expenses, tasks, projects, accounts, vendors] = await Promise.all([
    getExpenses(),
    getTasks(),
    getProjects(),
    getAccounts(),
    getVendors()
  ]);
  return { expenses, tasks, projects, accounts, vendors };
}

export default async function ExpensesPage() {
  const { expenses, tasks, projects, accounts, vendors } = await fetchData();
  
  const directExpenses = expenses.filter(e => e.type === 'direct');
  const indirectExpenses = expenses.filter(e => e.type === 'indirect');

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Expenses</h1>
      </div>
      <Tabs defaultValue="direct" className="space-y-4">
          <TabsList>
            <TabsTrigger value="direct">
                <TrendingUp className="mr-2 h-4 w-4" />
                Direct Expenses
            </TabsTrigger>
            <TabsTrigger value="indirect">
                <TrendingDown className="mr-2 h-4 w-4" />
                Indirect Expenses
            </TabsTrigger>
          </TabsList>
          <TabsContent value="direct">
             <ExpensesList 
                data={directExpenses} 
                tasks={tasks} 
                projects={projects}
                accounts={accounts}
                vendors={vendors}
                expenseType="direct"
                title="Direct Expenses"
                description="Expenses directly attributable to a specific project or task."
            />
          </TabsContent>
          <TabsContent value="indirect">
             <ExpensesList 
                data={indirectExpenses} 
                tasks={tasks} 
                projects={projects}
                accounts={accounts}
                vendors={vendors}
                expenseType="indirect"
                title="Indirect Expenses"
                description="General business expenses not tied to a specific project."
            />
          </TabsContent>
        </Tabs>
    </main>
  );
}
