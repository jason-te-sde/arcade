import { redirect } from '@sveltejs/kit';
import { api } from '#lib/server/api.js';
import { SESSION_COOKIE, safeRedirect, sessionCookieOptions } from '#lib/server/session.js';
import { OAUTH_COOKIE, decodeOauthCookie, oauthCookieOptions, sameState } from '#lib/server/oauth.js';

const ERRORS_BY_STATUS = { 409: 'email_in_use', 400: 'no_verified_email' };

// GET /login/github/callback?code=...&state=...: GitHub sends the user back here.
// The code is handed to the API, which swaps it for a token on the server.
export async function GET({ url, cookies, fetch }) {
	const saved = decodeOauthCookie(cookies.get(OAUTH_COOKIE));
	cookies.delete(OAUTH_COOKIE, oauthCookieOptions(url));

	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state');
	if (!saved || !sameState(state, saved.state)) redirect(303, '/login?error=github_state');
	// the user pressed "Cancel" on GitHub
	if (!code) redirect(303, `/login?error=github_cancelled&redirectTo=${encodeURIComponent(saved.redirectTo)}`);

	const result = await api(fetch, '/api/auth/github', {
		method: 'POST',
		body: { code, redirectUri: `${url.origin}/login/github/callback` }
	});
	if (!result.ok) {
		const error = ERRORS_BY_STATUS[result.status] ?? 'github_failed';
		redirect(303, `/login?error=${error}&redirectTo=${encodeURIComponent(saved.redirectTo)}`);
	}

	cookies.set(SESSION_COOKIE, result.data.sessionId, sessionCookieOptions(url, result.data.expiresAt));
	redirect(303, safeRedirect(saved.redirectTo));
}
