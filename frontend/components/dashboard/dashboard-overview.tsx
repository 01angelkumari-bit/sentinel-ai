import { DashboardCharts } from "@/components/dashboard/dashboard-charts";
import { DataSourceCoverage } from "@/components/dashboard/data-source-coverage";
import { MetricCard } from "@/components/dashboard/metric-card";
import type { DashboardSummary } from "@/components/dashboard/types";

const compactCurrency = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);

export function DashboardOverview({ summary }: { summary: DashboardSummary }) {
  const margin = summary.profit !== null && summary.revenue
    ? Math.round(summary.profit / summary.revenue * 100)
    : null;
  const revenueTrend = summary.revenue_overview.map(item => item.value);
  const hasEmployees = summary.source_counts.employees > 0;
  const hasSupport = summary.source_counts.support > 0;
  const hasFinance = summary.source_counts.finance > 0;

  return (
    <div className="p-3 sm:p-4">
      <div className="mx-auto max-w-[1600px]">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard label="Total Revenue" value={compactCurrency(summary.revenue)}
            detail="Across imported periods" icon="revenue" color="#22c55e" trend={revenueTrend} />
          <MetricCard label="Gross Profit"
            value={summary.profit === null ? "Unavailable" : compactCurrency(summary.profit)}
            detail={summary.profit === null ? "Product costs not provided" : margin === null ? "No revenue" : `${margin}% margin`}
            icon="profit" color="#8b5cf6" />
          <MetricCard label="Active Employees" value={hasEmployees ? summary.employees.toLocaleString() : "—"}
            detail={hasEmployees ? "Active records" : "No employee records"} icon="employees" color="#3b82f6" />
          <MetricCard label="Open Support Tickets" value={hasSupport ? summary.open_tickets.toLocaleString() : "—"}
            detail={hasSupport ? "Open or pending" : "No support records"} icon="support" color="#f59e0b" />
          <MetricCard label="Cash Balance" value={hasFinance ? compactCurrency(summary.cash_balance) : "—"}
            detail={hasFinance ? "Net recorded transactions" : "No finance records"} icon="cash" color="#84cc16" />
        </div>
        <DashboardCharts data={summary} />
        <DataSourceCoverage counts={summary.source_counts} />
        <footer className="mt-3 flex flex-col justify-between gap-2 border-t border-slate-800/70 py-4 text-[10px] text-slate-600 sm:flex-row">
          <span>Sentinel AI · Executive intelligence command center</span>
          <span>Organization-private data workspace</span>
        </footer>
      </div>
    </div>
  );
}
