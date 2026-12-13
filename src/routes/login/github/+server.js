import { redirect } from '@sveltejs/kit';
import { GITHUB_CLIENT_ID } from '$app/env/private';
import { safeRedirect } from '#lib/server/session.js';
import { OAUTH_COOKIE, encodeOauthCookie, newState, oauthCookieOptions } from '#lib/server/oauth.js';

// GET /login/github?redirectTo=/somewhere: start "Continue with GitHub"
export function GET({ url, cookies, locals }) {
	const redirectTo = safeRedirect(url.searchParams.get('redirectTo'));
	if (locals.user) redirect(303, redirectTo);
	if (!GITHUB_CLIENT_ID) redirect(303, '/login?error=github_off');

	const state = newState();
	cookies.set(OAUTH_COOKIE, encodeOauthCookie({ state, redirectTo }), oauthCookieOptions(url));

	const authorize = new URL('https://github.com/login/oauth/authorize');
	authorize.searchParams.set('client_id', GITHUB_CLIENT_ID);
	authorize.searchParams.set('redirect_uri', `${url.origin}/login/github/callback`);
	authorize.searchParams.set('scope', 'read:user user:email');
	authorize.searchParams.set('state', state);
	authorize.searchParams.set('allow_signup', 'true');
	redirect(302, authorize.toString());
}
