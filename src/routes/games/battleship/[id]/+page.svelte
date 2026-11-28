<script>
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { isGameComplete, isValidShot } from '@jason-te-sde/arcade-core';
	import Board from '#lib/components/battleship/Board.svelte';
	import FleetStatus from '#lib/components/battleship/FleetStatus.svelte';
	import Legend from '#lib/components/battleship/Legend.svelte';
	import { describeShot, squareName } from '#lib/battleship/format.js';

	const POLL_SECONDS = 15;

	let { data, form } = $props();

	let game = $derived(data.game);

	let seat = $derived(game.yourSeat);
	let isPlayer = $derived(seat !== null);
	let opponent = $derived(isPlayer ? (game.players[1 - seat] ?? null) : null);
	let ownBoard = $derived(isPlayer ? game.boards[seat] : null);
	let targetBoard = $derived(isPlayer ? game.boards[1 - seat] : null);
	let creator = $derived(game.players[0]?.username ?? 'Someone');

	let matchTitle = $derived(
		game.players.length === 2
			? `${game.players[0].username} vs ${game.players[1].username}`
			: `${creator} is looking for an opponent`
	);

	function lastShotOn(boardSeat) {
		return game.lastShot && game.lastShot.seat !== boardSeat ? game.lastShot : null;
	}

	let pending = $state(null);
	let fireError = $state('');
	let announcement = $state('');

	async function fire(x, y) {
		if (pending || !game.yourTurn || !isValidShot(targetBoard, x, y)) return;
		pending = { x, y };
		fireError = '';
		announcement = `Firing at ${squareName(x, y)}...`;

		try {
			const res = await fetch(resolve('/games/battleship/[id]/shots', { id: game.id }), {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ x, y })
			});
			const body = await res.json().catch(() => ({}));
			if (res.ok) {
				game = body.game;
				announcement = [describeShot(body.shot, seat), describeShot(body.reply, seat)]
					.filter(Boolean)
					.join(' ');
			} else {
				fireError = body.error ?? "That shot didn't go through. Try again.";
				announcement = '';
				// game changed (e.g. another tab), reload it
				if (res.status === 409) await checkForUpdates();
			}
		} catch {
			fireError = "Couldn't reach the server, so your shot wasn't fired. Try again.";
			announcement = '';
		} finally {
			pending = null;
		}
	}

	// poll every 15s while it's the other player's turn
	let lastChecked = $state(null);
	let checking = $state(false);
	let pollError = $state('');

	let waitingForOther = $derived(
		isPlayer && (game.status === 'waiting' || (game.status === 'active' && !game.yourTurn))
	);

	async function checkForUpdates() {
		if (checking) return;
		checking = true;
		try {
			const url = resolve('/games/battleship/[id]/state', { id: game.id }) + `?version=${game.version}`;
			const res = await fetch(url);
			if (res.status === 204) {
				pollError = '';
			} else if (res.ok) {
				const next = await res.json();
				announceChanges(game, next);
				game = next;
				pollError = '';
			} else {
				const body = await res.json().catch(() => ({}));
				pollError = body.error ?? "Couldn't check for new moves.";
			}
		} catch {
			pollError = `Couldn't reach the server. Trying again in ${POLL_SECONDS} seconds.`;
		} finally {
			checking = false;
			lastChecked = new Date();
		}
	}

	function announceChanges(before, after) {
		const parts = [];
		if (before.status === 'waiting' && after.status !== 'waiting') {
			parts.push(`${after.players[1 - seat]?.username ?? 'Someone'} joined the game.`);
		}
		if (after.lastShot && after.version !== before.version && after.lastShot.seat !== seat) {
			parts.push(describeShot(after.lastShot, seat));
		}
		if (after.status === 'finished') parts.push(after.youWon ? 'You won!' : 'You lost.');
		else if (after.yourTurn) parts.push('Your turn.');
		announcement = parts.join(' ');
	}

	$effect(() => {
		if (!waitingForOther) return;
		const timer = setInterval(() => {
			if (document.visibilityState === 'visible') checkForUpdates();
		}, POLL_SECONDS * 1000);
		return () => clearInterval(timer);
	});

	let busy = $state('');

	function submitting(name) {
		return () => {
			busy = name;
			return async ({ update }) => {
				await update();
				busy = '';
			};
		};
	}

	let formMessage = $derived(form?.message ?? (form?.shot ? describeShot(form.shot, seat) : ''));
