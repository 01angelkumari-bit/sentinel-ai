const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

const root = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(root, "lib/demo/sales.ts"), "utf8");
const context = { exports: {} };
vm.runInNewContext(ts.transpile(source, { module: ts.ModuleKind.CommonJS }), context);
const { parseSales, summarize } = context.exports;

test("combines both sample files", () => {
  const files = ["sales-east.csv", "sales-west.csv"].map(name =>
    parseSales(name, fs.readFileSync(path.join(root, "public/samples", name), "utf8")));
  const result = summarize(files);
  assert.equal(result.revenue, 116900);
  assert.equal(result.orders, 110);
  assert.equal(result.records, 9);
  assert.equal(result.customers, 5);
});

test("handles quoted fields and rejects invalid dates and missing columns", () => {
  const header = "Date,Revenue,Orders,Cancelled,Region,Product,Customer\n";
  const file = parseSales("quoted.csv", header + '2025-01-01,100,2,0,West,"Product, A",Customer');
  assert.equal(file.rows[0].product, "Product, A");
  assert.throws(() => parseSales("bad.csv", header + "2025-02-30,10,1,0,West,P,C"));
  assert.throws(() => parseSales("bad.csv", "Date,Revenue\n2025-01-01,10"));
});
