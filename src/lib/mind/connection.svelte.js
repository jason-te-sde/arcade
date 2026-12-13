import { backoffDelay } from './backoff.js';
import { socketUrl } from './urls.js';

/**
 * The live connection to one room of The Mind.
 *
 * Gets a ticket from our own server, opens the socket, authenticates, joins
 * the room, and reconnects with backoff (with a new ticket each time) when
 * the connection drops. The server's state is the only truth: every `state`
 * message replaces the old one, unless its version is older than what we
 * already have (a message that arrived late).
 */
export class MindConnection {
	/** @type {'connecting' | 'waking' | 'open' | 'reconnecting' | 'closed'} */
	status = $state('connecting');
	/** @type {any} */
	presence = $state(null);
	/** @type {any} */
	state = $state(null);
	error = $state('');
	announcement = $state('');
	interrupted = $state(false);
	/** true from a play until the server answers, so a double click can't send a stale card */
	pending = $state(false);

	#roomId;
	#url;
	#fetchTicket;
	/** @type {WebSocket | null} */
	#ws = null;
	#attempt = 0;
	#everOpened = false;
	#acceptAnyVersion = true;
	#destroyed = false;
	/** @type {ReturnType<typeof setTimeout> | null} */
	#retryTimer = null;

	/**
	 * @param {{ roomId: string, realtimeUrl: string, fetchTicket: () => Promise<string> }} options
	 * fetchTicket throws an error with `status` 401 when the user is logged out.
	 */
	constructor({ roomId, realtimeUrl, fetchTicket }) {
		this.#roomId = roomId;
		this.#url = socketUrl(realtimeUrl);
		this.#fetchTicket = fetchTicket;
		this.#open();
	}

	start() {
		this.#send('start', {});
	}

