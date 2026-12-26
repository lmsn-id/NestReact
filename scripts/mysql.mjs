/** Koneksi MySQL dari .env untuk skrip; aturan yang sama ada di database.config.ts */
export function mysqlConnection(env = process.env) {
  const host = env.DB_HOST || '127.0.0.1';
  return {
    host,
    port: Number(env.DB_PORT || 3306),
    user: env.DB_USERNAME,
    password: env.DB_PASSWORD || undefined,
    ssl: env.DB_SSL === 'true' ? {} : undefined,
    allowPublicKeyRetrieval: ['127.0.0.1', '::1', 'localhost'].includes(host),
  };
}
