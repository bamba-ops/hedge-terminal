import HedgeCalculatorView from '@/components/HedgeCalculatorView';
import DashboardHeader from '@/components/DashboardHeader';

export const metadata = {
  title: 'Hedge Engine | Institutional Trading Terminal',
  description: 'Simulateur institutionnel de couverture automatique Futures & CFD pour NQ et Nasdaq 100',
};

export const dynamic = 'force-dynamic';

export default function HedgePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-[#08090c] dark:text-zinc-100">
      <DashboardHeader currentPage="hedge" />
      <main className="mx-auto max-w-[1600px] px-3 py-4 sm:px-5 sm:py-5 lg:px-6 lg:py-6 xl:px-8">
        <HedgeCalculatorView embedded={false} />
      </main>
    </div>
  );
}
