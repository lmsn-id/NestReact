export function databaseConfig(env: NodeJS.ProcessEnv = process.env) {
  if (env.DB_CONNECTION !== 'mysql') {
    throw new Error('DB_CONNECTION harus mysql');
  }
  const host = env.DB_HOST || '127.0.0.1';

  return {
    host,
    port: Number(env.DB_PORT || 3306),
    user: env.DB_USERNAME,
    password: env.DB_PASSWORD || undefined,
    database: env.DB_DATABASE ?? '',
    // database di server lain sebaiknya lewat TLS
    ssl: env.DB_SSL === 'true' ? {} : undefined,
    // MySQL 8 tanpa TLS meminta kunci publik server; aman hanya di komputer yang sama
    allowPublicKeyRetrieval: ['127.0.0.1', '::1', 'localhost'].includes(host),
  };
}
