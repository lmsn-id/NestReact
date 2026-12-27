import '@inertiajs/core';

declare module '@inertiajs/core' {
  export interface InertiaConfig {
    sharedPageProps: {
      appName: string;
      locale: {
        current: string;
        default: string;
        all: { code: string; name: string }[];
      };
      /** provider OAuth yang kredensialnya terisi di .env */
      oauth: ('google' | 'github')[];
      minPassword: number;
      auth: {
        user: { name: string; email: string; emailVerified: boolean } | null;
      };
    };
    flashDataType: { status?: string };
  }
}
