/**
 * Export core Faculty Guard Supabase tables (`audit_logs`, `documents`, `profiles`, `document_permissions`)
 * into RFC-4180 UTF-8 CSV files under `./exports/` for ML feature engineering and analysis.
 *
 * Usage: node scripts/export-supabase-csv.mjs
 */

import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const TABLES = ['audit_logs', 'documents', 'profiles', 'document_permissions'];
const PAGE_SIZE = 1000;
const OUT_DIR = path.resolve(process.cwd(), 'exports');

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function rowsToCsv(rows) {
  if (!rows || rows.length === 0) return '';
  const headerSet = new Set();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      headerSet.add(key);
    }
  }
  const headers = Array.from(headerSet);
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeCsvCell(row[h])).join(','));
  }
  return lines.join('\n') + '\n';
}

async function fetchAllRows(supabase, table) {
  const all = [];
  let from = 0;
  while (true) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await supabase.from(table).select('*').range(from, to);
    if (error) {
      throw new Error(`Failed querying ${table}: ${error.message}`);
    }
    if (!data || data.length === 0) break;
    all.push(...data);
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return all;
}

async function main() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment (.env).');
  }

  const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  for (const table of TABLES) {
    const rows = await fetchAllRows(supabase, table);
    const outPath = path.join(OUT_DIR, `${table}.csv`);
    fs.writeFileSync(outPath, rowsToCsv(rows), 'utf8');
    console.log(`Exported ${table}: ${rows.length} row(s) -> ${outPath}`);
  }
}

main().catch((err) => {
  console.error('Export failed:', err.message);
  process.exit(1);
});
