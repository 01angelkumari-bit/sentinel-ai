import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, BarChart3, FileSpreadsheet, LineChart, Sparkles } from "lucide-react";
import "./account-layout.css";

export function Auth3DShell({ mode, children }: { mode: "login" | "register"; children: ReactNode }) {
  return <main className="account-layout">
    <header className="account-header">
      <Link href="/" className="account-brand" aria-label="Sentinel AI home">
        <span className="account-mark"><BarChart3 size={23}/></span>
        <span><strong>Sentinel AI</strong><small>Business intelligence</small></span>
      </Link>
      <Link href="/try" className="account-demo-link">Explore public demo <ArrowUpRight size={16}/></Link>
    </header>
    <div className="account-content">
      <section className="account-intro">
        <div className="account-eyebrow"><Sparkles size={15}/> Business analytics workspace</div>
        <h1>Turn business data into clear decisions.</h1>
        <p>Explore trends, compare performance and build dashboards from your business datasets.</p>
        <div className="account-illustration" aria-hidden="true">
          <div className="account-illustration-head"><span><LineChart size={17}/> Revenue trend</span><small>Illustration</small></div>
          <svg className="account-chart" viewBox="0 0 360 125" preserveAspectRatio="none">
            <defs><linearGradient id="account-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#818cf8" stopOpacity=".38"/><stop offset="1" stopColor="#818cf8" stopOpacity="0"/></linearGradient></defs>
            {[25, 55, 85, 115].map(y => <line key={y} x1="0" x2="360" y1={y} y2={y} stroke="#334155" strokeDasharray="4 5"/>)}
            <path d="M0 103 L43 88 L79 94 L122 65 L163 72 L201 48 L242 54 L280 28 L315 37 L360 12 L360 125 L0 125 Z" fill="url(#account-fill)"/>
            <path d="M0 103 L43 88 L79 94 L122 65 L163 72 L201 48 L242 54 L280 28 L315 37 L360 12" fill="none" stroke="#a5b4fc" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>
          </svg>
          <div className="account-illustration-foot"><FileSpreadsheet size={15}/> Dataset insights <span>Dashboard preview</span></div>
        </div>
      </section>
      <section className={"account-form-panel account-" + mode} aria-label={mode === "login" ? "Login" : "Registration"}>
        {children}
      </section>
    </div>
    <footer className="account-footer"><span>© Sentinel AI</span><span>Business intelligence platform</span></footer>
  </main>;
}
