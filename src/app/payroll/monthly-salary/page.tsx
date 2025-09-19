

import { MonthlySalaryList } from "@/components/payroll/monthly-salary-list";

export default async function MonthlySalaryPage() {
    // Data fetching and processing will be done on the client side in this component
    // to allow for interactive month selection.
  return (
    <MonthlySalaryList />
  );
}
