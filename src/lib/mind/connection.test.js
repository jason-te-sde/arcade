import { afterEach, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileModule } from 'svelte/compiler';

// connection.svelte.js uses runes, so compile it the way SvelteKit would, then load it
// from a data: URL with its imports pointed at absolute URLs.
async function loadMindConnection() {
	const file = new URL('./connection.svelte.js', import.meta.url);
	const { js } = compileModule(readFileSync(file, 'utf8'), { generate: 'client', filename: file.pathname });
	const code = js.code
		.replaceAll(/from '(\.\/[^']+)'/g, (_, path) => `from '${new URL(path, file).href}'`)
		.replaceAll(/from '(svelte\/[^']+)'/g, (_, spec) => `from '${import.meta.resolve(spec)}'`);
	const module = await import(`data:text/javascript,${encodeURIComponent(code)}`);
	return module.MindConnection;
}

class FakeWebSocket {
	static OPEN = 1;
	/** @type {FakeWebSocket[]} */
	static made = [];
	constructor(url) {
		this.url = url;
		this.readyState = 0;
		this.sent = [];
		this.closedWith = null;
		FakeWebSocket.made.push(this);
	}
	send(text) {
		this.sent.push(JSON.parse(text));
	}
	close(code, reason) {
		this.closedWith = { code, reason };
		this.readyState = 3;
	}
	// what the server does
	open() {
		this.readyState = 1;
		this.onopen?.();
	}
	receive(type, payload) {
		this.onmessage?.({ data: JSON.stringify({ type, payload }) });
	}
}

const MindConnection = await loadMindConnection();
const flush = () => new Promise((resolve) => setImmediate(resolve));

beforeEach(() => {
	FakeWebSocket.made = [];
	globalThis.WebSocket = /** @type {any} */ (FakeWebSocket);
	mock.timers.enable({ apis: ['setTimeout'] });
});

afterEach(() => {
	mock.timers.reset();
	delete globalThis.WebSocket;
});

/** A connection that has authenticated and joined, on its first socket */
async function joined() {
	const conn = new MindConnection({
		roomId: 'room1',
		realtimeUrl: 'http://localhost:3001',
		fetchTicket: async () => 'ticket'
	});
	await flush();
	const ws = FakeWebSocket.made[0];
	ws.open();
	ws.receive('welcome', { userId: 'u1', username: 'ana' });
	assert.equal(conn.status, 'open');
	assert.deepEqual(ws.sent.at(-1), { type: 'join', payload: { roomId: 'room1' } });
	return { conn, ws };
}

// On Render the close frame never arrives: the browser sees 1006 about 20 seconds later.
test('a closing message for 4000 stops at once and never reconnects', async () => {
	const { conn, ws } = await joined();
	ws.receive('closing', { code: 4000, reason: 'Opened in another tab' });

	assert.equal(conn.status, 'closed');
	assert.equal(conn.error, 'This game is open in another tab or window.');
	assert.ok(ws.closedWith, 'the page closes the socket itself');

	ws.onclose?.({ code: 1006 }); // the proxy's late abnormal close changes nothing
	mock.timers.tick(60_000);
	await flush();
	assert.equal(conn.status, 'closed');
	assert.equal(FakeWebSocket.made.length, 1);
});

test('a closing message for 4004 keeps the error and stops', async () => {
	const { conn, ws } = await joined();
	ws.receive('error', { code: 'room_not_found', message: "That room doesn't exist." });
	ws.receive('closing', { code: 4004, reason: 'Room not found' });

	assert.equal(conn.status, 'closed');
	assert.equal(conn.error, "That room doesn't exist.");
	mock.timers.tick(60_000);
	await flush();
	assert.equal(FakeWebSocket.made.length, 1);
});

test('a closing message for 1013 reconnects right away with backoff', async () => {
	const { conn, ws } = await joined();
	ws.receive('closing', { code: 1013, reason: 'Try again later' });

	assert.equal(conn.status, 'reconnecting');
	assert.ok(ws.closedWith);
	mock.timers.tick(1000);
	await flush();
	assert.equal(FakeWebSocket.made.length, 2);
	conn.destroy();
});

test('a normal close without a closing message still reconnects', async () => {
	const { conn, ws } = await joined();
	ws.onclose?.({ code: 1006 });
	assert.equal(conn.status, 'reconnecting');
	mock.timers.tick(1000);
	await flush();
	assert.equal(FakeWebSocket.made.length, 2);
	conn.destroy();
});
