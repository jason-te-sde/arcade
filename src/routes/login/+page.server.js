import { fail, redirect } from '@sveltejs/kit';
import { api } from '#lib/server/api.js';
import { SESSION_COOKIE, safeRedirect, sessionCookieOptions } from '#lib/server/session.js';

export function load({ locals, url }) {
	const redirectTo = safeRedirect(url.searchParams.get('redirectTo'));
	if (locals.user) redirect(303, redirectTo);
	return { redirectTo };
}

export const actions = {
	default: async function ({ request, fetch, cookies, url }) {
		const form = await request.formData();
		const email = String(form.get('email') ?? '').trim();
		const password = String(form.get('password') ?? '');

		if (!email || !password) {
			return fail(400, { email, message: 'Enter your email and password.' });
		}

		const result = await api(fetch, '/api/auth/login', { method: 'POST', body: { email, password } });
		if (!result.ok) {
			const message = result.status === 401 ? "Wrong email or password." : result.data.error;
			return fail(result.status, { email, message });
		}

		cookies.set(SESSION_COOKIE, result.data.sessionId, sessionCookieOptions(url, result.data.expiresAt));
		redirect(303, safeRedirect(url.searchParams.get('redirectTo')));
	}
};
