import { json } from '@sveltejs/kit';
import { api, isGameId } from '#lib/server/api.js';

const NO_STORE = { 'cache-control': 'no-store' };

// Polled by the game page. 204 if nothing changed since ?version=N, otherwise the game.
export async function GET({ params, url, fetch }) {
	if (!isGameId(params.id)) return json({ error: 'Game not found' }, { status: 404 });

	const result = await api(fetch, `/api/games/${params.id}`);
	if (!result.ok) return json(result.data, { status: result.status, headers: NO_STORE });

	const known = url.searchParams.get('version');
	if (known !== null && Number(known) === result.data.version) {
		return new Response(null, { status: 204, headers: NO_STORE });
	}
	return json(result.data, { headers: NO_STORE });
}
