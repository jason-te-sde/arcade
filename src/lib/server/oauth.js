import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

// Server-only helpers for "Continue with GitHub".
// The state value is stored in an httpOnly cookie before the redirect to GitHub
// and must come back unchanged, so another site can't start a login for our user.

export const OAUTH_COOKIE = 'oauth_state';

export function newState() {
	return randomBytes(32).toString('base64url');
}

export function encodeOauthCookie({ state, redirectTo }) {
	return Buffer.from(JSON.stringify({ state, redirectTo })).toString('base64url');
}

export function decodeOauthCookie(value) {
	if (typeof value !== 'string' || value === '') return null;
	try {
		const data = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
		if (typeof data?.state !== 'string' || typeof data?.redirectTo !== 'string') return null;
		return { state: data.state, redirectTo: data.redirectTo };
	} catch {
		return null;
	}
}

// Constant-time comparison (hashing first so different lengths don't throw)
export function sameState(a, b) {
	if (typeof a !== 'string' || typeof b !== 'string' || a === '' || b === '') return false;
	return timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());
}

export function oauthCookieOptions(url) {
	return {
		path: '/login/github',
		httpOnly: true,
		secure: url.protocol === 'https:',
		sameSite: /** @type {const} */ ('lax'),
		maxAge: 600
	};
}
