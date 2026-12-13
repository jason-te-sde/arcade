<script>
	// The shared part of the game: level, lives, the pile and what just happened.
	let { game, maxLives } = $props();

	let last = $derived(game.lastPlay);
</script>

<section class="table" aria-labelledby="table-heading">
	<h2 id="table-heading" class="visually-hidden">The table</h2>
	<dl class="stats">
		<div>
			<dt>Level</dt>
			<dd>{game.level} <span class="of">of {game.levels}</span></dd>
		</div>
		<div>
			<dt>Lives</dt>
			<dd>
				<span class="hearts" aria-hidden="true"
					>{'♥'.repeat(Math.max(0, game.lives))}{'♡'.repeat(Math.max(0, maxLives - game.lives))}</span
				>
				<span class="visually-hidden">{game.lives} of {maxLives}</span>
			</dd>
		</div>
		<div>
			<dt>Cards played</dt>
			<dd>{game.pileCount}</dd>
		</div>
	</dl>

	<div class="pile">
		<p class="label" id="pile-label">Top of the pile</p>
		{#if game.pileTop === null}
			<div class="card empty" aria-labelledby="pile-label">
				<span class="visually-hidden">No cards yet</span><span aria-hidden="true">–</span>
			</div>
		{:else}
			<div class="card" aria-labelledby="pile-label">{game.pileTop}</div>
		{/if}
	</div>

	{#if last}
		<p class="last" class:mistake={last.mistake}>
			<strong>{last.username}</strong> played <strong>{last.card}</strong>.
			{#if last.mistake}
				<span class="flag"><span aria-hidden="true">✗</span> Too high: the team lost a life.</span>
				Discarded:
				{last.discarded.map((d) => `${d.card} (${d.username})`).join(', ')}.
			{/if}
		</p>
	{:else if game.status === 'playing'}
		<p class="last">Level {game.level}: play your lowest card when you think it's the lowest.</p>
	{/if}

	{#if game.status === 'level-complete'}
		<p class="cleared" role="status"><span aria-hidden="true">✓</span> Level cleared! The next level starts in a moment.</p>
	{/if}
</section>

<style>
	.table {
		display: grid;
		gap: var(--space-3);
		padding: var(--space-3);
		border-radius: var(--radius);
		background-color: var(--mind-bg);
		border: 1px solid var(--mind-line);
	}

	.stats {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-4);
		margin: 0;
	}

	.stats div {
		display: grid;
	}

	dt {
		font-size: var(--font-size-sm);
		color: var(--color-text-muted);
	}

	dd {
		margin: 0;
		font-size: var(--font-size-lg);
		font-weight: 700;
	}

	.of {
		font-weight: 400;
		font-size: var(--font-size-base);
	}

	.hearts {
		color: var(--color-error);
		letter-spacing: 0.1em;
	}

	.pile {
		display: grid;
		justify-items: center;
		gap: var(--space-1);
	}

	.label {
		margin: 0;
		font-size: var(--font-size-sm);
		color: var(--color-text-muted);
	}

	.card {
		display: grid;
		place-items: center;
		width: 5.5rem;
		height: 7.5rem;
		border: 3px solid var(--mind);
		border-radius: 10px;
		background-color: var(--color-bg);
		color: var(--mind-dark);
		font-size: 2.5rem;
		font-weight: 800;
		box-shadow: 0 2px 6px rgb(0 0 0 / 0.15);
	}

	.card.empty {
		border-style: dashed;
		color: var(--color-text-muted);
		box-shadow: none;
	}

	.last,
	.cleared {
		margin: 0;
		text-align: center;
		justify-self: center;
	}

	.mistake {
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-error);
		border-radius: var(--radius);
		background-color: var(--color-error-bg);
	}

	.flag {
		color: var(--color-error);
		font-weight: 700;
	}

	.cleared {
		font-weight: 700;
		color: var(--color-success);
	}
</style>
