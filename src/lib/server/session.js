export const SESSION_COOKIE = 'sid';

export function sessionCookieOptions(url, expiresAt) {
	const maxAge = expiresAt
		? Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000))
		: 60 * 60 * 24 * 7;
	return {
		path: '/',
		httpOnly: true,
		// https on Render; plain http is allowed for localhost
		secure: url.protocol === 'https:',
		sameSite: /** @type {const} */ ('lax'),
		maxAge
	};
}

// Only allow redirects to paths on this site
export function safeRedirect(value, fallback = '/games/battleship') {
	if (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) {
		return value;
	}
	return fallback;
}
