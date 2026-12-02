const mysql = require('mysql2/promise');

let pool;

function getDb() {
  if (pool) return pool;

  const required = ['MYSQL_HOST', 'MYSQL_USER', 'MYSQL_PASSWORD', 'MYSQL_DATABASE'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`MySQL is not configured. Set these Vercel environment variables: ${missing.join(', ')}.`);
  }

  pool = mysql.createPool({
    host: process.env.MYSQL_HOST,
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    waitForConnections: true,
    connectionLimit: 4,
    queueLimit: 0,
    charset: 'utf8mb4',
    ssl: process.env.MYSQL_SSL === 'true' ? { minVersion: 'TLSv1.2' } : undefined,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
  });

  return pool;
}

module.exports = { getDb };
