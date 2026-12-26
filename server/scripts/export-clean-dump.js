'use strict';

const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

/**
 * Exports clean, schema-aligned data from the local database into a MySQL dump file
 * ready to be imported into the live production system (case-sensitive table names).
 */

const EXPORT_ORDER = [
  'roles',
  'permissions',
  'role_permissions',
  'organztion_users',
  'organztion',
  'lines',
  'line_areas',
  'Customer',
  'Document',
  'Subscription',
  'expense_masters',
  'loan_accounts',
  'loan_renewal_history',
  'collections',
  'cash_in_hand',
  'vouchers',
  'chits',
  'chits_entry',
];

const AUTO_INCREMENT_TABLES = new Set([
  'organztion_users',
  'organztion',
  'lines',
  'line_areas',
  'Customer',
  'Document',
  'Subscription',
  'expense_masters',
  'loan_accounts',
  'loan_renewal_history',
  'collections',
  'cash_in_hand',
  'vouchers',
  'chits',
  'chits_entry',
]);

function formatSqlDate(d) {
  const iso = d.toISOString(); // YYYY-MM-DDTHH:mm:ss.sssZ
  return `'${iso.slice(0, 10)} ${iso.slice(11, 23)}'`;
}

function escapeSqlValue(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'boolean') return val ? '1' : '0';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL';
  if (typeof val === 'bigint') return val.toString();
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? 'NULL' : formatSqlDate(val);
  if (typeof val === 'object' && typeof val.toNumber === 'function') {
    // Prisma Decimal
    return String(val.toString());
  }
  const str = String(val)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\0/g, '\\0')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
    .replace(/\x1a/g, '\\Z');
  return `'${str}'`;
}

function parseOutArg(argv) {
  for (const arg of argv) {
    if (arg.startsWith('--out=')) return arg.slice('--out='.length);
  }
  return path.join('prisma', 'exports', 'clean_live_data.sql');
}

async function runExport() {
  const outArg = parseOutArg(process.argv.slice(2));
  const outPath = path.resolve(outArg);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const prisma = new PrismaClient();
  const stream = fs.createWriteStream(outPath, { encoding: 'utf8' });
  const write = (line) => stream.write(line + '\n');

  const summary = [];
  const batchSize = 200;

  try {
    write('-- Clean live data export generated from updated Prisma schema');
    write(`-- Generated at: ${new Date().toISOString()}`);
    write('SET NAMES utf8mb4;');
    write('SET FOREIGN_KEY_CHECKS = 0;');
    write('SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";');
    write('');

    for (const tableName of EXPORT_ORDER) {
      const colsRaw = await prisma.$queryRawUnsafe(`SHOW COLUMNS FROM \`${tableName}\``);
      const columns = colsRaw.map((c) => c.Field);
      const rows = await prisma.$queryRawUnsafe(`SELECT * FROM \`${tableName}\``);

      write(`-- Table: \`${tableName}\` (${rows.length} rows)`);
      write(`TRUNCATE TABLE \`${tableName}\`;`);

      if (rows.length > 0) {
        const colList = columns.map((c) => `\`${c}\``).join(', ');
        for (let i = 0; i < rows.length; i += batchSize) {
          const batch = rows.slice(i, i + batchSize);
          const tuples = batch.map((row) => `(${columns.map((c) => escapeSqlValue(row[c])).join(', ')})`);
          write(`INSERT INTO \`${tableName}\` (${colList}) VALUES\n${tuples.join(',\n')};`);
        }

        if (AUTO_INCREMENT_TABLES.has(tableName)) {
          const maxRows = await prisma.$queryRawUnsafe(`SELECT COALESCE(MAX(id), 0) AS maxId FROM \`${tableName}\``);
          const nextId = Number(maxRows[0]?.maxId || 0) + 1;
          write(`ALTER TABLE \`${tableName}\` AUTO_INCREMENT = ${nextId};`);
        }
      }
      write('');
      summary.push({ table: tableName, exportedRows: rows.length });
    }

    write('SET FOREIGN_KEY_CHECKS = 1;');

    await new Promise((resolve, reject) => {
      stream.end((err) => (err ? reject(err) : resolve()));
    });

    const stat = fs.statSync(outPath);
    console.log('\nExport Summary:');
    console.table(summary);
    console.log(`Clean SQL dump saved to: ${outPath} (${stat.size} bytes)`);
  } finally {
    await prisma.$disconnect();
  }
}

runExport().catch((err) => {
  console.error('Export failed:', err);
  process.exit(1);
});
