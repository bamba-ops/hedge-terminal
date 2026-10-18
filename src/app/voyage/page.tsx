import TripCalculatorView from '@/components/TripCalculatorView';
import DashboardHeader from '@/components/DashboardHeader';
import { getTripData } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Travel Fund | Syndicate Capital Netting Terminal',
  description: 'Syndicate Capital 50% credit settlement engine & travel expense ledger',
};

export default async function VoyagePage() {
  const tripData = await getTripData();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-[#08090c] dark:text-zinc-100">
      <DashboardHeader currentPage="voyage" />
      <div className="mx-auto max-w-[1680px] px-3 py-4 sm:px-5 sm:py-5 lg:px-8">
        <TripCalculatorView initialData={tripData} />
      </div>
    </div>
  );
}
