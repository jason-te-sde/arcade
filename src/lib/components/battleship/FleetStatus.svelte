<script>
	import { isSunk, shipSquares } from '@jason-te-sde/arcade-core';
	import { shipName } from '#lib/battleship/format.js';

	let { board, own = false, label } = $props();

	let ships = $derived(
		board.ships.map((ship) => {
			const sunk = isSunk(board, ship);
			const hits = shipSquares(ship).filter((s) =>
				board.shots.some((shot) => shot.hit && shot.x === s.x && shot.y === s.y)
			).length;
			return { name: ship.name, length: ship.length, sunk, hits: sunk ? ship.length : hits };
		})
	);
	let afloat = $derived(ships.filter((ship) => !ship.sunk).length);
</script>

<div class="fleet">
	<p class="summary">{label}: {afloat} of {ships.length} ships afloat</p>
	<ul>
		{#each ships as ship (ship.name)}
			<li class:sunk={ship.sunk}>
				<span class="pegs" aria-hidden="true">
					{#each { length: ship.length }, i (i)}
						<span class="peg" class:hit={i < ship.hits}></span>
					{/each}
				</span>
				<span class="name">{shipName(ship.name)}</span>
				<span class="state">
					{#if ship.sunk}
						Sunk
					{:else if own && ship.hits > 0}
						{ship.hits} of {ship.length} hit
					{:else}
						Afloat
					{/if}
				</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	.fleet {
		max-width: 26rem;
	}

	.summary {
		margin: var(--space-2) 0 var(--space-1);
		font-size: var(--font-size-sm);
		font-weight: 600;
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
		gap: var(--space-1) var(--space-3);
		font-size: var(--font-size-sm);
	}

	li {
		display: grid;
		grid-template-columns: 4.5rem 1fr auto;
		align-items: center;
		gap: var(--space-2);
	}

	.pegs {
		display: flex;
		gap: 2px;
	}

	.peg {
		width: 0.75rem;
		height: 0.75rem;
		border-radius: 2px;
		background-color: var(--ship);
	}

	.peg.hit {
		background-color: var(--ship-hit);
		background-image: linear-gradient(45deg, transparent 40%, #ffffff 40%, #ffffff 60%, transparent 60%);
	}

	.sunk .name {
		text-decoration: line-through;
	}

	.sunk .peg {
		background-color: var(--sunk-bg);
	}

	.state {
		color: var(--color-text-muted);
		white-space: nowrap;
	}

	.sunk .state {
		color: var(--color-error);
		font-weight: 600;
	}
</style>
