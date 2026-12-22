export const columns = ["Date", "Revenue", "Orders", "Cancelled", "Region", "Product", "Customer"] as const;
export type Sale = { date: string; revenue: number; orders: number; region: string; product: string; customer: string };
export type DemoFile = { name: string; rows: Sale[]; skipped: number };

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (c === "," && !quoted) { row.push(field); field = ""; }
    else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      if (row.some(value => value.trim())) rows.push(row);
      row = []; field = "";
    } else field += c;
  }
  if (quoted) throw new Error("An unclosed quoted field was found.");
  row.push(field);
  if (row.some(value => value.trim())) rows.push(row);
  return rows;
}

export function parseSales(name: string, text: string): DemoFile {
  const [header, ...records] = parseCsv(text.replace(/^\uFEFF/, ""));
  if (!header || !records.length) throw new Error("The CSV has no records.");
  const indexes = columns.map(column => header.findIndex(value => value.trim() === column));
  if (indexes.some(index => index < 0)) throw new Error("Required columns: " + columns.join(", "));
  if (records.length > 100000) throw new Error("A file can contain up to 100,000 rows.");
  const rows: Sale[] = [];
  let skipped = 0;
  records.forEach((record, index) => {
    const [date, revenueText, ordersText, cancelledText, region, product, customer] = indexes.map(i => (record[i] ?? "").trim());
    const revenue = Number(revenueText.replace(/[$₹,]/g, ""));
    const orders = Number(ordersText), cancelled = Number(cancelledText);
    const parsedDate = new Date(date + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== date || !revenueText || !ordersText || !cancelledText ||
        !Number.isFinite(revenue) || revenue < 0 || !Number.isSafeInteger(orders) ||
        !Number.isSafeInteger(cancelled) || orders < 0 || cancelled < 0 || cancelled > orders ||
        !product || !customer || !region) throw new Error("Invalid values on record " + (index + 2) + ".");
    if (orders === cancelled) { skipped++; return; }
    rows.push({ date, revenue, orders: orders - cancelled, region, product, customer });
  });
  if (!rows.length) throw new Error("No non-cancelled sales were found.");
  return { name, rows, skipped };
}

export function summarize(files: DemoFile[]) {
  const months = new Map<string, number>(), regions = new Map<string, number>(), products = new Map<string, number>();
  const customers = new Set<string>();
  let revenue = 0, orders = 0, records = 0;
  for (const file of files) for (const row of file.rows) {
    revenue += row.revenue; orders += row.orders; records++; customers.add(row.customer);
    const month = row.date.slice(0, 7);
    months.set(month, (months.get(month) ?? 0) + row.revenue);
    regions.set(row.region, (regions.get(row.region) ?? 0) + row.revenue);
    products.set(row.product, (products.get(row.product) ?? 0) + row.revenue);
  }
  const ranked = (map: Map<string, number>) => Array.from(map, ([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  return { revenue, orders, records, customers: customers.size,
    months: Array.from(months, ([label, value]) => ({ label, value })).sort((a, b) => a.label.localeCompare(b.label)),
    regions: ranked(regions), products: ranked(products) };
}
