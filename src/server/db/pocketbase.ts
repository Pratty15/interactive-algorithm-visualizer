// PocketBase helper (optional).
// Configure via POCKETBASE_URL and (optionally) POCKETBASE_COLLECTION.
import PocketBase from 'pocketbase';

export function getPocketBaseClient(): any | null {
  const url = process.env.POCKETBASE_URL ?? '';
  if (!url) return null;
  const pb: any = new PocketBase(url);
  return pb;
}

export async function recordFibRun(n: number, result: number) {
  const pb = getPocketBaseClient();
  if (!pb) return { ok: false as const, reason: 'PocketBase not configured' };

  const collectionName = process.env.POCKETBASE_COLLECTION ?? 'fib_runs';

  try {
    await pb.collection(collectionName).create({
      n,
      result
    });
    return { ok: true as const };
  } catch (err: any) {
    return {
      ok: false as const,
      reason: err?.message || String(err)
    };
  }
}

