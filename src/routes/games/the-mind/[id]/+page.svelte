<script>
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { PUBLIC_REALTIME_URL } from '$app/env/public';
	import { MindConnection } from '#lib/mind/connection.svelte.js';
	import Announcer from '#lib/components/mind/Announcer.svelte';
	import Hand from '#lib/components/mind/Hand.svelte';
	import PauseBanner from '#lib/components/mind/PauseBanner.svelte';
	import PlayerList from '#lib/components/mind/PlayerList.svelte';
	import Table from '#lib/components/mind/Table.svelte';

	let { data, form } = $props();

	let room = $derived(data.room);
	let roomId = $derived(data.room.id);
	let me = $derived(data.user?.username ?? '');
	let shouldConnect = $derived(data.room.isMember && data.room.status !== 'finished');

	/** @type {MindConnection | null} */
	let connection = $state(null);
	let setupError = $state('');

	async function fetchTicket() {
		const res = await fetch(resolve('/realtime/ticket'), { method: 'POST' });
		if (!res.ok) {
			const err = /** @type {Error & { status?: number }} */ (new Error('No ticket'));
			err.status = res.status;
			throw err;
		}
		return (await res.json()).ticket;
	}

	// One socket while you're a member of a room that isn't over
	$effect(() => {
		if (!shouldConnect) return;
		if (!PUBLIC_REALTIME_URL) {
			setupError = 'The game server address is not set up (PUBLIC_REALTIME_URL).';
			return;
		}
		const live = new MindConnection({ roomId, realtimeUrl: PUBLIC_REALTIME_URL, fetchTicket });
		connection = live;
		return () => {
			live.destroy();
			connection = null;
		};
	});

	let presence = $derived(connection?.presence ?? null);
	let live = $derived(connection?.state ?? null);
	let game = $derived(live?.game ?? null);
	let status = $derived(presence?.status ?? live?.status ?? room.status);
	let members = $derived(
		presence?.members ?? room.members.map((m) => ({ ...m, connected: false }))
	);
	let maxLives = $derived(game ? game.players.length : 0);

	const CONNECTION_TEXT = {
		connecting: 'Connecting to the game server...',
		waking: 'Waking up the game server. On the free hosting plan this can take up to a minute...',
		reconnecting: 'Connection lost. Reconnecting...'
	};
	let connectionText = $derived(connection ? (CONNECTION_TEXT[connection.status] ?? '') : '');

	let playBlocked = $derived(
		!game
			? ''
			: connection?.status !== 'open'
				? 'Waiting for the connection to come back.'
				: game.paused
					? 'The game is paused until everyone is back.'
					: game.status === 'level-complete'
						? 'Level cleared. The next level is being dealt.'
						: game.status !== 'playing'
							? 'The game is over.'
							: ''
	);

	// Invite link
	let shareUrl = $derived(page.url.origin + page.url.pathname);
	let copied = $state('');

	async function copyLink() {
		try {
			await navigator.clipboard.writeText(shareUrl);
			copied = 'Link copied.';
		} catch {
			copied = 'Select the link and copy it.';
			/** @type {HTMLInputElement | null} */ (document.getElementById('share-link'))?.select();
		}
	}

	let joining = $state(false);

	const OUTCOME_TEXT = {
		won: 'You cleared every level. The team wins!',
		lost: 'Out of lives. The team lost this time.',
		abandoned: 'The game ended early because too few players were left.'
	};

	let finalOutcome = $derived(game?.outcome ?? room.result?.outcome ?? null);
</script>

<svelte:head>
	<title>The Mind{status === 'in_progress' ? ' (playing)' : ''} | Jason Te</title>
</svelte:head>

<p class="back"><a href={resolve('/games/the-mind')}>← All rooms</a></p>
<h1>The Mind</h1>

