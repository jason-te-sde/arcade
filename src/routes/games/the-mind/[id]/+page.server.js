import { error, fail, redirect } from '@sveltejs/kit';
import { api, isGameId } from '#lib/server/api.js';

function loginRedirect(url) {
	redirect(303, `/login?redirectTo=${encodeURIComponent(url.pathname)}`);
}

export async function load({ params, fetch, locals, url }) {
	if (!isGameId(params.id)) error(404, 'Room not found');
	if (!locals.user) loginRedirect(url);

	const result = await api(fetch, `/api/mind/${params.id}`);
	if (!result.ok) {
		if (result.status === 401) loginRedirect(url);
		// 409: the game started without you
		error(result.status === 400 ? 404 : result.status, result.data.error);
	}
	return { room: result.data };
}

export const actions = {
	join: async function ({ params, fetch, locals, url }) {
		if (!locals.user) loginRedirect(url);
		const result = await api(fetch, `/api/mind/${params.id}/members`, { method: 'POST' });
		if (!result.ok) return fail(result.status, { message: result.data.error });
		return { joined: true };
	}
};
