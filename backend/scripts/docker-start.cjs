const { spawnSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { Pool } = require('pg');

const rootDir = join(__dirname, '..');
const prismaBin = require.resolve('prisma/build/index.js');

function databaseSslConfig() {
  const mode = (process.env.DATABASE_SSL || '').toLowerCase();
  if (!mode || mode === 'false' || mode === 'disable' || mode === '0') return undefined;
  return { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false' };
}

function runPrisma(args) {
  const res = spawnSync(process.execPath, [prismaBin, ...args], {
    cwd: rootDir,
    stdio: 'inherit',
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

async function main() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: databaseSslConfig(),
    connectionTimeoutMillis: 10_000,
  });

  let needBaseline = false;
  try {
    const { rows } = await pool.query(
      "SELECT to_regclass('public._prisma_migrations') AS migrations, to_regclass('public.watches') AS watches"
    );
    const row = rows[0] || {};
    if (row.watches && !row.migrations) {
      needBaseline = true;
      const initSql = readFileSync(join(rootDir, 'prisma/migrations/0001_init/migration.sql'), 'utf8');
      await pool.query(initSql);
    }
  } finally {
    await pool.end();
  }

  if (needBaseline) {
    runPrisma(['migrate', 'resolve', '--applied', '0001_init']);
  }

  runPrisma(['migrate', 'deploy']);
  require('../dist/presentation/server.js');
}

main().catch(error => {
  console.error('Startup migration failed:', error.message);
  process.exit(1);
});
