import { json } from '@sveltejs/kit';
import { api, isGameId } from '#lib/server/api.js';

// POST { x, y }: forwards the shot to the API
export async function POST({ params, request, fetch }) {
	if (!isGameId(params.id)) return json({ error: 'Game not found' }, { status: 404 });

	let body;
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Send the shot as JSON: { "x": 0, "y": 0 }' }, { status: 400 });
	}

	const result = await api(fetch, `/api/games/${params.id}/shots`, {
		method: 'POST',
		body: { x: body?.x, y: body?.y }
	});
	return json(result.data, { status: result.status });
}
