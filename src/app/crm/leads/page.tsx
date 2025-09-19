
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default async function LeadsPage() {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Leads</CardTitle>
                <CardDescription>Manage your sales leads.</CardDescription>
            </CardHeader>
            <CardContent>
                <p>Leads management functionality will be implemented here.</p>
            </CardContent>
        </Card>
    );
}
