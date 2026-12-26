import { bool, int, oneOf, text } from './env.js';

export function mailConfig(env: NodeJS.ProcessEnv = process.env) {
  const driver = oneOf(env, 'MAIL_DRIVER', ['log', 'smtp'], 'log');
  const host = text(env, 'MAIL_HOST');
  if (driver === 'smtp' && !host) {
    throw new Error('MAIL_DRIVER=smtp membutuhkan MAIL_HOST');
  }
  return {
    driver,
    host,
    port: int(env, 'MAIL_PORT', 587),
    secure: bool(env, 'MAIL_SECURE', false), // true untuk port 465
    username: text(env, 'MAIL_USERNAME'),
    password: env.MAIL_PASSWORD ?? '',
    from: {
      name: text(env, 'MAIL_FROM_NAME', text(env, 'APP_NAME', 'App')),
      address: text(env, 'MAIL_FROM_ADDRESS', 'noreply@localhost'),
    },
  };
}

export type MailConfig = ReturnType<typeof mailConfig>;