</script>

<svelte:head>
	<title>{game.yourTurn ? '(Your turn) ' : ''}Battleship | Jason Te</title>
</svelte:head>

<p class="back"><a href={resolve('/games/battleship')}>← All Battleship games</a></p>

<h1>
	Battleship
	<span class="subtitle">{matchTitle}</span>
	{#if game.vsAI}<span class="badge">vs AI</span>{/if}
</h1>

<div
	class="status"
	class:go={game.yourTurn}
	class:won={game.youWon === true}
	class:lost={game.youWon === false}
	role="status"
>
	{#if game.status === 'waiting'}
		{#if isPlayer}
			<p>
				<strong>Waiting for an opponent to join.</strong> Your fleet is placed. Anyone who is logged in
				can join from the game list.
			</p>
			<form method="POST" action="?/challengeAi" use:enhance={submitting('ai')}>
				<button class="button" disabled={busy !== ''}>
					{#if busy === 'ai'}<span class="spinner" aria-hidden="true"></span> Starting...{:else}Challenge AI{/if}
				</button>
			</form>
		{:else if game.canJoin}
			<p><strong>{creator} is looking for an opponent.</strong> Join to take the second seat.</p>
			<form method="POST" action="?/join" use:enhance={submitting('join')}>
				<button class="button" disabled={busy !== ''}>
					{#if busy === 'join'}<span class="spinner" aria-hidden="true"></span> Joining...{:else}Join game{/if}
				</button>
			</form>
		{/if}
	{:else if game.status === 'active'}
		{#if pending}
			<p><strong>Firing at {squareName(pending.x, pending.y)}...</strong></p>
		{:else if game.yourTurn}
			<p><strong>Your turn.</strong> Pick a square on the enemy board (arrow keys and Enter work too).</p>
		{:else}
			<p><strong>Waiting for {opponent?.username ?? 'your opponent'} to fire...</strong></p>
		{/if}
	{:else if game.youWon === true}
		<p>
			<strong>You won!</strong>
			{#if targetBoard && isGameComplete(targetBoard)}You sank all five of {opponent?.username}'s ships.{/if}
			This game is over.
		</p>
	{:else if game.youWon === false}
		<p>
			<strong>You lost.</strong>
			{#if ownBoard && isGameComplete(ownBoard)}{game.winner} sank your whole fleet.{/if}
			This game is over.
		</p>
	{:else}
		<p><strong>{game.winner} won this game.</strong> Both fleets are shown as the game ended.</p>
	{/if}
</div>

{#if waitingForOther}
	<p class="poll" role="status">
		{#if checking}
			<span class="spinner" aria-hidden="true"></span> Checking for new moves...
		{:else if pollError}
			<span class="poll-error">{pollError}</span>
		{:else}
			This page checks for new moves every {POLL_SECONDS} seconds{#if lastChecked}
				(last checked {lastChecked.toLocaleTimeString()}){/if}.
		{/if}
		<button class="text-button" onclick={checkForUpdates} disabled={checking}>Check now</button>
	</p>
{/if}

{#if fireError}
	<p class="notice error" role="alert">{fireError}</p>
{:else if form?.message}
	<p class="notice error" role="alert">{form.message}</p>
{/if}

<p class="announcement" aria-live="polite">
	{announcement || (formMessage && !form?.message ? formMessage : '') || describeShot(game.lastShot, seat)}
</p>

{#key game.id}
	<div class="boards">
		{#if isPlayer}
			<section aria-labelledby="enemy-heading">
				<h2 id="enemy-heading">
					Enemy waters
					{#if opponent}<span class="owner">{opponent.username}'s fleet</span>{/if}
				</h2>
				{#if targetBoard}
					<Board
						board={targetBoard}
						labelId="enemy-heading"
						interactive={game.status === 'active'}
						canFire={game.yourTurn && !pending}
						{pending}
						lastShot={lastShotOn(1 - seat)}
						onfire={fire}
					/>
					<FleetStatus board={targetBoard} label="Enemy fleet" />
				{:else}
					<div class="empty-board">
						<p>No opponent yet.</p>
						<p>Their fleet is already placed and hidden on the server. It shows up here when someone joins.</p>
					</div>
				{/if}
			</section>

			<section aria-labelledby="own-heading">
				<h2 id="own-heading">Your fleet <span class="owner">{game.players[seat].username}</span></h2>
				<Board board={ownBoard} labelId="own-heading" own lastShot={lastShotOn(seat)} />
				<FleetStatus board={ownBoard} own label="Your fleet" />
			</section>
		{:else if game.status === 'waiting'}
			<div class="empty-board">
				<p>Both fleets are already placed at random on the server.</p>
				<p>Join to see yours. {creator}'s stays hidden until it's hit.</p>
			</div>
		{:else}
			{#each game.players as player (player.seat)}
				{@const board = game.boards[player.seat]}
				<section aria-labelledby="fleet-{player.seat}">
					<h2 id="fleet-{player.seat}">
						{player.username}'s fleet
						{#if game.winner === player.username}<span class="owner">Winner</span>{/if}
					</h2>
					{#if board}
						<Board {board} labelId="fleet-{player.seat}" lastShot={lastShotOn(player.seat)} />
						<FleetStatus {board} label="{player.username}'s fleet" />
					{:else}
						<div class="empty-board"><p>Hidden until the game is over.</p></div>
					{/if}
				</section>
			{/each}
		{/if}
	</div>
{/key}

<section class="key" aria-labelledby="key-heading">
	<h2 id="key-heading">Key</h2>
	<Legend />
	{#if game.status === 'finished'}
		<p><a href={resolve('/games/battleship')}>Start or join another game</a></p>
	{/if}
</section>

<style>
	.back {
		margin: 0;
	}

	h1 {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--space-1) var(--space-3);
		margin-top: var(--space-2);
	}

	.subtitle {
		font-size: var(--font-size-lg);
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.badge {
		padding: 0 var(--space-2);
		border-radius: 999px;
		background-color: var(--color-accent-dark);
		color: #ffffff;
		font-size: var(--font-size-sm);
		font-weight: 600;
	}

	.status {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-2) var(--space-3);
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		background-color: var(--color-surface);
	}

	.status p {
		margin: 0;
	}

	.status form {
		margin: 0;
	}

	.status.go {
		border-color: var(--color-accent);
		background-color: var(--sea);
		box-shadow: 0 0 0 3px var(--sea-line);
	}

	.status.won {
		border-color: var(--color-success);
		background-color: var(--color-success-bg);
	}

	.status.lost {
		border-color: var(--color-error);
		background-color: var(--color-error-bg);
	}

	.poll {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
		margin: var(--space-2) 0 0;
		color: var(--color-text-muted);
		font-size: var(--font-size-sm);
		max-width: none;
	}

	.poll-error {
		color: var(--color-error);
	}

	.text-button {
		min-height: 2.25rem;
		padding: 0 var(--space-2);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		background-color: var(--color-bg);
		color: var(--color-accent-dark);
		font: inherit;
		cursor: pointer;
	}

	.notice {
		margin-top: var(--space-3);
	}

	.announcement {
		min-height: 1.5em;
		margin: var(--space-3) 0;
		font-weight: 600;
		max-width: none;
	}

	.boards {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
		gap: var(--space-4);
		align-items: start;
	}

	h2 {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: var(--space-2);
		margin: 0 0 var(--space-2);
		font-size: var(--font-size-lg);
	}

	.owner {
		font-size: var(--font-size-sm);
		font-weight: 500;
		color: var(--color-text-muted);
	}

	.empty-board {
		display: grid;
		place-content: center;
		gap: var(--space-2);
		max-width: 26rem;
		aspect-ratio: 1;
		padding: var(--space-4);
		border: 2px dashed var(--sea-line);
		border-radius: var(--radius);
		background-color: var(--color-surface);
		text-align: center;
	}

	.empty-board p {
		margin: 0;
	}

	.key {
		margin-top: var(--space-4);
	}

	@media (max-width: 40rem) {
		.boards {
			gap: var(--space-3);
		}
	}
</style>
