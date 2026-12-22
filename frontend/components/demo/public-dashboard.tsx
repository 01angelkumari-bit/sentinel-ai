"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { BarChart3, CloudUpload, Download, FileSpreadsheet, LogIn, Play, Trash2 } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { groupTable, parseTable, type TableData } from "@/lib/demo/table";

type Dataset = { id: number; name: string; table: TableData };
const format = (value: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);
const compact = (value: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);

function DatasetDashboard({ dataset }: { dataset: Dataset }) {
  const { columns, rows } = dataset.table;
  const numbers = columns.flatMap((column, index) => column.kind === "number" ? [index] : []);
  const dimensions = columns.flatMap((column, index) => column.kind !== "number" ? [index] : []);
  const [metric, setMetric] = useState(numbers[0] ?? -1);
  const [dimension, setDimension] = useState(dimensions.find(index => columns[index].kind === "date") ?? dimensions[0] ?? -1);
  const grouped = useMemo(() => groupTable(dataset.table, metric, dimension), [dataset.table, metric, dimension]);
  const chartData = dimension >= 0 && columns[dimension].kind === "date" ? grouped.entries : grouped.entries.slice(0, 12);
  const metricName = metric < 0 ? "Record count" : columns[metric].name;

  return <section aria-label="Selected file dashboard" className="mt-6">
    <div className="mb-4"><p className="text-xs font-medium uppercase tracking-widest text-violet-300">Selected dataset</p><h2 className="mt-1 break-all text-2xl font-semibold">{dataset.name}</h2><p className="mt-1 text-sm text-slate-400">All figures below come from this file.</p></div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {[["Records", format(rows.length)], ["Columns", format(columns.length)], ["Numeric fields", format(numbers.length)], ["Total " + metricName, format(grouped.total)]].map(([label, value]) =>
        <div key={label} className="rounded-xl border border-slate-800 bg-[#101722] p-4"><p className="text-xs text-slate-400">{label}</p><p className="mt-2 break-all text-2xl font-semibold">{value}</p></div>)}
    </div>
    <div className="mt-3 rounded-xl border border-slate-800 bg-[#101722] p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><h3 className="font-semibold">Data breakdown</h3><p className="mt-1 text-xs text-slate-400">Choose a numeric field and a date or category to explore.</p></div>
        <div className="flex flex-wrap gap-3">
          <label className="text-xs text-slate-400">Metric<select value={metric} onChange={event => setMetric(Number(event.target.value))} className="mt-1 block max-w-48 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"><option value={-1}>Record count</option>{numbers.map(index => <option key={index} value={index}>{columns[index].name}</option>)}</select></label>
          <label className="text-xs text-slate-400">Group by<select value={dimension} onChange={event => setDimension(Number(event.target.value))} className="mt-1 block max-w-48 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"><option value={-1}>All records</option>{dimensions.map(index => <option key={index} value={index}>{columns[index].name}</option>)}</select></label>
        </div>
      </div>
      <div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><CartesianGrid stroke="#273244" vertical={false}/><XAxis dataKey="label" stroke="#94a3b8" fontSize={11}/><YAxis tickFormatter={compact} stroke="#94a3b8" fontSize={11}/><Tooltip formatter={value => format(Number(value))} contentStyle={{ background: "#101722", border: "1px solid #273244" }}/><Area type="linear" dataKey="value" name={metricName} stroke="#a78bfa" fill="#8b5cf6" fillOpacity={0.2}/></AreaChart></ResponsiveContainer></div>
      <p className="text-xs text-slate-500">{dimension >= 0 && columns[dimension].kind === "date" ? "Dates grouped by month." : "Showing up to 12 groups ranked by value."} Empty numeric values count as zero.</p>
    </div>
    <div className="mt-3 overflow-hidden rounded-xl border border-slate-800 bg-[#101722]"><h3 className="p-4 text-sm font-semibold">Data preview</h3><div className="overflow-x-auto"><table className="min-w-full text-left text-xs"><thead className="bg-slate-950 text-slate-400"><tr>{columns.map(column => <th key={column.name} className="whitespace-nowrap px-4 py-3">{column.name}</th>)}</tr></thead><tbody>{rows.slice(0, 8).map((row, index) => <tr key={index} className="border-t border-slate-800">{row.map((value, cell) => <td key={cell} className="max-w-64 truncate whitespace-nowrap px-4 py-3 text-slate-300">{value}</td>)}</tr>)}</tbody></table></div></div>
  </section>;
}

