/**
 * Runs the REAL apps-script/Code.gs and Petpooja.gs against an in-memory spreadsheet, so tests exercise the same
 * code the shop pastes into Google. Only the Google services are imitated. No network, no e-mail leaves the machine.
 */
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = (f) => readFileSync(path.join(root, 'apps-script', f), 'utf8');

/** an object that accepts any further formatting call and returns itself */
const chain = (target) => new Proxy(target, { get: (t, k, p) => (k in t ? t[k] : k === 'then' ? undefined : () => p) });
const stored = (v) => (typeof v === 'string' && v.startsWith("'") ? v.slice(1) : v ?? '');

function makeSheet(name) {
  const rows = [];                                               // rows[0] is row 1
  const cell = (r, c) => rows[r - 1]?.[c - 1] ?? '';
  const put = (r, c, v) => { while (rows.length < r) rows.push([]); const row = rows[r - 1]; while (row.length < c - 1) row.push(''); row[c - 1] = stored(v); };
  const lastRow = () => { for (let i = rows.length; i > 0; i--) if (rows[i - 1].some((v) => v !== '' && v != null)) return i; return 0; };
  const range = (r, c, nr = 1, nc = 1) => {
    const api = chain({
      getValue: () => cell(r, c),
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => cell(r + i, c + j))),
      setValue: (v) => { put(r, c, v); return api; },
      setValues: (vs) => { vs.forEach((row, i) => row.forEach((v, j) => put(r + i, c + j, v))); return api; },
      getRow: () => r, getColumn: () => c, getDataValidation: () => ({}),
      createTextFinder: (text) => chain({ findNext: () => { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) if (String(cell(r + i, c + j)) === text) return range(r + i, c + j); return null; } }),
    });
    return api;
  };
  const sheet = chain({
    rows, getName: () => name, getLastRow: lastRow, getLastColumn: () => rows.reduce((m, row) => Math.max(m, row.length), 0),
    getMaxRows: () => 1000, getMaxColumns: () => 200,
    getRange: (a, b, c, d) => (typeof a === 'string' ? range(Number(a.slice(1).split(':')[0]), a.charCodeAt(0) - 64, a.includes(':') ? Number(a.split(':')[1].slice(1)) - Number(a.slice(1).split(':')[0]) + 1 : 1) : range(a, b, c, d)),
    appendRow: (values) => { const at = lastRow() + 1; values.forEach((v, i) => put(at, i + 1, v)); if (!values.length) put(at, 1, ''); return sheet; },
  });
  return sheet;
}

export function loadAppsScript({ secret = 'script-secret', props = {}, petpoojaFile = true } = {}) {
  const sheets = new Map(), mails = [], fetches = [], triggers = [];
  const properties = { SECRET: secret, NOTIFY_EMAIL: 'shop@example.com', ...props };
  const spreadsheet = { getSheetByName: (n) => sheets.get(n) ?? null, insertSheet: (n) => { const s = makeSheet(n); sheets.set(n, s); return s; } };
  const builder = () => chain({ build: () => ({}) });
  const context = vm.createContext({
    console,
    SpreadsheetApp: { getActiveSpreadsheet: () => spreadsheet, newDataValidation: builder, newConditionalFormatRule: builder },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => properties[k] ?? null }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    MailApp: { sendEmail: (a, subject, body) => mails.push(typeof a === 'object' ? a : { to: a, subject, body }), getRemainingDailyQuota: () => 90 },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => chain({ text: t }) },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'shop@example.com' }) },
    Logger: { log() {} },
    UrlFetchApp: { fetch: (url, options) => { fetches.push({ url, options }); } },
    ScriptApp: { getProjectTriggers: () => triggers, deleteTrigger() {}, newTrigger: () => chain({ create: () => triggers.push({ getHandlerFunction: () => 'petpoojaRetry' }) }) },
  });
  vm.runInContext(source('Code.gs'), context, { filename: 'Code.gs' });
  if (petpoojaFile) vm.runInContext(source('Petpooja.gs'), context, { filename: 'Petpooja.gs' });

  const parse = (out) => JSON.parse(out.text);
  return {
    properties, sheets, mails, fetches, context,
    post: (body) => parse(context.doPost({ postData: { contents: JSON.stringify({ secret, ...body }) } })),
    get: (parameter) => parse(context.doGet({ parameter })),
    run: (code) => vm.runInContext(code, context),
    /**
     * rows of a tab as objects keyed by the header row
     * @param {string} name
     * @returns {Array<{ _row: number } & Record<string, any>>}
     */
    table(name) {
      const s = sheets.get(name);
      if (!s) return [];
      const [head, ...rest] = s.rows;
      return rest.map((r, i) => ({ _row: i + 2, ...Object.fromEntries(head.map((h, j) => [h, r[j] ?? ''])) }));
    },
    /** change one cell by header name (as the owner would by hand, or to move time backwards) */
    set(name, row, header, value) { const s = sheets.get(name); s.getRange(row, s.rows[0].indexOf(header) + 1).setValue(value); },
    ago: (minutes) => vm.runInContext(`new Date(Date.now() - ${Number(minutes)} * 60000)`, context),
  };
}
