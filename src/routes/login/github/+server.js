import { redirect } from '@sveltejs/kit';
import { GITHUB_CLIENT_ID } from '$app/env/private';
import { safeRedirect } from '#lib/server/session.js';
import { OAUTH_COOKIE, encodeOauthCookie, newState, oauthCookieOptions, redirectToGithub } from '#lib/server/oauth.js';

// GET /login/github?redirectTo=/somewhere: start "Continue with GitHub"
export function GET({ url, cookies, locals }) {
	const redirectTo = safeRedirect(url.searchParams.get('redirectTo'));
	if (locals.user) redirect(303, redirectTo);
	if (!GITHUB_CLIENT_ID) redirect(303, '/login?error=github_off');

	const state = newState();
	cookies.set(OAUTH_COOKIE, encodeOauthCookie({ state, redirectTo }), oauthCookieOptions(url));
	redirectToGithub({ clientId: GITHUB_CLIENT_ID, origin: url.origin, state });
}
