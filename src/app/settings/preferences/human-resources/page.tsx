import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

export default function HumanResourcesPreferencesPage() {
  return (
    <Card>
      <CardHeader>
          <CardTitle>Human Resources Preferences</CardTitle>
          <CardDescription>Manage settings related to HR, employees, and payroll.</CardDescription>
      </CardHeader>
      <CardContent>
          <p>HR preferences will be managed here.</p>
      </CardContent>
    </Card>
  );
}
