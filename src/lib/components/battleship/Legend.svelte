<script>
	import CellIcon from './CellIcon.svelte';
</script>

<ul class="legend" aria-label="Key">
	<li><span class="square water"></span> Not fired at</li>
	<li><span class="square ship"></span> Your ship</li>
	<li><span class="square miss"><CellIcon kind="miss" /></span> Miss</li>
	<li><span class="square hit"><CellIcon kind="hit" /></span> Hit</li>
	<li><span class="square sunk"><CellIcon kind="sunk" /></span> Sunk</li>
	<li><span class="square last"></span> Last shot</li>
</ul>

<style>
	.legend {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2) var(--space-3);
		font-size: var(--font-size-sm);
	}

	li {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	.square {
		display: grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		border: 1px solid var(--sea-line);
		border-radius: 3px;
		background-color: var(--sea);
	}

	.ship {
		background-image: linear-gradient(var(--ship), var(--ship));
		background-size: 80% 64%;
		background-position: center;
		background-repeat: no-repeat;
	}

	.miss {
		color: var(--miss-ink);
	}

	.hit {
		color: var(--hit-ink);
	}

	.sunk {
		background-color: var(--sunk-bg);
		border-color: var(--sunk-bg);
		color: var(--sunk-ink);
	}

	.last {
		outline: 3px solid var(--color-text);
		outline-offset: -1px;
	}
</style>
