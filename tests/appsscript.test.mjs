// Runs the real apps-script/Code.gs against a tiny in-memory spreadsheet: node tests/appsscript.test.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const code = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../apps-script/Code.gs'), 'utf8');
let fail = 0;
const isDate = (v) => Object.prototype.toString.call(v) === '[object Date]'; // dates made inside the script's own context
const ok = (c, m) => { console.log(c ? 'ok  -' : 'FAIL-', m); if (!c) fail++; };

// grid[row-1][col-1]; row 1 = headers. Orders row 2 is a paid website order waiting for the shop.
const grid = [Array(26).fill('h'), Array(26).fill('')];
grid[1][3] = 'order_ABC'; grid[1][21] = 'Preparing'; grid[1][2] = 'Paid';
const cell = (r, c) => ({
  getValue: () => grid[r - 1]?.[c - 1] ?? '', setValue(v) { (grid[r - 1] ??= [])[c - 1] = v; return this; },
  setBackground() { return this; }, clearNote() { return this; },
});
const sheet = {
  getLastRow: () => grid.length, getLastColumn: () => 26,
  getRange: (r, c, nr = 1, nc = 1) => ({ ...cell(r, c),
    getDataValidation: () => ({}),
    createTextFinder: (needle) => ({ matchEntireCell() { return this; }, findNext() { for (let i = 0; i < nr; i++) if (String(grid[r - 1 + i][c - 1]) === needle) return { getRow: () => r + i }; return null; } }) }),
  getName: () => 'Orders',
};
const ctx = { SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => sheet }) }, PropertiesService: {}, ContentService: {}, MailApp: {}, Session: {}, LockService: {}, Logger: console };
vm.createContext(ctx);
vm.runInContext(code, ctx);
const run = (d) => vm.runInContext(`orderProgress_(${JSON.stringify(d)})`, ctx);

let r = run({ razorpayOrderId: 'order_ABC', progress: 'Preparing', etaMin: 35 });
ok(r.ok && grid[1][22] === 35 && isDate(grid[1][23]), 'accepting sets the ETA and starts its countdown');
const startedAt = grid[1][23];
r = run({ razorpayOrderId: 'order_ABC', progress: 'Preparing', etaMin: 99 });
ok(grid[1][22] === 35 && grid[1][23] === startedAt, 'a second ETA never overwrites the first (countdown does not restart)');
r = run({ razorpayOrderId: 'order_ABC', progress: 'Out for delivery' });
ok(grid[1][21] === 'Out for delivery' && grid[1][25] === '', 'progress follows the CRM');
r = run({ razorpayOrderId: 'order_ABC', progress: 'Delivered' });
ok(grid[1][21] === 'Delivered' && isDate(grid[1][25]), '"Finished at" is set when delivered (the tracker clears it after 10 minutes)');
grid[1][22] = ''; run({ razorpayOrderId: 'order_ABC', progress: 'Delivered', etaMin: 20 });
ok(grid[1][22] === 20, 'an empty ETA can still be filled later');
r = run({ razorpayOrderId: 'order_ZZZ', progress: 'Delivered' });
ok(r.ok === false && r.error === 'not found', 'unknown order id is reported, nothing changed');
grid[1][21] = 'Preparing'; grid[1][24] = '';
r = run({ razorpayOrderId: 'order_ABC', progress: 'Cancelled', message: '=HYPERLINK("x")' });
ok(grid[1][21] === 'Cancelled' && String(grid[1][24]).startsWith("'="), 'a cancel message is stored safely (no formula injection)');
r = run({ razorpayOrderId: '', progress: 'Delivered' });
ok(r.ok === false, 'empty order id refused');
console.log(fail ? `\n${fail} FAILED` : '\nall Apps Script checks passed');
process.exit(fail ? 1 : 0);
