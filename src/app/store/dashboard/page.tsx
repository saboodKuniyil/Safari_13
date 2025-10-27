
import { redirect } from 'next/navigation';

export default function StoreDashboardPage() {
  redirect('/store?tab=dashboard');
}
