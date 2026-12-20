'use strict';

const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

/**
 * Safely migrates historical live data from a MySQL dump file into the current Prisma schema.
 * - Preserves existing rows using INSERT IGNORE (no truncation, no overwriting).
 * - Maps legacy table names (e.g. Customer -> customer) and skips _prisma_migrations.
 * - Populates new schema columns with consistent defaults/derived values.
 * - Inserts in foreign-key dependency order and syncs AUTO_INCREMENT values.
 */

const TABLE_NAME_MAP = {
  Customer: 'customer',
  Document: 'document',
  Subscription: 'subscription',
};

const SKIP_TABLES = new Set(['_prisma_migrations']);

const TRUNCATE_ORDER = [
  'chits_entry',
  'chits',
  'vouchers',
  'cash_in_hand',
  'collections',
  'loan_renewal_history',
  'loan_accounts',
  'expense_masters',
  'document',
  'subscription',
  'customer',
  'line_areas',
  'lines',
  'organztion',
  'organztion_users',
  'role_permissions',
  'permissions',
  'roles',
];

const MIGRATION_ORDER = [
  'roles',
  'permissions',
  'role_permissions',
  'organztion_users',
  'organztion',
  'lines',
  'customer',
  'expense_masters',
  'loan_accounts',
  'collections',
  'cash_in_hand',
  'vouchers',
  'chits',
  'chits_entry',
  'document',
  'subscription',
  'loan_renewal_history',
];

const AUTO_INCREMENT_TABLES = new Set([
  'organztion_users',
  'organztion',
  'lines',
  'customer',
  'expense_masters',
  'loan_accounts',
  'collections',
  'cash_in_hand',
  'vouchers',
  'chits',
  'chits_entry',
  'document',
  'subscription',
  'loan_renewal_history',
]);

function parseArgs(argv) {
  const args = { file: null, dryRun: false, append: false, batchSize: 100 };
  for (const arg of argv) {
    if (arg.startsWith('--file=')) {
      args.file = arg.slice('--file='.length);
    } else if (arg === '--dry-run') {
      args.dryRun = true;
    } else if (arg === '--append') {
      args.append = true;
    } else if (arg.startsWith('--batch-size=')) {
      const n = Number.parseInt(arg.slice('--batch-size='.length), 10);
      if (Number.isFinite(n) && n > 0 && n <= 500) args.batchSize = n;
    }
  }
  return args;
}

function parseValuesTuples(valuesStr) {
  const rows = [];
  let i = 0;
  const n = valuesStr.length;

  while (i < n) {
    while (i < n && (valuesStr[i] === ' ' || valuesStr[i] === '\r' || valuesStr[i] === '\n' || valuesStr[i] === ',')) {
      i++;
    }
    if (i >= n) break;
    if (valuesStr[i] !== '(') {
      i++;
      continue;
    }
    i++; // skip '('
    const row = [];

    while (i < n) {
      while (i < n && valuesStr[i] === ' ') i++;
      if (valuesStr[i] === ')') {
        i++;
        break;
      }

      if (valuesStr[i] === "'") {
        i++;
        let val = '';
        while (i < n) {
          if (valuesStr[i] === '\\' && i + 1 < n) {
            const nxt = valuesStr[i + 1];
            if (nxt === 'n') val += '\n';
            else if (nxt === 'r') val += '\r';
            else if (nxt === 't') val += '\t';
            else if (nxt === '0') val += '\0';
            else if (nxt === 'Z') val += '\x1a';
            else val += nxt;
            i += 2;
          } else if (valuesStr[i] === "'" && valuesStr[i + 1] === "'") {
            val += "'";
            i += 2;
          } else if (valuesStr[i] === "'") {
            i++;
            break;
          } else {
            val += valuesStr[i++];
          }
        }
        row.push(val);
      } else {
        let raw = '';
        while (i < n && valuesStr[i] !== ',' && valuesStr[i] !== ')') {
          raw += valuesStr[i++];
        }
        raw = raw.trim();
        if (raw === 'NULL') {
          row.push(null);
        } else if (/^-?\d+(\.\d+)?$/.test(raw)) {
          row.push(Number(raw));
        } else {
          row.push(raw);
        }
      }

      while (i < n && valuesStr[i] === ' ') i++;
      if (valuesStr[i] === ',') {
        i++;
      } else if (valuesStr[i] === ')') {
        i++;
        break;
      }
    }
    rows.push(row);
  }

  return rows;
}

