import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isRedirect } from '@sveltejs/kit';
import { decodeOauthCookie, encodeOauthCookie, newState, redirectToGithub, sameState } from './oauth.js';

test('redirectToGithub sends the browser to GitHub (an external redirect SvelteKit allows)', () => {
	let thrown;
	try {
		redirectToGithub({ clientId: 'Ov23liExample', origin: 'https://arcade.example', state: 'st4te' });
	} catch (err) {
		thrown = err;
	}
	assert.ok(isRedirect(thrown), `expected a redirect, got ${thrown}`);
	assert.equal(thrown.status, 302);
	const url = new URL(thrown.location);
	assert.equal(url.origin + url.pathname, 'https://github.com/login/oauth/authorize');
	assert.equal(url.searchParams.get('client_id'), 'Ov23liExample');
	assert.equal(url.searchParams.get('redirect_uri'), 'https://arcade.example/login/github/callback');
	assert.equal(url.searchParams.get('scope'), 'read:user user:email');
	assert.equal(url.searchParams.get('state'), 'st4te');
});

test('the OAuth cookie round-trips state and redirectTo', () => {
	const value = encodeOauthCookie({ state: 'abc123', redirectTo: '/games/the-mind/x?y=1' });
	assert.match(value, /^[A-Za-z0-9_-]+$/);
	assert.deepEqual(decodeOauthCookie(value), { state: 'abc123', redirectTo: '/games/the-mind/x?y=1' });
});

test('a damaged or missing cookie decodes to null', () => {
	assert.equal(decodeOauthCookie('garbage'), null);
	assert.equal(decodeOauthCookie(''), null);
	assert.equal(decodeOauthCookie(undefined), null);
	assert.equal(decodeOauthCookie(Buffer.from('{"state":5}').toString('base64url')), null);
});

test('sameState compares exactly', () => {
	assert.equal(sameState('a', 'a'), true);
	assert.equal(sameState('a', 'b'), false);
	assert.equal(sameState('a', 'ab'), false);
	assert.equal(sameState('a', null), false);
	assert.equal(sameState(undefined, undefined), false);
});

test('newState is 32 random bytes in base64url', () => {
	const a = newState();
	assert.match(a, /^[A-Za-z0-9_-]{43}$/);
	assert.notEqual(a, newState());
});
