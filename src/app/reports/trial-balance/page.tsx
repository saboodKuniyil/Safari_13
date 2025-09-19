
import { TrialBalance } from '@/components/reports/trial-balance';
import { getTrialBalanceData } from '@/app/reports/actions';

export default async function TrialBalancePage() {
  const data = await getTrialBalanceData({ asOf: new Date().toISOString() });
  
  return <TrialBalance initialData={data} />;
}
