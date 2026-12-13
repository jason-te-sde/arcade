<script>
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';

	let { data } = $props();
	let retrying = $state(false);

	async function retry() {
		retrying = true;
		await invalidateAll();
		retrying = false;
	}
</script>

<svelte:head>
	<title>High scores | Jason Te</title>
</svelte:head>

<h1>High scores</h1>
<p>
	The players who have won the most games of <a href={resolve('/games/the-mind')}>The Mind</a>. A win
	counts for every player still in the game when the team clears level 3.
</p>

{#await data.scores}
	<p role="status"><span class="spinner" aria-hidden="true"></span> Loading high scores...</p>
	<span class="skeleton"></span>
{:then result}
	{#if !result.ok}
		<div class="notice error" role="alert">
			<p><strong>The high scores couldn't be loaded.</strong> {result.error}</p>
			<button class="button small" onclick={retry} disabled={retrying}>
				{retrying ? 'Trying again...' : 'Try again'}
			</button>
		</div>
	{:else if result.scores.length === 0}
		<p class="empty">No wins yet. Be the first team to clear all 3 levels.</p>
	{:else}
		<table>
			<caption class="visually-hidden">Players with the most wins</caption>
			<thead>
				<tr>
					<th scope="col">Rank</th>
					<th scope="col">Player</th>
					<th scope="col">Wins</th>
				</tr>
			</thead>
			<tbody>
				{#each result.scores as score, i (score.username)}
					<tr>
						<td>{i + 1}</td>
						<th scope="row">{score.username}</th>
						<td>{score.wins}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	{/if}
{/await}

<style>
	table {
		width: 100%;
		max-width: 32rem;
		border-collapse: collapse;
	}

	th,
	td {
		padding: var(--space-2) var(--space-3);
		border-bottom: 1px solid var(--color-border);
		text-align: left;
	}

	thead th {
		font-size: var(--font-size-sm);
		color: var(--color-text-muted);
	}

	tbody th {
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	td:last-child,
	thead th:last-child {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}

	tbody tr:first-child {
		background-color: var(--mind-bg);
	}

	.empty {
		padding: var(--space-3);
		border: 2px dashed var(--color-border);
		border-radius: var(--radius);
		color: var(--color-text-muted);
	}

	.notice.error p {
		margin: 0 0 var(--space-2);
	}
</style>
