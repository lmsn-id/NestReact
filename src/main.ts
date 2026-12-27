import { createApp } from './bootstrap/app.js';

const app = await createApp();
await app.listen(process.env.PORT ?? 3000);
