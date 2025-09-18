
import { Card, CardContent } from "@/components/ui/card";

export default function InvoicesPage() {
  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
      <div className="flex items-center justify-between space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-headline">Invoices</h1>
      </div>
       <Card>
        <CardContent className="pt-6">
            <p>Manage your invoices here.</p>
        </CardContent>
      </Card>
    </main>
  );
}
