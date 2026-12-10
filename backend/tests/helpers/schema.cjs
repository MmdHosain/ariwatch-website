const { applyPrismaMigrations } = require('./pgliteAdapter.cjs');
exports.applySchema = pg => applyPrismaMigrations(pg);
