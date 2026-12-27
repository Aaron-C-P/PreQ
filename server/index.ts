import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createApp } from './api.ts';
import type { Forecast } from './assist.ts';
import { QueueService } from './service.ts';
import { Store } from './store.ts';
import type { Config } from './types.ts';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const config = JSON.parse(readFileSync(here('./config/branches.json'), 'utf8')) as Config;
const forecast = JSON.parse(readFileSync(here('../public/forecast.json'), 'utf8')) as Forecast;
const port = Number(process.env.PORT ?? 8787);
const host = process.env.HOST ?? '127.0.0.1';
let staffKey = process.env.STAFF_KEY;
if (!staffKey) {
  staffKey = randomBytes(6).toString('hex');
  console.log(`No STAFF_KEY set. Staff key for this run: ${staffKey}`);
}

const queue = new QueueService(config, new Store(process.env.DATA_FILE ?? here('./data/queue.json')));
const dist = here('../dist');
createApp(queue, { staffKey, forecast, staticDir: existsSync(dist) ? dist : undefined }).listen(port, host, () => {
  console.log(`Pre-queue server on http://${host}:${port}`);
});
