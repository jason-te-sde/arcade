import { API_URL } from '#lib/server/api.js';

// POST /wake: called once per browser tab when someone opens the site, so the
// API starts waking up on Render's free tier before it is needed. Answers at
// once without waiting for the API. Never called on a timer.
export function POST() {
	fetch(API_URL + '/', { signal: AbortSignal.timeout(60_000) }).catch(() => {});
	return new Response(null, { status: 202, headers: { 'cache-control': 'no-store' } });
}
