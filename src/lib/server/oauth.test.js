import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeOauthCookie, encodeOauthCookie, newState, sameState } from './oauth.js';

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
