<script>
	import { untrack } from 'svelte';
	import { BOARD_SIZE, describeSquare, isValidShot, shipSquares } from '@jason-te-sde/arcade-core';
	import CellIcon from './CellIcon.svelte';
	import { ROW_LABELS, describeForScreenReader, squareName } from '#lib/battleship/format.js';

	// interactive = enemy board (grid of buttons, arrow keys + Enter), otherwise a read-only table
	let {
		board,
		labelId,
		own = false,
		interactive = false,
		canFire = false,
		pending = null,
		lastShot = null,
		onfire = () => {}
	} = $props();

	const indexes = Array.from({ length: BOARD_SIZE }, (_, i) => i);
	const key = (x, y) => `${x},${y}`;

	// only shots that arrive after the board is shown get animated
	const shownAtStart = new Set(untrack(() => board.shots.map((shot) => key(shot.x, shot.y))));

	let squares = $derived(indexes.map((y) => indexes.map((x) => describeSquare(board, x, y))));

	let hulls = $derived.by(() => {
		const parts = new Map();
		for (const ship of board.ships) {
			const cells = shipSquares(ship);
			cells.forEach((cell, i) => {
				const part = i === 0 ? 'bow' : i === cells.length - 1 ? 'stern' : 'mid';
				parts.set(key(cell.x, cell.y), `${ship.direction} ${part}`);
			});
		}
		return parts;
	});

	// roving tabindex: only one square is in the tab order
	let focused = $state({ x: 0, y: 0 });
	const buttons = [];

	function iconFor(square) {
		if (pending && pending.x === square.x && pending.y === square.y) return 'target';
		if (square.shot === 'miss') return 'miss';
		if (square.shot === 'hit') return square.sunk ? 'sunk' : 'hit';
		return null;
	}

	function labelFor(square) {
		let text = describeForScreenReader(square, own);
		if (pending && pending.x === square.x && pending.y === square.y) text += ', firing';
		return text;
	}

	function handleKeydown(event) {
		let { x, y } = focused;
		switch (event.key) {
			case 'ArrowUp':
				y = Math.max(0, y - 1);
				break;
			case 'ArrowDown':
				y = Math.min(BOARD_SIZE - 1, y + 1);
				break;
			case 'ArrowLeft':
				x = Math.max(0, x - 1);
				break;
			case 'ArrowRight':
				x = Math.min(BOARD_SIZE - 1, x + 1);
				break;
			case 'Home':
				x = 0;
				break;
			case 'End':
				x = BOARD_SIZE - 1;
				break;
			case 'PageUp':
				y = 0;
				break;
			case 'PageDown':
				y = BOARD_SIZE - 1;
				break;
			default:
				return;
		}
		event.preventDefault();
		focused = { x, y };
		buttons[y * BOARD_SIZE + x]?.focus();
	}

	function handleSubmit(event) {
		event.preventDefault();
		const [x, y] = String(event.submitter?.value ?? '').split(',').map(Number);
		if (Number.isInteger(x) && Number.isInteger(y)) {
			focused = { x, y };
			if (canFire && isValidShot(board, x, y)) onfire(x, y);
		}
	}
</script>

