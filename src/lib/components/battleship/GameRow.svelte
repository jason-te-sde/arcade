<script>
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';

	let { game, loggedIn = false, busy = '', onsubmit = () => () => {} } = $props();

	let href = $derived(resolve('/games/battleship/[id]', { id: game.id }));

	let title = $derived(
		game.players.length === 2 ? `${game.players[0]} vs ${game.players[1]}` : `${game.players[0]}'s game`
	);

	let badge = $derived.by(() => {
		if (game.status === 'waiting') return { text: 'Waiting', tone: 'neutral' };
		if (game.status === 'finished') {
			if (game.youWon === true) return { text: 'You won', tone: 'good' };
			if (game.youWon === false) return { text: 'You lost', tone: 'bad' };
			return { text: `${game.winner} won`, tone: 'neutral' };
		}
		if (game.isYours) return game.yourTurn ? { text: 'Your turn', tone: 'go' } : { text: 'Their turn', tone: 'neutral' };
		return { text: 'In progress', tone: 'neutral' };
	});

	let detail = $derived.by(() => {
		if (game.status === 'waiting') return game.isYours ? 'Waiting for someone to join' : 'Looking for an opponent';
		const shots = `${game.shotCount} shot${game.shotCount === 1 ? '' : 's'} fired`;
		return game.vsAI ? `Against the AI · ${shots}` : shots;
	});
</script>

<li class="row">
	<div class="info">
		<a class="title" {href}>{title}</a>
		<span class="detail">{detail}</span>
	</div>
	<span class="badge {badge.tone}">{badge.text}</span>
	<div class="actions">
		{#if game.status === 'waiting' && game.isYours}
			<form method="POST" action="?/challengeAi" use:enhance={onsubmit(`ai-${game.id}`)}>
				<button class="button small secondary" disabled={busy !== ''}>
					{busy === `ai-${game.id}` ? 'Starting...' : 'Challenge AI'}
				</button>
			</form>
		{:else if game.status === 'waiting' && loggedIn}
			<form method="POST" action="?/join" use:enhance={onsubmit(`join-${game.id}`)}>
				<input type="hidden" name="gameId" value={game.id} />
				<button class="button small" disabled={busy !== ''} aria-label="Join {title}">
					{busy === `join-${game.id}` ? 'Joining...' : 'Join'}
				</button>
			</form>
		{:else if game.status === 'waiting'}
			<a class="small-link" href="{resolve('/login')}?redirectTo={encodeURIComponent('/games/battleship')}">
				Log in to join
			</a>
		{:else}
			{@const verb = game.status === 'finished' ? 'View' : game.yourTurn ? 'Play' : 'Open'}
			<a class="small-link" {href} aria-label="{verb} {title}">{verb}</a>
		{/if}
	</div>
</li>

<style>
	.row {
		display: grid;
		grid-template-columns: 1fr auto auto;
		align-items: center;
		gap: var(--space-2) var(--space-3);
		padding: var(--space-2) var(--space-3);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		background-color: var(--color-bg);
	}

	.info {
		display: grid;
		min-width: 0;
	}

	.title {
		min-height: auto;
		font-weight: 600;
		overflow-wrap: anywhere;
	}

	.detail {
		color: var(--color-text-muted);
		font-size: var(--font-size-sm);
	}

	.badge {
		padding: 0 var(--space-2);
		border: 1px solid var(--color-border);
		border-radius: 999px;
		font-size: var(--font-size-sm);
		white-space: nowrap;
	}

	.badge.go {
		border-color: var(--color-accent-dark);
		background-color: var(--color-accent-dark);
		color: #ffffff;
		font-weight: 600;
	}

	.badge.good {
		border-color: var(--color-success);
		background-color: var(--color-success-bg);
	}

	.badge.bad {
		border-color: var(--color-error);
		background-color: var(--color-error-bg);
	}

	form {
		margin: 0;
	}

	.small-link {
		font-weight: 600;
	}

	@media (max-width: 30rem) {
		.row {
			grid-template-columns: 1fr auto;
		}

		.actions {
			grid-column: 1 / -1;
		}
	}
</style>
