export interface FindPortOptions {
  host?: string;
  retries?: number;
  randomOnConflict?: boolean;
  range?: { min: number; max: number };
  timeoutMs?: number | null;
  signal?: AbortSignal;
}
export function findAvailablePort(desiredPort: number, opts?: FindPortOptions): Promise<number>;
