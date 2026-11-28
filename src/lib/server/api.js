// Server-only: the browser never sees API_URL and can't call the API directly.
export const API_URL = (process.env.API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

const UNREACHABLE =
	'The game server is not responding. On the free tier it can take a minute to wake up, so try again shortly.';

// Call the API. Pass the fetch from load/actions/endpoints (not the global one)
// so handleFetch adds the session cookie. Doesn't throw: returns { ok, status, data },
// and 503 if the API can't be reached.
export async function api(fetch, path, { method = 'GET', body } = {}) {
	let res;
	try {
		res = await fetch(API_URL + path, {
			method,
			headers: body === undefined ? undefined : { 'content-type': 'application/json' },
			body: body === undefined ? undefined : JSON.stringify(body)
		});
	} catch {
		return { ok: false, status: 503, data: { error: UNREACHABLE } };
	}

	let data = null;
	try {
		data = await res.json();
	} catch {
		// not JSON
	}
	if (!res.ok && typeof data?.error !== 'string') {
		data = { error: res.status >= 500 ? UNREACHABLE : `The game server answered ${res.status}` };
	}
	return { ok: res.ok, status: res.status, data };
}

export function isGameId(value) {
	return typeof value === 'string' && /^[0-9a-f]{24}$/i.test(value);
}
