// Served at /api/stations through the rule in netlify.toml (before the one-page-app rule).
import { timingSafeEqual, createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { handleStationsRequest, StoredStation } from '../stationsApi.ts';

const KEY = 'stations';

const sameSecret = (a: string, b: string) =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export default async (request: Request) => {
  const blobs = getStore({ name: 'tunofy-stations', consistency: 'strong' });
  return handleStationsRequest(request, {
    store: {
      read: async () => ((await blobs.get(KEY, { type: 'json' })) as StoredStation[] | null) ?? [],
      write: (stations: StoredStation[]) => blobs.setJSON(KEY, stations).then(() => undefined),
    },
    adminKey: process.env.TUNOFY_ADMIN_KEY || undefined,
    sameSecret,
  });
};
