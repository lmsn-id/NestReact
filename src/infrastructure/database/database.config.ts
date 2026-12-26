export type Connection = 'sqlite' | 'mysql' | 'pgsql';

function isConnection(value: string | undefined): value is Connection {
  return value === 'sqlite' || value === 'mysql' || value === 'pgsql';
}

export function databaseConfig(env: NodeJS.ProcessEnv = process.env) {
  const connection = env.DB_CONNECTION;
  if (!isConnection(connection)) {
    throw new Error('DB_CONNECTION harus sqlite, mysql, atau pgsql');
  }

  return {
    connection,
    file: env.DB_DATABASE || 'database.sqlite', // dipakai sqlite
    server: {
      host: env.DB_HOST || '127.0.0.1',
      port: Number(env.DB_PORT || (connection === 'mysql' ? 3306 : 5432)),
      user: env.DB_USERNAME,
      password: env.DB_PASSWORD || undefined,
      database: env.DB_DATABASE ?? '',
      // database di server lain sebaiknya lewat TLS
      ssl: env.DB_SSL === 'true' ? {} : undefined,
      // MySQL 8 tanpa TLS meminta kunci publik server; aman hanya di komputer yang sama
      allowPublicKeyRetrieval: ['127.0.0.1', '::1', 'localhost'].includes(
        env.DB_HOST || '127.0.0.1',
      ),
    },
  };
}

export type DatabaseConfig = ReturnType<typeof databaseConfig>;
