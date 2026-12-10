const { ColumnTypeEnum, DriverAdapterError } = require('@prisma/driver-adapter-utils');
const { PGlite } = require('@electric-sql/pglite');
const { readFile, readdir } = require('node:fs/promises');
const { join } = require('node:path');
const { PrismaClient } = require('@prisma/client');

const OID_TO_COLUMN_TYPE = {
  16: ColumnTypeEnum.Boolean,
  17: ColumnTypeEnum.Bytes,
  19: ColumnTypeEnum.Text,
  20: ColumnTypeEnum.Int64,
  21: ColumnTypeEnum.Int32,
  23: ColumnTypeEnum.Int32,
  25: ColumnTypeEnum.Text,
  26: ColumnTypeEnum.Int64,
  114: ColumnTypeEnum.Json,
  700: ColumnTypeEnum.Float,
  701: ColumnTypeEnum.Double,
  1042: ColumnTypeEnum.Text,
  1043: ColumnTypeEnum.Text,
  1082: ColumnTypeEnum.Date,
  1083: ColumnTypeEnum.Time,
  1114: ColumnTypeEnum.DateTime,
  1184: ColumnTypeEnum.DateTime,
  1266: ColumnTypeEnum.Time,
  1700: ColumnTypeEnum.Numeric,
  2950: ColumnTypeEnum.Uuid,
  3802: ColumnTypeEnum.Json,
  1000: ColumnTypeEnum.BooleanArray,
  1005: ColumnTypeEnum.Int32Array,
  1007: ColumnTypeEnum.Int32Array,
  1009: ColumnTypeEnum.TextArray,
  1015: ColumnTypeEnum.TextArray,
  1016: ColumnTypeEnum.Int64Array,
  1021: ColumnTypeEnum.FloatArray,
  1022: ColumnTypeEnum.DoubleArray,
  1115: ColumnTypeEnum.DateTimeArray,
  1182: ColumnTypeEnum.DateArray,
  1185: ColumnTypeEnum.DateTimeArray,
  1231: ColumnTypeEnum.NumericArray,
  2951: ColumnTypeEnum.UuidArray,
  3807: ColumnTypeEnum.JsonArray,
};

const PARSERS = {
  114: v => v,
  1114: v => `${v.replace(' ', 'T')}Z`,
  1184: v => new Date(v).toISOString(),
  1700: v => v,
  3802: v => v,
};

function mapArg(arg, argType) {
  if (arg === null || arg === undefined) return null;
  if (Array.isArray(arg) && argType?.arity === 'list') return arg.map(v => mapArg(v, argType));
  if (typeof arg === 'string' && argType?.scalarType === 'datetime') return new Date(arg).toISOString();
  if (arg instanceof Date) return arg.toISOString();
  if (typeof arg === 'string' && argType?.scalarType === 'bytes') return Buffer.from(arg, 'base64');
  if (ArrayBuffer.isView(arg)) return new Uint8Array(arg.buffer, arg.byteOffset, arg.byteLength);
  return arg;
}

function mapDriverError(error) {
  if (error?.code === '23505') {
    const fields = error.detail?.match(/Key \(([^)]+)\)/)?.at(1)?.split(', ');
    return {
      originalCode: error.code,
      originalMessage: error.message,
      kind: 'UniqueConstraintViolation',
      constraint: error.constraint ? { index: error.constraint } : fields ? { fields } : undefined,
      table: error.table,
    };
  }
  if (error?.code === '23503') {
    return {
      originalCode: error.code,
      originalMessage: error.message,
      kind: 'ForeignKeyConstraintViolation',
      constraint: error.constraint ? { index: error.constraint } : undefined,
    };
  }
  if (error?.code === '23502') {
    return { originalCode: error.code, originalMessage: error.message, kind: 'NullConstraintViolation' };
  }
  if (error?.code) {
    return {
      originalCode: error.code,
      originalMessage: error.message,
      kind: 'postgres',
      code: error.code,
      severity: error.severity ?? 'ERROR',
      message: error.message,
      detail: error.detail,
      column: error.column,
      hint: error.hint,
    };
  }
  throw error;
}

function createPgliteAdapter(pg) {
  let txLock = Promise.resolve();
  const runQuery = async query => {
    const values = (query.args || []).map((arg, i) => mapArg(arg, query.argTypes?.[i]));
    try {
      return await pg.query(query.sql, values, { rowMode: 'array', parsers: PARSERS });
    } catch (error) {
      throw new DriverAdapterError(mapDriverError(error));
    }
  };
  const queryable = {
    provider: 'postgres',
    adapterName: 'pglite-test-adapter',
    async queryRaw(query) {
      const res = await runQuery(query);
      return {
        columnNames: res.fields.map(f => f.name),
        columnTypes: res.fields.map(f => OID_TO_COLUMN_TYPE[f.dataTypeID] ?? ColumnTypeEnum.Text),
        rows: res.rows,
      };
    },
    async executeRaw(query) {
      const res = await runQuery(query);
      return res.affectedRows ?? 0;
    },
  };
  return {
    provider: 'postgres',
    adapterName: 'pglite-test-adapter',
    async connect() {
      return {
        ...queryable,
        getConnectionInfo: () => ({ supportsRelationJoins: true }),
        dispose: async () => {},
        async startTransaction(isolationLevel) {
          let release;
          const prev = txLock;
          txLock = new Promise(resolve => { release = resolve; });
          await prev;
          try {
            await pg.exec('BEGIN');
            if (isolationLevel) await pg.exec(`SET TRANSACTION ISOLATION LEVEL ${isolationLevel}`);
          } catch (err) {
            release();
            throw new DriverAdapterError(mapDriverError(err));
          }
          return {
            ...queryable,
            options: { usePhantomQuery: false },
            commit: async () => { release(); },
            rollback: async () => { release(); },
            createSavepoint: async name => { await pg.exec(`SAVEPOINT ${name}`); },
            rollbackToSavepoint: async name => { await pg.exec(`ROLLBACK TO SAVEPOINT ${name}`); },
            releaseSavepoint: async name => { await pg.exec(`RELEASE SAVEPOINT ${name}`); },
          };
        },
      };
    },
  };
}

async function applyPrismaMigrations(pg) {
  const dir = join(__dirname, '../../prisma/migrations');
  const entries = (await readdir(dir, { withFileTypes: true }))
    .filter(e => e.isDirectory())
    .map(e => e.name)
    .sort();
  for (const name of entries) {
    const sql = await readFile(join(dir, name, 'migration.sql'), 'utf8');
    await pg.exec(sql);
  }
}

async function createTestDb() {
  const pg = new PGlite();
  await applyPrismaMigrations(pg);
  const db = new PrismaClient({ adapter: createPgliteAdapter(pg) });
  await db.$connect();
  return {
    pg,
    db,
    close: async () => {
      await db.$disconnect();
      await pg.close();
    },
  };
}

module.exports = { createPgliteAdapter, applyPrismaMigrations, createTestDb };
