import { parseCsv } from "./sales";

export type Column = { name: string; kind: "number" | "date" | "text" };
export type TableData = { columns: Column[]; rows: string[][] };

export function numeric(value: string): number | null {
  const cleaned = value.trim().replace(/^[$₹€£]\s*/, "").replace(/,/g, "");
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) return null;
  const number = Number(cleaned);
  return Number.isFinite(number) ? number : null;
}

function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parseTable(text: string): TableData {
  const [header, ...rows] = parseCsv(text.replace(/^\uFEFF/, ""));
  if (!header || !rows.length) throw new Error("The CSV must contain a header and at least one data row.");
  const names = header.map(name => name.trim());
  if (names.length > 100 || !names.every(Boolean) || new Set(names).size !== names.length)
    throw new Error("Use up to 100 unique, non-empty column names.");
  if (rows.length > 100000) throw new Error("A file can contain up to 100,000 rows.");
  if (rows.some(row => row.length !== names.length)) throw new Error("Every row must have the same number of fields as the header.");
  const columns: Column[] = names.map((name, index) => {
    const values = rows.map(row => row[index].trim()).filter(Boolean);
    const kind = values.length && values.every(isDate) ? "date"
      : values.length && !/(^|[\s_-])(id|code|zip|number)($|[\s_-])/i.test(name) && values.every(value => numeric(value) !== null) ? "number" : "text";
    return { name, kind };
  });
  return { columns, rows };
}

export function groupTable(table: TableData, metric: number, dimension: number) {
  const groups = new Map<string, number>();
  let total = 0;
  for (const row of table.rows) {
    const value = metric < 0 ? 1 : numeric(row[metric] ?? "") ?? 0;
    total += value;
    const label = dimension < 0 ? "All records" : (row[dimension]?.trim() || "Empty");
    const group = dimension >= 0 && table.columns[dimension].kind === "date" && label !== "Empty" ? label.slice(0, 7) : label;
    groups.set(group, (groups.get(group) ?? 0) + value);
  }
  const chronological = dimension >= 0 && table.columns[dimension].kind === "date";
  const entries = Array.from(groups, ([label, value]) => ({ label, value }));
  entries.sort(chronological ? (a, b) => a.label.localeCompare(b.label) : (a, b) => b.value - a.value);
  return { total, entries };
}