	/** @param {number} card */
	play(card) {
		if (this.pending) return;
		this.error = '';
		if (this.#send('play', { card })) this.pending = true;
	}

	destroy() {
		this.#destroyed = true;
		if (this.#retryTimer) clearTimeout(this.#retryTimer);
		this.#ws?.close(1000, 'Left the page');
		this.#ws = null;
	}

	#send(type, payload) {
		if (this.#ws?.readyState === WebSocket.OPEN) {
			this.#ws.send(JSON.stringify({ type, payload }));
			return true;
		}
		this.error = 'Not connected right now. Your move was not sent.';
		return false;
	}

	async #open() {
		if (this.#destroyed) return;
		let ticket;
		try {
			ticket = await this.#fetchTicket();
		} catch (err) {
			if (/** @type {any} */ (err)?.status === 401) {
				this.status = 'closed';
				this.error = 'Your login has expired. Log in again to keep playing.';
				return;
			}
			return this.#retry();
		}
		if (this.#destroyed) return;

		let ws;
		try {
			ws = new WebSocket(this.#url);
		} catch {
			return this.#retry();
		}
		this.#ws = ws;
		ws.onopen = () => ws.send(JSON.stringify({ type: 'auth', payload: { ticket } }));
		ws.onmessage = (event) => {
			if (this.#ws !== ws) return;
			try {
				this.#handle(JSON.parse(event.data));
			} catch {
				// ignore anything that isn't our JSON
			}
		};
		ws.onclose = (event) => {
			if (this.#ws !== ws) return;
			this.#ws = null;
			this.pending = false;
			this.#closed(event.code);
		};
	}

	#retry() {
		if (this.#destroyed) return;
		this.#attempt++;
		if (this.#everOpened) this.status = 'reconnecting';
		else if (this.#attempt >= 2) this.status = 'waking';
		else this.status = 'connecting';
		this.#retryTimer = setTimeout(() => this.#open(), backoffDelay(this.#attempt - 1));
	}

	/** @param {number} code */
	#closed(code) {
		if (this.#destroyed) return;
		if (code === 4000) {
			this.status = 'closed';
			this.error = 'This game is open in another tab or window.';
		} else if (code === 4003 || code === 4004) {
			this.status = 'closed';
			if (!this.error) this.error = "You can't play in this room.";
		} else {
			this.#retry();
		}
	}

	/** @param {{ type: string, payload: any }} message */
	#handle({ type, payload }) {
		if (type === 'welcome') {
			this.#everOpened = true;
			this.#attempt = 0;
			// after a reconnect the service may have restarted and counts versions from 0 again
			this.#acceptAnyVersion = true;
			this.status = 'open';
			this.error = '';
			this.#ws?.send(JSON.stringify({ type: 'join', payload: { roomId: this.#roomId } }));
		} else if (type === 'presence') {
			this.#announcePresence(this.presence, payload);
			this.presence = payload;
		} else if (type === 'state') {
			if (!this.#acceptAnyVersion && this.state && payload.version <= this.state.version) return;
			this.#acceptAnyVersion = false;
			this.#announceState(this.state, payload);
			this.state = payload;
			this.pending = false;
		} else if (type === 'error') {
			this.pending = false;
			if (payload.code === 'interrupted') this.interrupted = true;
			this.error = payload.message;
		} else if (type === 'closing') {
			// The service is closing this socket with a code. Render's proxy drops the
			// close frame (the browser would only see 1006, 20 seconds later), so act on
			// the code now and close from this side.
			const ws = this.#ws;
			this.#ws = null;
			this.pending = false;
			ws?.close(1000, 'Closed by the service');
			this.#closed(payload.code);
		}
	}

	#announcePresence(before, after) {
		if (!before || !after) return;
		const parts = [];
		for (const member of after.members) {
			const old = before.members.find((m) => m.userId === member.userId);
			if (!old) parts.push(`${member.username} joined the room.`);
			else if (old.connected && !member.connected) parts.push(`${member.username} disconnected.`);
			else if (!old.connected && member.connected) {
				parts.push(after.status === 'waiting' ? `${member.username} is here.` : `${member.username} is back.`);
			}
		}
		if (parts.length) this.announcement = parts.join(' ');
	}

	#announceState(before, after) {
		const game = after.game;
		if (!game) return;
		const old = before?.game;
		const parts = [];
		if (!old || old.level !== game.level) {
			parts.push(`Level ${game.level} of ${game.levels}. Your cards: ${game.yourHand?.join(', ') || 'none'}.`);
		} else if (game.lastPlay && (game.pileCount !== old.pileCount || game.lives !== old.lives)) {
			const play = game.lastPlay;
			parts.push(`${play.username} played ${play.card}.`);
			if (play.mistake) {
				const lost = play.discarded.map((d) => `${d.username}'s ${d.card}`).join(', ');
				parts.push(`Too high! A life is lost. Discarded: ${lost}.`);
			}
		}
		if (game.status === 'level-complete' && old?.status !== 'level-complete') parts.push('Level cleared!');
		if (game.paused && !old?.paused) {
			const names = game.waitingFor.map((w) => w.username);
			parts.push(`Paused until ${names.join(' and ')} ${names.length === 1 ? 'is' : 'are'} back.`);
		}
		const removed = game.players.filter((p) => p.removed && !old?.players.find((o) => o.userId === p.userId)?.removed);
		for (const p of removed) parts.push(`${p.username} left the game. Their cards were discarded.`);
		if (!game.paused && old?.paused && !game.outcome) {
			parts.push(removed.length > 0 ? 'Play on.' : 'Everyone is back. Play on.');
		}
		if (game.outcome && !old?.outcome) {
			parts.push(
				game.outcome === 'won'
					? 'You cleared every level. The team wins!'
					: game.outcome === 'lost'
						? 'Out of lives. The team lost.'
						: 'Not enough players left. The game is over.'
			);
		}
		if (parts.length) this.announcement = parts.join(' ');
	}
}
