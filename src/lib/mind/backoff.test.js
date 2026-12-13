import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backoffDelay } from './backoff.js';
import { healthUrl, socketUrl } from './urls.js';

test('backoffDelay doubles from 1 s and stays at 10 s', () => {
	assert.deepEqual(
		[0, 1, 2, 3, 4, 5, 6].map(backoffDelay),
		[1000, 2000, 4000, 8000, 10000, 10000, 10000]
	);
});

test('socketUrl turns the realtime service address into a ws(s) URL', () => {
	assert.equal(socketUrl('https://rt.onrender.com'), 'wss://rt.onrender.com/');
	assert.equal(socketUrl('http://localhost:3001/'), 'ws://localhost:3001/');
	assert.equal(socketUrl('wss://already.example'), 'wss://already.example/');
});

test('healthUrl is the http(s) health endpoint', () => {
	assert.equal(healthUrl('https://rt.onrender.com/'), 'https://rt.onrender.com/health');
	assert.equal(healthUrl('ws://localhost:3001'), 'http://localhost:3001/health');
});
