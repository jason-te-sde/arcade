import { API_URL, api } from '#lib/server/api.js';
import { SESSION_COOKIE } from '#lib/server/session.js';

// Add the session id (and the visitor's IP, for rate limiting) to every request to the API
/** @type {import('@sveltejs/kit').HandleFetch} */
export async function handleFetch({ event, request, fetch }) {
	if (request.url.startsWith(API_URL + '/')) {
		const sid = event.cookies.get(SESSION_COOKIE);
		if (sid) request.headers.set('cookie', `${SESSION_COOKIE}=${sid}`);
		try {
			request.headers.set('x-forwarded-for', event.getClientAddress());
		} catch {
			// address not available
		}
	}
	return fetch(request);
}

// Look up the logged-in user once per request
/** @type {import('@sveltejs/kit').Handle} */
export async function handle({ event, resolve }) {
	event.locals.user = null;

	if (event.cookies.get(SESSION_COOKIE)) {
		const result = await api(event.fetch, '/api/auth/me');
		if (result.ok) {
			event.locals.user = result.data;
		} else if (result.status === 401) {
			// expired or logged out
			event.cookies.delete(SESSION_COOKIE, { path: '/' });
		}
	}

	return resolve(event);
}
