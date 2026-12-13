import { api } from '#lib/server/api.js';

export function load({ fetch }) {
	const scores = api(fetch, '/api/high-scores').then((result) =>
		result.ok ? { ok: true, scores: result.data.scores } : { ok: false, error: result.data.error }
	);
	return { scores };
}
