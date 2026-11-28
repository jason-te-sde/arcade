import { fail, redirect } from '@sveltejs/kit';
import { api, isGameId } from '#lib/server/api.js';

const LOGIN = `/login?redirectTo=${encodeURIComponent('/games/battleship')}`;

export function load({ fetch }) {
	// not awaited, so the page can show a loading state while the list streams in
	const lobby = api(fetch, '/api/games').then((result) =>
		result.ok ? { ok: true, ...result.data } : { ok: false, status: result.status, error: result.data.error }
	);
	return { lobby };
}

async function createGame(fetch, locals, opponent) {
	if (!locals.user) redirect(303, LOGIN);
	const result = await api(fetch, '/api/games', { method: 'POST', body: { opponent } });
	if (!result.ok) return fail(result.status, { message: result.data.error });
	redirect(303, `/games/battleship/${result.data.id}`);
}

export const actions = {
	create: async function ({ fetch, locals }) {
		return createGame(fetch, locals, 'human');
	},

	challengeAi: async function ({ fetch, locals }) {
		return createGame(fetch, locals, 'ai');
	},

	join: async function ({ request, fetch, locals }) {
		if (!locals.user) redirect(303, LOGIN);
		const gameId = String((await request.formData()).get('gameId') ?? '');
		if (!isGameId(gameId)) return fail(400, { message: "That game doesn't exist." });

		const result = await api(fetch, `/api/games/${gameId}/players`, { method: 'POST' });
		if (!result.ok) return fail(result.status, { message: result.data.error });
		redirect(303, `/games/battleship/${gameId}`);
	}
};
