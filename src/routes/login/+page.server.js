import { fail, redirect } from '@sveltejs/kit';
import { GITHUB_CLIENT_ID } from '$app/env/private';
import { api } from '#lib/server/api.js';
import { SESSION_COOKIE, safeRedirect, sessionCookieOptions } from '#lib/server/session.js';

const GITHUB_ERRORS = {
	email_in_use: 'An account with this email already exists. Log in with your password.',
	no_verified_email: 'Your GitHub account has no verified email address.',
	github_state: "That GitHub login expired or didn't start here. Please try again.",
	github_cancelled: 'GitHub login was cancelled.',
	github_off: "GitHub login isn't set up on this site yet. Use your email and password.",
	github_failed: "GitHub login didn't work. Please try again."
};

export function load({ locals, url }) {
	const redirectTo = safeRedirect(url.searchParams.get('redirectTo'));
	if (locals.user) redirect(303, redirectTo);
	const githubError = GITHUB_ERRORS[url.searchParams.get('error') ?? ''] ?? null;
	return { redirectTo, githubError, githubEnabled: Boolean(GITHUB_CLIENT_ID) };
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
