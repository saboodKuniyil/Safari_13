
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function PurchaseSummaryPage() {
    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
            <div className="flex items-center justify-between space-y-2">
                <h1 className="text-3xl font-bold tracking-tight font-headline">Purchase Summary Report</h1>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Under Construction</CardTitle>
                    <CardDescription>This report is not yet available.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p>The Purchase Summary report will provide insights into your purchasing activities, including spending by vendor and product category. Check back later for this feature!</p>
                </CardContent>
            </Card>
        </main>
    );
}

    