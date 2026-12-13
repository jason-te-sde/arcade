<script>
	// Your own cards, lowest first. Only the lowest can be played.
	let { hand, disabled = false, reason = '', pending = false, onplay } = $props();

	let lowest = $derived(hand?.[0] ?? null);
</script>

<section class="hand" aria-labelledby="hand-heading">
	<h2 id="hand-heading">Your cards</h2>
	{#if hand === null}
		<p class="hint">You're not playing in this game.</p>
	{:else if hand.length === 0}
		<p class="hint">You have no cards left this level.</p>
	{:else}
		<ol class="cards" aria-label="Your cards, lowest first">
			{#each hand as card, i (card)}
				<li class="card" class:next={i === 0}>
					{card}{#if i === 0}<span class="visually-hidden"> (your lowest)</span>{/if}
				</li>
			{/each}
		</ol>
		<!-- aria-disabled, not disabled: a disabled button drops keyboard focus, and in
		     a game about timing the player must not have to find it again -->
		<button
			class="button play"
			aria-disabled={disabled || pending}
			aria-describedby={disabled && reason ? 'play-reason' : undefined}
			onclick={() => {
				if (!disabled && !pending) onplay(lowest);
			}}
		>
			{pending ? 'Playing...' : `Play ${lowest}`}
		</button>
		{#if disabled && reason}
			<p class="hint" id="play-reason">{reason}</p>
		{/if}
	{/if}
</section>

<style>
	.hand {
		display: grid;
		gap: var(--space-2);
		justify-items: start;
	}

	h2 {
		margin: 0;
		font-size: var(--font-size-lg);
	}

	.cards {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	.card {
		display: grid;
		place-items: center;
		width: 3.5rem;
		height: 4.75rem;
		border: 2px solid var(--mind-line);
		border-radius: 8px;
		background-color: var(--color-bg);
		color: var(--color-text);
		font-size: var(--font-size-xl);
		font-weight: 800;
	}

	.card.next {
		border: 3px solid var(--mind);
		color: var(--mind-dark);
		box-shadow: 0 2px 6px rgb(0 0 0 / 0.15);
	}

	.play {
		min-width: 10rem;
		background-color: var(--mind);
		border-color: var(--mind);
		font-size: var(--font-size-lg);
	}

	.play:hover {
		background-color: var(--mind-dark);
	}

	.play[aria-disabled='true'] {
		cursor: not-allowed;
		background-color: var(--color-text-muted);
		border-color: var(--color-text-muted);
		opacity: 1;
	}
</style>
