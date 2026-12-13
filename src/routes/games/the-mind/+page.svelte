<script>
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	let { data, form } = $props();

	let loggedIn = $derived(data.user !== null);
	let busy = $state('');
	let retrying = $state(false);

	function submitting(name) {
		return () => {
			busy = name;
			return async ({ update }) => {
				await update();
				busy = '';
			};
		};
	}

	async function retry() {
		retrying = true;
		await invalidateAll();
		retrying = false;
	}

	const OUTCOMES = { won: 'Won', lost: 'Lost', abandoned: 'Stopped early' };
	const STATUS = { waiting: 'Waiting to start', in_progress: 'Playing now', finished: 'Finished' };

	function players(room) {
		return room.members.join(', ');
	}
</script>

<svelte:head>
	<title>The Mind | Jason Te</title>
</svelte:head>

<h1>The Mind</h1>
<div class="intro">
	<p>
		A cooperative card game for 2 to 4 players. Each level, everyone gets secret cards from 1 to 100:
		one card each on level 1, two on level 2, three on level 3. Together, play every card onto the
		pile from lowest to highest, <strong>without turns and without talking</strong>. Play your lowest
		card whenever you think it is the lowest on the table.
	</p>
	<p>
		If you play a card while someone still holds a lower one, the team loses a life and every lower
		card is thrown away. You start with one life per player. Clear all 3 levels to win.
	</p>
</div>

<div class="toolbar">
	{#if loggedIn}
		<form method="POST" action="?/create" use:enhance={submitting('create')}>
			<button class="button" disabled={busy !== ''}>
				{#if busy === 'create'}<span class="spinner" aria-hidden="true"></span> Creating...{:else}New room{/if}
			</button>
		</form>
		<p class="hint">Create a room, then send its link to 1 to 3 friends.</p>
	{:else}
		<p class="notice">
			<a href="{resolve('/login')}?redirectTo={encodeURIComponent('/games/the-mind')}">Log in</a> or
			<a href="{resolve('/register')}?redirectTo={encodeURIComponent('/games/the-mind')}">create an account</a>
			to start or join a room.
		</p>
	{/if}
</div>

{#if form?.message}
	<p class="notice error" role="alert">{form.message}</p>
{/if}

{#await data.lobby}
	<div aria-busy="true">
		<p role="status"><span class="spinner" aria-hidden="true"></span> Loading rooms...</p>
		<span class="skeleton"></span>
		<span class="skeleton"></span>
	</div>
{:then lobby}
	{#if !lobby.ok}
		<div class="notice error" role="alert">
			<p><strong>The rooms couldn't be loaded.</strong> {lobby.error}</p>
			<button class="button small" onclick={retry} disabled={retrying}>
				{retrying ? 'Trying again...' : 'Try again'}
			</button>
		</div>
	{:else}
		{#if loggedIn}
			<section aria-labelledby="mine-heading">
				<h2 id="mine-heading">Your rooms</h2>
				{#if lobby.mine.length === 0}
					<p class="empty">You're not in any room yet. Create one, or join one below.</p>
				{:else}
					<ul class="rooms">
						{#each lobby.mine as room (room.id)}
							<li class="room">
								<div>
									<span class="badge {room.status}">{STATUS[room.status]}</span>
									{#if room.outcome}<span class="outcome">{OUTCOMES[room.outcome]}</span>{/if}
									<span class="players">{players(room)}</span>
								</div>
								<a class="button small secondary" href={resolve('/games/the-mind/[id]', { id: room.id })}>
									{room.status === 'finished' ? 'See result' : 'Open'}
									<span class="visually-hidden">room with {players(room)}</span>
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</section>
		{/if}

		<section aria-labelledby="waiting-heading">
			<h2 id="waiting-heading">Open rooms</h2>
			{#if lobby.waiting.length === 0}
				<p class="empty">
					No open rooms right now.
					{#if loggedIn}Create one, and it will show up here for other players.{/if}
				</p>
			{:else}
				<ul class="rooms">
					{#each lobby.waiting as room (room.id)}
						<li class="room">
							<div>
								<span class="players">{players(room)}</span>
								<span class="hint">{room.members.length} of 4 seats taken</span>
							</div>
							{#if loggedIn}
								<form method="POST" action="?/join" use:enhance={submitting(room.id)}>
									<input type="hidden" name="roomId" value={room.id} />
									<button class="button small" disabled={busy !== '' || room.members.length >= 4}>
										{busy === room.id ? 'Joining...' : 'Join'}
										<span class="visually-hidden">the room with {players(room)}</span>
									</button>
								</form>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<section aria-labelledby="finished-heading">
			<h2 id="finished-heading">Recently finished</h2>
			{#if lobby.finished.length === 0}
				<p class="empty">No finished games yet.</p>
			{:else}
				<ul class="rooms">
					{#each lobby.finished as room (room.id)}
						<li class="room">
							<div>
								<span class="outcome">{OUTCOMES[room.outcome] ?? 'Finished'}</span>
								<span class="players">{players(room)}</span>
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/if}
{/await}

<style>
	.intro p {
		margin-top: 0;
	}

	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-3);
		margin-bottom: var(--space-3);
	}

	.toolbar form,
	.toolbar .notice {
		margin: 0;
	}

	.rooms {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--space-2);
	}

	.room {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-2);
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border);
		border-left: 4px solid var(--mind);
		border-radius: var(--radius);
	}

	.room > div {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1) var(--space-2);
		min-width: 0;
	}

	.room form {
		margin: 0;
	}

	.players {
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.badge,
	.outcome {
		padding: 0 var(--space-2);
		border-radius: 999px;
		font-size: var(--font-size-sm);
		font-weight: 600;
		background-color: var(--mind-bg);
		color: var(--mind-dark);
	}

	.badge.in_progress {
		background-color: var(--color-warning-bg);
		color: var(--color-text);
	}

	.empty {
		padding: var(--space-3);
		border: 2px dashed var(--color-border);
		border-radius: var(--radius);
		color: var(--color-text-muted);
		max-width: none;
	}

	.notice.error p {
		margin: 0 0 var(--space-2);
	}

	section {
		margin-top: var(--space-4);
	}
</style>
