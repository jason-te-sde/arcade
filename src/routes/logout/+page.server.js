import { redirect } from '@sveltejs/kit';
import { api } from '#lib/server/api.js';
import { SESSION_COOKIE } from '#lib/server/session.js';

export function load() {
	redirect(303, '/');
}

export const actions = {
	default: async function ({ fetch, cookies }) {
		await api(fetch, '/api/auth/logout', { method: 'POST' });
		cookies.delete(SESSION_COOKIE, { path: '/' });
		redirect(303, '/');
	}
};
