import { json } from '@sveltejs/kit';
import { api } from '#lib/server/api.js';

const NO_STORE = { 'cache-control': 'no-store' };

// POST /realtime/ticket: a 30-second ticket for the realtime socket. The browser
// can't call the API itself, so this asks the API with the session cookie.
export async function POST({ fetch, locals }) {
	if (!locals.user) return json({ error: 'Log in to play.' }, { status: 401, headers: NO_STORE });
	const result = await api(fetch, '/api/tickets', { method: 'POST' });
	if (!result.ok) return json({ error: result.data.error }, { status: result.status, headers: NO_STORE });
	return json({ ticket: result.data.ticket, expiresAt: result.data.expiresAt }, { headers: NO_STORE });
}
