<script>
	// waitingFor: [{ username, secondsLeft }] as the server sent it; counts down locally between messages
	let { waitingFor = [], version = 0 } = $props();

	let elapsed = $state(0);

	$effect(() => {
		version; // restart the count whenever a new state arrives
		elapsed = 0;
		const started = Date.now();
		const timer = setInterval(() => (elapsed = Math.floor((Date.now() - started) / 1000)), 1000);
		return () => clearInterval(timer);
	});

	function left(seconds) {
		return seconds === null ? '' : `${Math.max(0, seconds - elapsed)} s`;
	}
</script>

<div class="banner" role="status">
	<strong>Paused.</strong>
	{#each waitingFor as person (person.username)}
		<span>
			Waiting for {person.username} to reconnect{#if person.secondsLeft !== null}
				<span aria-hidden="true">: {left(person.secondsLeft)} left</span>{/if}.
		</span>
	{/each}
	<span class="hint">If they don't come back in time, their cards are discarded and the game goes on.</span>
</div>

<style>
	.banner {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-1) var(--space-2);
		margin-bottom: var(--space-3);
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-text);
		border-left: 6px solid var(--color-text);
		border-radius: var(--radius);
		background-color: var(--color-warning-bg);
		color: var(--color-text);
	}

	.hint {
		flex-basis: 100%;
		color: var(--color-text);
	}
</style>
