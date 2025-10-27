import { findAvailablePort } from '../src/index.mjs';

const arg = process.argv[2];
const desired = Number.isInteger(Number(arg)) ? Number(arg) : 3000;

try {
  const port = await findAvailablePort(desired, {
    host: process.env.HOST || '127.0.0.1',
    retries: 5,
    randomOnConflict: true,
    timeoutMs: 3000
  });
  console.log(port);
  process.exit(0);
} catch (e) {
  console.error(e?.message || e);
  process.exit(1);
}