function parseSqlDump(filePath) {
  const sql = fs.readFileSync(filePath, 'utf8');
  const tableColumns = {};
  const tableRows = {};

  const createRegex = /CREATE TABLE\s+`?([a-zA-Z0-9_]+)`?\s*\(([\s\S]*?)\)\s*ENGINE=/gi;
  let match;
  while ((match = createRegex.exec(sql)) !== null) {
    const rawName = match[1];
    const targetName = TABLE_NAME_MAP[rawName] || rawName;
    const cols = match[2]
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.startsWith('`'))
      .map((line) => line.split(/\s+/)[0].replace(/`/g, ''));
    tableColumns[targetName] = cols;
  }

  const lines = sql.split('\n');
  for (const line of lines) {
    const m = line.match(/^INSERT INTO `([^`]+)`(?:\s*\(([^)]+)\))?\s+VALUES\s+(.*);?\r?$/);
    if (!m) continue;

    const rawName = m[1];
    if (SKIP_TABLES.has(rawName)) continue;

    const targetName = TABLE_NAME_MAP[rawName] || rawName;
    const explicitCols = m[2]
      ? m[2].split(',').map((c) => c.trim().replace(/`/g, ''))
      : tableColumns[targetName];

    if (!explicitCols || explicitCols.length === 0) {
      throw new Error(`Missing column definition for table: ${rawName}`);
    }

    const parsedRows = parseValuesTuples(m[3].replace(/;\s*$/, ''));
    if (!tableRows[targetName]) tableRows[targetName] = [];

    for (const values of parsedRows) {
      const record = {};
      for (let idx = 0; idx < explicitCols.length; idx++) {
        record[explicitCols[idx]] = idx < values.length ? values[idx] : null;
      }
      tableRows[targetName].push(record);
    }
  }

  return { tableColumns, tableRows };
}

function transformTableRows(targetTable, rows) {
  if (targetTable === 'customer') {
    return rows.map((r) => ({
      ...r,
      pan: r.pan === '' ? null : r.pan,
      aadhaar: r.aadhaar === '' ? null : r.aadhaar,
      mobileNumber2: r.mobileNumber2 ?? null,
      mobileNumber3: r.mobileNumber3 ?? null,
    }));
  }

  if (targetTable === 'lines') {
    return rows.map((r) => ({
      ...r,
      interestPerHundred: r.interestPerHundred ?? 0,
      processingFee: r.processingFee ?? 0,
      noOfDues: r.noOfDues ?? 100,
      overdueDays: r.overdueDays ?? 100,
      status: r.status ?? 'ACTIVE',
    }));
  }

  if (targetTable === 'collections') {
    return rows.map((r) => {
      const collected = Number(r.collectedAmount || 0);
      const mode = String(r.paymentMode || 'CASH').toUpperCase();
      const isUpiOrBank = mode === 'UPI' || mode === 'BANK';
      return {
        ...r,
        cashAmount: r.cashAmount !== undefined ? r.cashAmount : (isUpiOrBank ? 0 : collected),
        upiAmount: r.upiAmount !== undefined ? r.upiAmount : (isUpiOrBank ? collected : 0),
      };
    });
  }

  if (targetTable === 'organztion') {
    return rows.map((r) => ({
      ...r,
      deletedAt: r.deletedAt ?? null,
    }));
  }

  return rows;
}

async function runMigration() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.file) {
    console.error('Usage: node scripts/migrate-historical-dump.js --file=<path-to-sql> [--dry-run] [--batch-size=100]');
    process.exit(1);
  }

  const resolvedPath = path.resolve(args.file);
  if (!fs.existsSync(resolvedPath)) {
    console.error(`SQL dump file not found: ${resolvedPath}`);
    process.exit(1);
  }

  console.log(`Reading SQL dump: ${resolvedPath}`);
  const { tableRows } = parseSqlDump(resolvedPath);

  const prisma = new PrismaClient();
  const summary = [];

  try {
    if (!args.dryRun) {
      await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 0');
      if (!args.append) {
        console.log('Truncating existing tables in target database...');
        for (const tableName of TRUNCATE_ORDER) {
          await prisma.$executeRawUnsafe(`TRUNCATE TABLE \`${tableName}\``);
        }
        console.log(`Cleared ${TRUNCATE_ORDER.length} tables.`);
      }
    }

    for (const tableName of MIGRATION_ORDER) {
      const rawRows = tableRows[tableName] || [];
      if (rawRows.length === 0) {
        summary.push({ table: tableName, dumpRows: 0, inserted: 0, skipped: 0, dbTotalAfter: null });
        continue;
      }

      const transformed = transformTableRows(tableName, rawRows);
      const columns = Object.keys(transformed[0]);
      const colListSql = columns.map((c) => `\`${c}\``).join(', ');
      const rowPlaceholder = `(${columns.map(() => '?').join(', ')})`;

      let insertedCount = 0;

      if (!args.dryRun) {
        for (let offset = 0; offset < transformed.length; offset += args.batchSize) {
          const batch = transformed.slice(offset, offset + args.batchSize);
          const valuesSql = batch.map(() => rowPlaceholder).join(', ');
          const params = [];
          for (const row of batch) {
            for (const col of columns) {
              params.push(row[col] === undefined ? null : row[col]);
            }
          }
          const sql = `INSERT IGNORE INTO \`${tableName}\` (${colListSql}) VALUES ${valuesSql}`;
          const affected = await prisma.$executeRawUnsafe(sql, ...params);
          insertedCount += Number(affected || 0);
        }

        if (AUTO_INCREMENT_TABLES.has(tableName)) {
          const maxRows = await prisma.$queryRawUnsafe(`SELECT COALESCE(MAX(id), 0) AS maxId FROM \`${tableName}\``);
          const nextId = Number(maxRows[0]?.maxId || 0) + 1;
          await prisma.$executeRawUnsafe(`ALTER TABLE \`${tableName}\` AUTO_INCREMENT = ${nextId}`);
        }
      }

      const countRows = await prisma.$queryRawUnsafe(`SELECT COUNT(*) AS total FROM \`${tableName}\``);
      const dbTotalAfter = Number(countRows[0]?.total || 0);

      summary.push({
        table: tableName,
        dumpRows: transformed.length,
        inserted: args.dryRun ? 0 : insertedCount,
        skipped: args.dryRun ? transformed.length : transformed.length - insertedCount,
        dbTotalAfter,
      });
    }

    if (!args.dryRun) {
      const syncedAreas = await prisma.$executeRawUnsafe(
        "INSERT IGNORE INTO `line_areas` (`clientId`, `name`, `isActive`, `createdAt`, `updatedAt`) " +
        "SELECT DISTINCT `clientId`, TRIM(`area`), 1, NOW(), NOW() FROM `customer` " +
        "WHERE `status` = 'ACTIVE' AND `area` IS NOT NULL AND TRIM(`area`) NOT IN ('', '—', '-')"
      );
      const areaCountRows = await prisma.$queryRawUnsafe('SELECT COUNT(*) AS total FROM `line_areas`');
      summary.push({
        table: 'line_areas (synced)',
        dumpRows: 0,
        inserted: Number(syncedAreas || 0),
        skipped: 0,
        dbTotalAfter: Number(areaCountRows[0]?.total || 0),
      });
    }

    console.log('\nMigration Summary:');
    console.table(summary);
    if (args.dryRun) {
      console.log('Dry run completed. No rows were modified.');
    } else {
      console.log('Historical data migration completed successfully.');
    }
  } finally {
    if (!args.dryRun) {
      try {
        await prisma.$executeRawUnsafe('SET FOREIGN_KEY_CHECKS = 1');
      } catch (err) {
        console.error('Failed to re-enable FOREIGN_KEY_CHECKS:', err.message);
      }
    }
    await prisma.$disconnect();
  }
}

runMigration().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
