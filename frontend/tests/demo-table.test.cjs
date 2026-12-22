const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
function load(name, imports = {}) {
  const source = fs.readFileSync(path.join(__dirname, "../lib/demo", name + ".ts"), "utf8");
  const context = { exports: {}, require: id => imports[id] };
  vm.runInNewContext(ts.transpile(source, { module: ts.ModuleKind.CommonJS }), context);
  return context.exports;
}
const sales = load("sales");
const { parseTable, groupTable } = load("table", { "./sales": sales });

test("profiles columns and groups only the selected dataset", () => {
  const first = parseTable("Date,Region,Revenue\n2025-01-01,East,10\n2025-02-01,West,20");
  const second = parseTable("Date,Region,Revenue\n2025-01-01,East,500");
  assert.equal(first.columns[0].kind, "date");
  assert.equal(first.columns[1].kind, "text");
  assert.equal(first.columns[2].kind, "number");
  assert.equal(groupTable(first, 2, 0).total, 30);
  assert.equal(groupTable(second, 2, 1).total, 500);
});

test("supports arbitrary CSV columns and rejects malformed rows", () => {
  const table = parseTable('Team,Hours\n"Team, A",12\nTeam B,8');
  assert.equal(groupTable(table, 1, 0).total, 20);
  assert.throws(() => parseTable("Name,Value\nA"));
});
