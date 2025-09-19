
import { ProfitAndLoss } from '@/components/reports/profit-and-loss';
import { getProfitAndLossData } from '@/app/reports/actions';
import { startOfYear, endOfYear } from 'date-fns';

export default async function ProfitAndLossPage() {
  const today = new Date();
  const data = await getProfitAndLossData({ 
    from: startOfYear(today).toISOString(), 
    to: endOfYear(today).toISOString() 
  });
  
  return <ProfitAndLoss initialData={data} />;
}
