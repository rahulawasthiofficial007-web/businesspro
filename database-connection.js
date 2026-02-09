const { Pool } = require('pg');

let internalPool = null;

// Expose a pool object with a connect(config) helper used in tests
const pool = {
  async connect(config) {
    if (!internalPool) {
      // Use provided config or environment variables
      const cfg = config || {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 5432,
        database: process.env.DB_NAME || 'businesshub_pro',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'password',
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000
      };
      internalPool = new Pool(cfg);
      // verify connection
      await internalPool.query('SELECT 1');
    }
    return internalPool;
  },
  query(text, params) {
    if (!internalPool) {
      throw new Error('Pool not initialized. Call pool.connect(config) first.');
    }
    return internalPool.query(text, params);
  },
  async end() {
    if (internalPool) {
      await internalPool.end();
      internalPool = null;
    }
  }
};

module.exports = { pool };
