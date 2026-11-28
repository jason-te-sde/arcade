import { error, fail, redirect } from '@sveltejs/kit';
import { api, isGameId } from '#lib/server/api.js';

export async function load({ params, fetch }) {
	if (!isGameId(params.id)) error(404, 'Game not found');

	const result = await api(fetch, `/api/games/${params.id}`);
	if (!result.ok) {
		error(result.status === 400 ? 404 : result.status, result.data.error);
	}
	return { game: result.data };
}

function requireLogin(locals, id) {
	if (!locals.user) redirect(303, `/login?redirectTo=${encodeURIComponent(`/games/battleship/${id}`)}`);
}

export const actions = {
	join: async function ({ params, fetch, locals }) {
		requireLogin(locals, params.id);
		const result = await api(fetch, `/api/games/${params.id}/players`, { method: 'POST' });
		if (!result.ok) return fail(result.status, { message: result.data.error });
		return { message: 'You joined the game. Your opponent fires first.' };
	},

	challengeAi: async function ({ params, fetch, locals }) {
		requireLogin(locals, params.id);
		const result = await api(fetch, '/api/games', { method: 'POST', body: { opponent: 'ai' } });
		if (!result.ok) return fail(result.status, { message: result.data.error });
		redirect(303, `/games/battleship/${result.data.id}`);
	},

	// fallback when JavaScript is off (squares are submit buttons with value "x,y")
	shoot: async function ({ request, params, fetch, locals }) {
		requireLogin(locals, params.id);
		const form = await request.formData();
		const [x, y] = String(form.get('square') ?? '')
			.split(',')
			.map((part) => (part === '' ? NaN : Number(part)));
		const result = await api(fetch, `/api/games/${params.id}/shots`, { method: 'POST', body: { x, y } });
		if (!result.ok) return fail(result.status, { message: result.data.error });
		return { shot: result.data.shot, reply: result.data.reply };
	}
};
