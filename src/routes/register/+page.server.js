import { fail, redirect } from '@sveltejs/kit';
import { GITHUB_CLIENT_ID } from '$app/env/private';
import { api } from '#lib/server/api.js';
import { SESSION_COOKIE, safeRedirect, sessionCookieOptions } from '#lib/server/session.js';

export function load({ locals, url }) {
	const redirectTo = safeRedirect(url.searchParams.get('redirectTo'));
	if (locals.user) redirect(303, redirectTo);
	return { redirectTo, githubEnabled: Boolean(GITHUB_CLIENT_ID) };
}

export const actions = {
	default: async function ({ request, fetch, cookies, url }) {
		const form = await request.formData();
		const email = String(form.get('email') ?? '').trim();
		const username = String(form.get('username') ?? '').trim();
		const password = String(form.get('password') ?? '');
		const confirm = String(form.get('confirm') ?? '');

		if (!email || !username || !password) {
			return fail(400, { email, username, message: 'Fill in every field.' });
		}
		if (password !== confirm) {
			return fail(400, { email, username, message: "The two passwords don't match." });
		}

		const signup = await api(fetch, '/api/auth/signup', {
			method: 'POST',
			body: { email, username, password }
		});
		if (!signup.ok) {
			return fail(signup.status, { email, username, message: signup.data.error });
		}

		// log in right away
		const login = await api(fetch, '/api/auth/login', { method: 'POST', body: { email, password } });
		if (!login.ok) {
			redirect(303, '/login');
		}
		cookies.set(SESSION_COOKIE, login.data.sessionId, sessionCookieOptions(url, login.data.expiresAt));
		redirect(303, safeRedirect(url.searchParams.get('redirectTo')));
	}
};
