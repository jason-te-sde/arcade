import { fail, redirect } from '@sveltejs/kit';
import { api, isGameId } from '#lib/server/api.js';

const LOGIN = `/login?redirectTo=${encodeURIComponent('/games/the-mind')}`;

export function load({ fetch }) {
	// not awaited, so the page shows a loading state while the list streams in
	const lobby = api(fetch, '/api/mind').then((result) =>
		result.ok ? { ok: true, ...result.data } : { ok: false, status: result.status, error: result.data.error }
	);
	return { lobby };
}

export const actions = {
	create: async function ({ fetch, locals }) {
		if (!locals.user) redirect(303, LOGIN);
		const result = await api(fetch, '/api/mind', { method: 'POST' });
		if (!result.ok) return fail(result.status, { message: result.data.error });
		redirect(303, `/games/the-mind/${result.data.id}`);
	},

	join: async function ({ request, fetch, locals }) {
		if (!locals.user) redirect(303, LOGIN);
		const roomId = String((await request.formData()).get('roomId') ?? '');
		if (!isGameId(roomId)) return fail(400, { message: "That room doesn't exist." });
		const result = await api(fetch, `/api/mind/${roomId}/members`, { method: 'POST' });
		if (!result.ok && result.data.error !== 'You are already in this room') {
			return fail(result.status, { message: result.data.error });
		}
		redirect(303, `/games/the-mind/${roomId}`);
	}
};
