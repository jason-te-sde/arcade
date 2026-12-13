<script>
	/**
	 * players: [{ username, connected, cardCount?, removed? }]
	 * you: the viewer's user id. showCards: show how many cards each player holds (never the values)
	 */
	let { players = [], you = '', showCards = false, label = 'Players' } = $props();

	function cards(count) {
		return count === 1 ? '1 card' : `${count} cards`;
	}
</script>

<ul class="players" aria-label={label}>
	{#each players as player (player.userId)}
		<li class:off={!player.connected || player.removed}>
			<span class="avatar" aria-hidden="true">{player.username.slice(0, 1).toUpperCase()}</span>
			<span class="name">
				{player.username}{#if player.userId === you}{' '}<span class="you">(you)</span>{/if}
			</span>
			{#if showCards}
				<span class="count">{player.removed ? 'left the game' : cards(player.cardCount)}</span>
			{/if}
			{#if !player.removed}
				<span class="link">
					<span aria-hidden="true">{player.connected ? '●' : '○'}</span>
					{player.connected ? 'Connected' : 'Disconnected'}
				</span>
			{/if}
		</li>
	{/each}
</ul>

<style>
	.players {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: var(--space-1);
	}

	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-1) var(--space-2);
		padding: var(--space-1) var(--space-2);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
	}

	.avatar {
		display: grid;
		place-items: center;
		flex: none;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 50%;
		background-color: var(--mind);
		color: #ffffff;
		font-weight: 700;
		font-size: var(--font-size-sm);
	}

	.off .avatar {
		background-color: var(--color-text-muted);
	}

	.name {
		font-weight: 600;
		overflow-wrap: anywhere;
		margin-right: auto;
	}

	.you {
		font-weight: 400;
		color: var(--color-text-muted);
	}

	.count,
	.link {
		font-size: var(--font-size-sm);
		color: var(--color-text-muted);
	}

	.off .link {
		color: var(--color-error);
		font-weight: 600;
	}
</style>
