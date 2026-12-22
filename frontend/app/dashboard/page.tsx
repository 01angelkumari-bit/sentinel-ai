import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CalendarDays, Sparkles } from "lucide-react";
import { ClassicDashboardActions } from "@/components/dashboard/classic-dashboard-actions";
import type { DashboardSummary } from "@/components/dashboard/types";
import { SignOutButton } from "./sign-out-button";
import { SentinelAIChat } from "@/components/sentinel-ai-chat";
import { DashboardProvider } from "@/components/dashboard/dashboard-provider";
import { AdvisorActions, DashboardModals, MobileMenuButton, SidebarNavigation } from "@/components/dashboard/dashboard-interactions";


export default async function Dashboard() {
  const token=(await cookies()).get("sentinel_access_token")?.value;
  if (!token) redirect("/login?expired=1");
  const apiUrl=process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? (process.env.NODE_ENV === "production" ? "https://sentinel-bi-01angelkumari-api.onrender.com/api/v1" : "http://localhost:8000/api/v1");
  const headers: Record<string,string>={Authorization:`Bearer ${token}`};
  const [userResponse,datasetResponse]=await Promise.all([fetch(`${apiUrl}/auth/me`,{headers,cache:"no-store"}),fetch(`${apiUrl}/datasets/presence`,{headers,cache:"no-store"})]);
  if(!userResponse.ok) redirect("/login?expired=1");
  if(!datasetResponse.ok) throw new Error("Dataset status is unavailable");
  if(!(await datasetResponse.json() as {has_data:boolean}).has_data) redirect("/onboarding");
  const user=await userResponse.json() as {full_name:string;email:string};
  const initials=user.full_name.split(" ").map(part=>part[0]).join("").slice(0,2).toUpperCase(); const today=new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"long",year:"numeric"}).format(new Date());
  return <DashboardProvider><main id="dashboard-top" className="min-h-screen bg-[#070c14] text-slate-100 lg:grid lg:grid-cols-[230px_1fr]">
    <aside className="hidden border-r border-slate-800/80 bg-[#090e18] p-3 lg:flex lg:flex-col"><div className="flex items-center gap-3 px-2 py-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-violet-400/30 bg-violet-500/10 text-violet-400"><Sparkles size={20}/></span><div><p className="font-semibold tracking-tight">SENTINEL AI</p><p className="text-[10px] text-slate-500">Executive Intelligence</p></div></div><SidebarNavigation/><div className="mt-auto overflow-hidden rounded-xl border border-violet-400/10 bg-gradient-to-b from-violet-500/10 to-slate-950 p-4"><div className="flex items-center justify-between"><p className="text-xs font-medium">Sentinel AI Advisor</p><span className="rounded bg-violet-500/15 px-2 py-1 text-[9px] text-violet-300">Live</span></div><p className="mt-2 text-[10px] leading-4 text-slate-500">All systems active and monitoring your organization dataset.</p><div className="mx-auto my-5 h-24 w-24 rounded-full border border-violet-300/70 bg-[radial-gradient(circle_at_35%_35%,#8b5cf6,transparent_32%),radial-gradient(circle_at_65%_65%,#2563eb,transparent_35%)] shadow-[0_0_38px_rgba(139,92,246,.55),inset_0_0_25px_rgba(255,255,255,.2)]"/><AdvisorActions/></div></aside>
    <section className="min-w-0"><header className="flex min-h-20 flex-wrap items-center justify-between gap-4 border-b border-slate-800/70 bg-[#070c14]/95 px-4 py-4 sm:px-6"><div className="flex items-center gap-3"><MobileMenuButton/><div><h1 className="text-xl font-semibold tracking-tight">Executive Summary</h1><p className="mt-1 text-xs text-slate-500">AI-generated insights and recommendations from live business data</p></div></div><div className="flex flex-wrap items-center gap-2"><div className="mr-2 hidden items-center gap-2 text-xs text-slate-400 md:flex"><CalendarDays size={16}/><div><p>{today}</p><p className="text-[10px] text-slate-600">Live reporting period</p></div></div><ClassicDashboardActions/><div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-violet-400 to-blue-500 text-[10px] font-bold">{initials}</div><SignOutButton/></div></header>
      <Suspense fallback={<DashboardSkeleton/>}><DashboardAnalytics apiUrl={apiUrl} token={token}/></Suspense>
    </section><DashboardModals/><SentinelAIChat/>
  </main></DashboardProvider>;
}

async function DashboardAnalytics({ apiUrl, token }: { apiUrl: string; token: string }) {
  const response = await fetch(`${apiUrl}/dashboard/summary`, {
    headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
  });
  if (!response.ok) throw new Error("Dashboard analytics are unavailable");
  const summary = await response.json() as DashboardSummary;
  return <DashboardOverview summary={summary} />;
}

function DashboardSkeleton(){return <div aria-label="Loading dashboard analytics" className="p-3 sm:p-4"><div className="mx-auto max-w-[1600px] animate-pulse"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{Array.from({length:5},(_,index)=><div key={index} className="h-32 rounded-2xl border border-slate-800 bg-slate-900/70"/>)}</div><div className="mt-3 grid gap-3 lg:grid-cols-2"><div className="h-80 rounded-2xl border border-slate-800 bg-slate-900/60"/><div className="h-80 rounded-2xl border border-slate-800 bg-slate-900/60"/></div></div></div>}