{#snippet grid()}
	<div
		class="board"
		class:interactive
		class:ready={canFire && !pending}
		role={interactive ? 'grid' : 'table'}
		aria-labelledby={labelId}
		aria-busy={pending ? 'true' : undefined}
		onkeydown={interactive ? handleKeydown : undefined}
	>
		<div class="row" role="row">
			<div class="corner" role="columnheader"><span class="visually-hidden">Row</span></div>
			{#each indexes as x (x)}
				<div class="label" role="columnheader">{x + 1}</div>
			{/each}
		</div>

		{#each squares as row, y (y)}
			<div class="row" role="row">
				<div class="label" role="rowheader">{ROW_LABELS[y]}</div>
				{#each row as square (square.x)}
					{@const icon = iconFor(square)}
					{@const isLast = lastShot && lastShot.x === square.x && lastShot.y === square.y}
					{@const isNew = square.shot !== null && !shownAtStart.has(key(square.x, square.y))}
					{@const hull = square.sunk ? null : hulls.get(key(square.x, square.y))}
					<div
						class="square"
						class:ship={square.ship !== null}
						class:hit={square.shot === 'hit'}
						class:miss={square.shot === 'miss'}
						class:sunk={square.sunk}
						class:last={isLast}
						class:flash={isNew && square.shot === 'hit'}
						role={interactive ? 'gridcell' : 'cell'}
					>
						{#if interactive}
							<button
								bind:this={buttons[square.y * BOARD_SIZE + square.x]}
								name="square"
								value="{square.x},{square.y}"
								tabindex={focused.x === square.x && focused.y === square.y ? 0 : -1}
								aria-label={labelFor(square)}
								aria-disabled={!canFire || square.shot !== null || pending ? 'true' : undefined}
								onfocus={() => (focused = { x: square.x, y: square.y })}
							>
								{#if hull}<span class="hull {hull}" class:hit={square.shot === 'hit'} aria-hidden="true"></span>{/if}
								{#if icon}<CellIcon kind={icon} animate={isNew} />{/if}
							</button>
						{:else}
							<span class="visually-hidden">{labelFor(square)}</span>
							{#if hull}<span class="hull {hull}" class:hit={square.shot === 'hit'} aria-hidden="true"></span>{/if}
							{#if icon}<CellIcon kind={icon} animate={isNew} />{/if}
						{/if}
					</div>
				{/each}
			</div>
		{/each}
	</div>
{/snippet}

{#if interactive}
	<form method="POST" action="?/shoot" onsubmit={handleSubmit}>
		{@render grid()}
	</form>
{:else}
	{@render grid()}
{/if}

{#if lastShot}
	<p class="visually-hidden">Last shot on this board: {squareName(lastShot.x, lastShot.y)}.</p>
{/if}

<style>
	form {
		margin: 0;
	}

	.board {
		--label: 1.25rem;
		width: 100%;
		max-width: 26rem;
		display: grid;
		gap: 2px;
		user-select: none;
	}

	.row {
		display: grid;
		grid-template-columns: var(--label) repeat(10, minmax(0, 1fr));
		gap: 2px;
	}

	.label,
	.corner {
		display: grid;
		place-items: center;
		font-size: var(--font-size-xs);
		font-weight: 600;
		color: var(--color-text-muted);
	}

	.square {
		position: relative;
		aspect-ratio: 1;
		display: grid;
		place-items: center;
		background-color: var(--sea);
		border: 1px solid var(--sea-line);
		border-radius: 3px;
		color: var(--miss-ink);
		transition: background-color 0.3s;
	}

	.square.hit {
		color: var(--hit-ink);
	}

	/* hull shape so ships next to each other look separate */
	.hull {
		position: absolute;
		background-color: var(--ship);
	}

	.hull.horizontal {
		top: 16%;
		bottom: 16%;
		left: -3px;
		right: -3px;
	}

	.hull.vertical {
		left: 16%;
		right: 16%;
		top: -3px;
		bottom: -3px;
	}

	.hull.horizontal.bow {
		left: 10%;
		border-radius: 50% 0 0 50%;
	}

	.hull.horizontal.stern {
		right: 10%;
		border-radius: 0 50% 50% 0;
	}

	.hull.vertical.bow {
		top: 10%;
		border-radius: 50% 50% 0 0;
	}

	.hull.vertical.stern {
		bottom: 10%;
		border-radius: 0 0 50% 50%;
	}

	.hull.hit {
		background-color: var(--ship-hit);
	}

	.square.ship.hit {
		color: #ffffff;
	}

	.square :global(.icon) {
		position: relative;
		width: 62%;
		height: 62%;
	}

	.square.sunk {
		background-color: var(--sunk-bg);
		border-color: var(--sunk-bg);
		color: var(--sunk-ink);
	}

	.square.last {
		outline: 3px solid var(--color-text);
		outline-offset: -1px;
		z-index: 1;
	}

	.square.flash {
		animation: flash 0.8s ease-out;
	}

	button {
		width: 100%;
		height: 100%;
		display: grid;
		place-items: center;
		padding: 0;
		border: 0;
		border-radius: 2px;
		background: none;
		color: inherit;
		font: inherit;
		cursor: not-allowed;
	}

	.ready button:not([aria-disabled='true']) {
		cursor: crosshair;
	}

	.ready .square:not(.hit):not(.miss):hover {
		background-color: var(--sea-hover);
	}

	button:focus-visible {
		outline: 3px solid var(--color-accent-dark);
		outline-offset: 1px;
		position: relative;
		z-index: 2;
	}

	@keyframes flash {
		0% {
			background-color: #ffd8a8;
			box-shadow: 0 0 0 4px #ffd8a8;
		}
		100% {
			box-shadow: 0 0 0 0 transparent;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.square {
			transition: none;
		}

		.square.flash {
			animation: none;
		}
	}
</style>
