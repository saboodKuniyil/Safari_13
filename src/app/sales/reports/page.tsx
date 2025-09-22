
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default async function SalesReportsPage() {

  return (
    <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
        <Card>
            <CardHeader>
                <CardTitle>Sales Reports</CardTitle>
                <CardDescription>Analyze your sales performance.</CardDescription>
            </CardHeader>
            <CardContent>
                <p>Sales reports and analytics will be displayed here.</p>
            </CardContent>
        </Card>
    </main>
  );
}
