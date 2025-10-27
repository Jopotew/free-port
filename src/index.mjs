import net from 'node:net';

/**
 * @typedef {Object} FindPortOptions
 * @property {string} [host='127.0.0.1']
 * @property {number} [retries=1]
 * @property {boolean} [randomOnConflict=true]
 * @property {{min:number,max:number}} [range]
 * @property {number|null} [timeoutMs=null]
 * @property {AbortSignal} [signal]
 */

/**
 * Encuentra un puerto disponible.
 * @param {number} desiredPort
 * @param {FindPortOptions} [opts]
 * @returns {Promise<number>}
 */
export function findAvailablePort(desiredPort, opts = {}) {
  const {
    host = '127.0.0.1',
    retries = 1,
    randomOnConflict = true,
    range,
    timeoutMs = null,
    signal,
  } = opts;

  return new Promise((resolve, reject) => {
    let settled = false;
    let timer = null;

    const cleanup = () => {
      if (timer) clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onAbort);
    };

    const onAbort = () => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(Object.assign(new Error('Aborted'), { code: 'EABORT' }));
      }
    };

    if (signal) {
      if (signal.aborted) return onAbort();
      signal.addEventListener('abort', onAbort, { once: true });
    }

    if (timeoutMs != null) {
      timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          cleanup();
          reject(Object.assign(new Error('Operation timed out'), { code: 'ETIMEDOUT' }));
        }
      }, timeoutMs);
    }

    const nextInRange = (() => {
      if (!range) return null;
      let current = Math.max(range.min, desiredPort);
      return () => {
        if (current > range.max) return null;
        return current++;
      };
    })();

    const tryListen = (portToTry, leftRetries) => {
      const server = net.createServer();

      server.once('listening', () => {
        const addr = server.address();
        const port = typeof addr === 'object' && addr ? addr.port : addr;
        server.close(() => {
          if (!settled) {
            settled = true;
            cleanup();
            resolve(port);
          }
        });
      });

      server.once('error', (err) => {
        // si el puerto está en uso intentamos otra estrategia
        if (err.code === 'EADDRINUSE') {
          server.close();
          // 1) usar rango si hay
          if (nextInRange) {
            const p = nextInRange();
            if (p != null) return tryListen(p, leftRetries);
          }
          // 2) reintentos
          if (leftRetries > 0) {
            const nextPort = randomOnConflict ? 0 : portToTry + 1;
            return tryListen(nextPort, leftRetries - 1);
          }
        }
        // otros errores o sin reintentos: fallar
        if (!settled) {
          settled = true;
          cleanup();
          reject(err);
        }
      });

      // pasar host explícito
      server.listen(portToTry, host);
    };

    tryListen(desiredPort, retries);
  });
}
