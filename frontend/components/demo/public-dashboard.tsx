"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { BarChart3, CloudUpload, Download, FileSpreadsheet, LogIn, Play, Trash2 } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { parseSales, summarize, type DemoFile } from "@/lib/demo/sales";

type SelectedFile = DemoFile & { id: number };
const money = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(value);
const compact = (value: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);
const samplePaths = ["/samples/sales-east.csv", "/samples/sales-west.csv"];

export function PublicDashboard() {
  const [files, setFiles] = useState<SelectedFile[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const nextId = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const summary = useMemo(() => summarize(files), [files]);

  async function addFiles(candidates: { name: string; text: () => Promise<string>; size?: number }[]) {
    if (busy) return;
    setBusy(true);
    const issues: string[] = [], accepted: SelectedFile[] = [];
    for (const candidate of candidates) {
      try {
        if (!candidate.name.toLowerCase().endsWith(".csv")) throw new Error("Choose a CSV file.");
        if (candidate.size !== undefined && candidate.size > 10 * 1024 * 1024) throw new Error("The file exceeds 10 MB.");
        if (files.length + accepted.length >= 10) throw new Error("The demo accepts up to 10 files.");
        if ([...files, ...accepted].some(file => file.name === candidate.name)) throw new Error("A file with this name is already loaded.");
        accepted.push({ ...parseSales(candidate.name, await candidate.text()), id: nextId.current++ });
      } catch (error) {
        issues.push(candidate.name + ": " + (error instanceof Error ? error.message : "Unable to read file."));
      }
    }
    setFiles(current => [...current, ...accepted]);
    setErrors(issues);
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  async function loadSamples() {
    if (busy) return;
    try {
      const samples = await Promise.all(samplePaths.map(async path => {
        const response = await fetch(path);
        if (!response.ok) throw new Error("Sample files could not be loaded.");
        const text = await response.text();
        return { name: path.split("/").pop()!, text: async () => text };
      }));
      await addFiles(samples);
    } catch {
      setErrors(["Sample files could not be loaded. Please try again."]);
    }
  }

  return <main className="min-h-screen bg-[#070c14] text-slate-100">
    <header className="border-b border-slate-800 bg-[#090e18]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-violet-400/30 bg-violet-500/10 text-violet-300"><BarChart3 size={22}/></span><div><p className="font-semibold tracking-tight">Sentinel AI</p><p className="text-xs text-slate-500">Business intelligence</p></div></div>
        <Link href="/login" className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800"><LogIn size={16}/>Account login</Link>
      </div>
    </header>
    <div className="mx-auto max-w-7xl px-5 py-8">
      <div className="mb-7"><span className="rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-xs text-violet-300">Public project demo</span><h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Explore the business dashboard</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Try the sample sales files or add your own CSV files. The dashboard combines their records in this browser session.</p></div>
      <section className="rounded-2xl border border-slate-800 bg-[#101722] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">Data files</h2><p className="mt-1 text-xs text-slate-400">CSV · up to 10 files · 10 MB per file</p></div>
          <div className="flex flex-wrap gap-2"><button disabled={busy} onClick={() => void loadSamples()} className="flex items-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold hover:bg-violet-500 disabled:opacity-50"><Play size={14}/>Load sample data</button><a href="/samples/sales-east.csv" download className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"><Download size={14}/>CSV example</a></div>
        </div>
        <label onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); void addFiles(Array.from(event.dataTransfer.files)); }}
          className={"mt-5 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-4 py-7 text-center " + (dragging ? "border-violet-400 bg-violet-500/10" : "border-slate-700 bg-slate-950/30 hover:border-violet-400")}>
          <CloudUpload size={26} className="text-violet-300"/><span className="mt-2 text-sm font-medium">Choose files or drag them here</span><span className="mt-1 text-xs text-slate-500">Select multiple CSV files at once</span>
          <input ref={input} type="file" multiple accept=".csv,text/csv" disabled={busy} className="sr-only" onChange={event => void addFiles(Array.from(event.target.files ?? []))}/>
        </label>
        <p className="mt-3 text-xs leading-5 text-slate-500">Required columns · Date, Revenue, Orders, Cancelled, Region, Product, Customer. Use YYYY-MM-DD dates and USD revenue. Files stay in this browser and clear on refresh.</p>
        {errors.length > 0 && <div role="alert" className="mt-3 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-200">{errors.map((error, i) => <p key={i}>{error}</p>)}</div>}
        {files.length > 0 && <div className="mt-4 space-y-2">{files.map(file => <div key={file.id} className="flex items-center gap-3 rounded-lg border border-slate-800 px-3 py-2"><FileSpreadsheet size={18} className="shrink-0 text-emerald-300"/><div className="min-w-0 flex-1"><p className="truncate text-sm">{file.name}</p><p className="text-xs text-slate-500">{file.rows.length.toLocaleString()} sales rows{file.skipped ? " · " + file.skipped + " cancelled rows skipped" : ""}</p></div><button aria-label={"Remove " + file.name} onClick={() => setFiles(current => current.filter(item => item.id !== file.id))} className="rounded p-2 text-slate-400 hover:bg-slate-800 hover:text-white"><Trash2 size={16}/></button></div>)}
          <button onClick={() => { setFiles([]); setErrors([]); }} className="text-xs text-slate-400 underline hover:text-white">Clear all files</button></div>}
      </section>
      {files.length > 0 ? <section className="mt-6" aria-label="Calculated dashboard">
        <h2 className="mb-3 text-xl font-semibold">Sales overview</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[["Revenue", money(summary.revenue)], ["Recognized orders", summary.orders.toLocaleString()], ["Customers", summary.customers.toLocaleString()], ["Sales rows", summary.records.toLocaleString()]].map(([label, value]) => <div key={label} className="rounded-xl border border-slate-800 bg-[#101722] p-4"><p className="text-xs text-slate-400">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></div>)}</div>
        <div className="mt-3 rounded-xl border border-slate-800 bg-[#101722] p-4"><h3 className="text-sm font-semibold">Monthly revenue</h3><div className="h-64 pt-4"><ResponsiveContainer width="100%" height="100%"><AreaChart data={summary.months}><CartesianGrid stroke="#273244" vertical={false}/><XAxis dataKey="label" stroke="#94a3b8" fontSize={11}/><YAxis tickFormatter={compact} stroke="#94a3b8" fontSize={11}/><Tooltip formatter={value => money(Number(value))} contentStyle={{ background: "#101722", border: "1px solid #273244" }}/><Area type="monotone" dataKey="value" name="Revenue" stroke="#a78bfa" fill="#8b5cf6" fillOpacity={0.2}/></AreaChart></ResponsiveContainer></div></div>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">{[["Revenue by region", summary.regions], ["Revenue by product", summary.products]].map(([title, entries]) => <div key={title as string} className="rounded-xl border border-slate-800 bg-[#101722] p-4"><h3 className="text-sm font-semibold">{title as string}</h3><div className="mt-3 divide-y divide-slate-800">{(entries as { label: string; value: number }[]).slice(0, 10).map(item => <div key={item.label} className="flex justify-between gap-3 py-2 text-sm"><span className="truncate text-slate-400">{item.label}</span><span>{money(item.value)}</span></div>)}</div></div>)}</div>
      </section> : <div className="mt-6 rounded-xl border border-slate-800 bg-[#101722] p-6 text-center text-sm text-slate-400">Load sample data or select CSV files to display the dashboard.</div>}
      <footer className="mt-8 border-t border-slate-800 pt-4 text-xs text-slate-500">Sentinel AI · Browser-based project demo</footer>
    </div>
  </main>;
}