export function PublicDashboard() {
  const [files, setFiles] = useState<Dataset[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const nextId = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const selected = files.find(file => file.id === selectedId);

  async function addFiles(candidates: { name: string; text: () => Promise<string>; size?: number }[]) {
    if (busy) return;
    setBusy(true);
    const issues: string[] = [], accepted: Dataset[] = [];
    for (const candidate of candidates) {
      try {
        if (!candidate.name.toLowerCase().endsWith(".csv")) throw new Error("Choose a CSV file.");
        if (candidate.size !== undefined && candidate.size > 10 * 1024 * 1024) throw new Error("The file exceeds 10 MB.");
        if (files.length + accepted.length >= 10) throw new Error("The demo accepts up to 10 files.");
        if ([...files, ...accepted].some(file => file.name === candidate.name)) throw new Error("A file with this name is already loaded.");
        accepted.push({ id: nextId.current++, name: candidate.name, table: parseTable(await candidate.text()) });
      } catch (error) {
        issues.push(candidate.name + ": " + (error instanceof Error ? error.message : "Unable to read file."));
      }
    }
    setFiles(current => [...current, ...accepted]);
    if (accepted.length) setSelectedId(accepted[0].id);
    setErrors(issues);
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  async function loadSamples() {
    try {
      const samples = await Promise.all(["/samples/sales-east.csv", "/samples/sales-west.csv"].map(async path => {
        const response = await fetch(path);
        if (!response.ok) throw new Error("Sample files could not be loaded.");
        const text = await response.text();
        return { name: path.split("/").pop()!, text: async () => text };
      }));
      await addFiles(samples);
    } catch { setErrors(["Sample files could not be loaded. Please try again."]); }
  }

  function removeFile(id: number) {
    const remaining = files.filter(file => file.id !== id);
    setFiles(remaining);
    if (selectedId === id) setSelectedId(remaining[0]?.id ?? null);
  }

  return <main className="min-h-screen bg-[#070c14] text-slate-100">
    <header className="border-b border-slate-800 bg-[#090e18]"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4">
      <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-violet-400/30 bg-violet-500/10 text-violet-300"><BarChart3 size={22}/></span><div><p className="font-semibold">Sentinel AI</p><p className="text-xs text-slate-500">Business intelligence</p></div></div>
      <Link href="/login" className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800"><LogIn size={16}/>Account login</Link>
    </div></header>
    <div className="mx-auto max-w-7xl px-5 py-8">
      <div className="mb-6"><span className="rounded-full border border-violet-400/25 bg-violet-500/10 px-3 py-1 text-xs text-violet-300">Public project demo</span><h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Build a dashboard from your data</h1><p className="mt-2 text-sm leading-6 text-slate-400">Drop a CSV to generate its dashboard automatically. Each file has its own results.</p></div>
      <section className="rounded-2xl border border-slate-800 bg-[#101722] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">Upload data</h2><p className="mt-1 text-xs text-slate-400">CSV · up to 10 files · 10 MB per file</p></div>
          <div className="flex flex-wrap gap-2"><button disabled={busy} onClick={() => void loadSamples()} className="flex items-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold hover:bg-violet-500 disabled:opacity-50"><Play size={14}/>Load sample files</button><a href="/samples/sales-east.csv" download className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs hover:bg-slate-800"><Download size={14}/>CSV example</a></div>
        </div>
        <label onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); void addFiles(Array.from(event.dataTransfer.files)); }}
          className={"mt-5 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-4 py-7 text-center " + (dragging ? "border-violet-400 bg-violet-500/10" : "border-slate-700 bg-slate-950/30 hover:border-violet-400")}>
          <CloudUpload size={26} className="text-violet-300"/><span className="mt-2 text-sm font-medium">Drag CSV files here or browse</span><span className="mt-1 text-xs text-slate-500">Any CSV with a header row</span>
          <input ref={input} type="file" multiple accept=".csv,text/csv" disabled={busy} className="sr-only" onChange={event => void addFiles(Array.from(event.target.files ?? []))}/>
        </label>
        <p className="mt-3 text-xs leading-5 text-slate-500">Dates in YYYY-MM-DD format are grouped by month. Numeric and text columns are detected automatically. Files stay in this browser and clear on refresh.</p>
        {errors.length > 0 && <div role="alert" className="mt-3 rounded-xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-200">{errors.map((error, i) => <p key={i}>{error}</p>)}</div>}
        {files.length > 0 && <div className="mt-4 space-y-2"><h3 className="text-sm font-semibold">Select a file dashboard</h3>{files.map(file =>
          <div key={file.id} className={"flex items-center gap-2 rounded-lg border px-3 py-1 " + (selectedId === file.id ? "border-violet-400/60 bg-violet-500/10" : "border-slate-800")}>
            <button aria-pressed={selectedId === file.id} onClick={() => setSelectedId(file.id)} className="flex min-w-0 flex-1 items-center gap-3 py-2 text-left"><FileSpreadsheet size={18} className="shrink-0 text-violet-300"/><span className="min-w-0"><span className="block truncate text-sm">{file.name}</span><span className="block text-xs text-slate-500">{format(file.table.rows.length)} rows</span></span></button>
            <button aria-label={"Remove " + file.name} onClick={() => removeFile(file.id)} className="rounded p-2 text-slate-400 hover:bg-slate-800"><Trash2 size={16}/></button>
          </div>)}</div>}
      </section>
      {selected ? <DatasetDashboard key={selected.id} dataset={selected}/> : <div className="mt-6 rounded-xl border border-slate-800 bg-[#101722] p-6 text-center text-sm text-slate-400">Drop a CSV file to create your first dashboard.</div>}
      <footer className="mt-8 border-t border-slate-800 pt-4 text-xs text-slate-500">Sentinel AI · Browser-based project demo</footer>
    </div>
  </main>;
}
