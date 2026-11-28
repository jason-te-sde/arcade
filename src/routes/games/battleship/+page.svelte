<script>
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import GameRow from '#lib/components/battleship/GameRow.svelte';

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
</script>

<svelte:head>
	<title>Battleship | Jason Te</title>
</svelte:head>

<h1>Battleship</h1>
<p>
	Sink all five of your opponent's ships before they sink yours. Ships are placed randomly when a game
	starts. The board checks for your opponent's move every 15 seconds, or you can refresh.
</p>

<div class="toolbar">
	{#if loggedIn}
		<form method="POST" action="?/create" use:enhance={submitting('create')}>
			<button class="button" disabled={busy !== ''}>
				{#if busy === 'create'}<span class="spinner" aria-hidden="true"></span> Creating...{:else}New game{/if}
			</button>
		</form>
		<p class="hint">Start a game and wait for another player. While you wait, you can challenge the AI.</p>
	{:else}
		<p class="notice">
			<a href="{resolve('/login')}?redirectTo={encodeURIComponent('/games/battleship')}">Log in</a> or
			<a href="{resolve('/register')}?redirectTo={encodeURIComponent('/games/battleship')}">create an account</a>
			to start or join a game. You can watch finished games without an account.
		</p>
	{/if}
</div>

{#if form?.message}
	<p class="notice error" role="alert">{form.message}</p>
{/if}

{#await data.lobby}
	<div aria-busy="true">
		<p role="status"><span class="spinner" aria-hidden="true"></span> Loading games...</p>
		<span class="skeleton"></span>
		<span class="skeleton"></span>
		<span class="skeleton"></span>
	</div>
{:then lobby}
	{#if !lobby.ok}
		<div class="notice error" role="alert">
			<p><strong>The games couldn't be loaded.</strong> {lobby.error}</p>
			<button class="button small" onclick={retry} disabled={retrying}>
				{retrying ? 'Trying again...' : 'Try again'}
			</button>
		</div>
	{:else}
		{#if loggedIn}
			<section aria-labelledby="mine-heading">
				<h2 id="mine-heading">Your games</h2>
				{#if lobby.mine.length === 0}
					<p class="empty">You haven't played yet. Start a new game, or join one below.</p>
				{:else}
					<ul class="games">
						{#each lobby.mine as game (game.id)}
							<GameRow {game} {loggedIn} {busy} onsubmit={submitting} />
						{/each}
					</ul>
				{/if}
			</section>
		{/if}

		<section aria-labelledby="waiting-heading">
			<h2 id="waiting-heading">Waiting for a second player</h2>
			{#if lobby.waiting.length === 0}
				<p class="empty">
					No open games right now.
					{#if loggedIn}Start one, and it will show up here for other players.{/if}
				</p>
			{:else}
				<ul class="games">
					{#each lobby.waiting as game (game.id)}
						<GameRow {game} {loggedIn} {busy} onsubmit={submitting} />
					{/each}
				</ul>
			{/if}
		</section>

		<section aria-labelledby="finished-heading">
			<h2 id="finished-heading">Recently finished</h2>
			{#if lobby.finished.length === 0}
				<p class="empty">No finished games yet.</p>
			{:else}
				<ul class="games">
					{#each lobby.finished as game (game.id)}
						<GameRow {game} {loggedIn} {busy} onsubmit={submitting} />
					{/each}
				</ul>
			{/if}
		</section>
	{/if}
{/await}

<style>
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

	.games {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--space-2);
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