{#if setupError}
	<p class="notice error" role="alert">{setupError}</p>
{/if}
{#if connectionText}
	<p class="notice connection" role="status"><span class="spinner" aria-hidden="true"></span>{connectionText}</p>
{/if}
{#if connection?.error}
	<p class="notice error" role="alert">{connection.error}</p>
{/if}
{#if form?.message}
	<p class="notice error" role="alert">{form.message}</p>
{/if}

{#if status === 'waiting'}
	<section aria-labelledby="room-heading" class="waiting">
		<h2 id="room-heading">Waiting room</h2>

		{#if room.isMember}
			<div class="share">
				<label for="share-link">Invite up to 3 friends with this link</label>
				<div class="share-row">
					<input id="share-link" readonly value={shareUrl} onfocus={(e) => e.currentTarget.select()} />
					<button class="button secondary" onclick={copyLink}>Copy link</button>
				</div>
				<p class="hint" aria-live="polite">{copied}</p>
			</div>
		{:else if room.canJoin}
			<form method="POST" action="?/join" use:enhance={() => {
				joining = true;
				return async ({ update }) => {
					await update();
					joining = false;
				};
			}}>
				<p>{room.members.map((m) => m.username).join(', ')} {room.members.length === 1 ? 'is' : 'are'} waiting for players.</p>
				<button class="button" disabled={joining}>{joining ? 'Joining...' : 'Join this room'}</button>
			</form>
		{:else}
			<p class="notice">This room is full.</p>
		{/if}

		<h3>Players ({members.length} of {room.maxPlayers})</h3>
		<PlayerList players={members} you={me} label="Players in this room" />

		{#if room.isMember}
			<div class="start">
				<button class="button" onclick={() => connection?.start()} disabled={!presence?.canStart || connection?.status !== 'open'}>
					Start the game
				</button>
				<p class="hint">
					Any player can start once {room.minPlayers} to {room.maxPlayers} players are connected. Anyone who isn't
					connected at that moment is left out of the game.
				</p>
			</div>
		{/if}
	</section>
{:else if status === 'in_progress' && game}
	{#if game.paused}
		<PauseBanner waitingFor={game.waitingFor} version={live.version} />
	{/if}

	<div class="game">
		<Table {game} {maxLives} />
		<div class="side">
			<Hand
				hand={game.yourHand}
				disabled={playBlocked !== ''}
				reason={playBlocked}
				pending={connection?.pending ?? false}
				onplay={(card) => connection?.play(card)}
			/>
			<section aria-labelledby="players-heading">
				<h2 id="players-heading">Players</h2>
				<PlayerList players={game.players} you={me} showCards label="Players and how many cards they hold" />
			</section>
		</div>
	</div>
{:else if status === 'finished'}
	<section class="result" aria-labelledby="result-heading">
		<h2 id="result-heading">
			{finalOutcome === 'won' ? 'Victory' : finalOutcome === 'lost' ? 'Game over' : 'Game stopped'}
		</h2>
		{#if connection?.interrupted}
			<p>The game server restarted during this game, so it was stopped and saved as unfinished.</p>
		{:else if finalOutcome}
			<p>{OUTCOME_TEXT[finalOutcome]}</p>
		{/if}
		{#if game}
			<p>Reached level {game.level} of {game.levels} with {game.lives} {game.lives === 1 ? 'life' : 'lives'} left.</p>
		{:else if room.result?.levelReached}
			<p>
				Reached level {room.result.levelReached} of {room.result.levels} with {room.result.livesLeft}
				{room.result.livesLeft === 1 ? 'life' : 'lives'} left.
			</p>
		{/if}
		{#if room.players}
			<p>Players: {room.players.map((p) => p.username).join(', ')}</p>
		{/if}
		<p>
			<a class="button" href={resolve('/games/the-mind')}>Back to the rooms</a>
			<a class="button secondary" href={resolve('/high-score')}>High scores</a>
		</p>
	</section>
{:else}
	<p role="status"><span class="spinner" aria-hidden="true"></span> Loading the game...</p>
{/if}

<Announcer text={connection?.announcement ?? ''} />

<style>
	.back {
		margin: 0;
	}

	h1 {
		margin-top: var(--space-2);
	}

	.connection {
		display: flex;
		align-items: center;
	}

	.waiting {
		display: grid;
		gap: var(--space-3);
		max-width: 40rem;
	}

	.waiting h2,
	.waiting h3 {
		margin: 0;
	}

	.share label {
		font-weight: 600;
	}

	.share-row {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		margin-top: var(--space-1);
	}

	.share-row input {
		flex: 1 1 14rem;
		min-width: 0;
		min-height: var(--tap-min);
		padding: 0 var(--space-2);
		border: 1px solid var(--color-text-muted);
		border-radius: var(--radius);
		font: inherit;
	}

	.start {
		display: grid;
		gap: var(--space-2);
		justify-items: start;
	}

	.game {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: var(--space-4);
		align-items: start;
	}

	.side {
		display: grid;
		gap: var(--space-4);
	}

	.side h2 {
		margin: 0 0 var(--space-2);
		font-size: var(--font-size-lg);
	}

	.result {
		padding: var(--space-3);
		border: 1px solid var(--mind-line);
		border-radius: var(--radius);
		background-color: var(--mind-bg);
	}

	.result h2 {
		margin-top: 0;
	}

	.result .button {
		margin-right: var(--space-2);
	}

	@media (max-width: 48rem) {
		.game {
			grid-template-columns: minmax(0, 1fr);
			gap: var(--space-3);
		}

		.side {
			gap: var(--space-3);
		}
	}
</style>
