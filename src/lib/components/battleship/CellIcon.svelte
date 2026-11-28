<script>
	// different shapes so it works without colour: dot = miss, X = hit, boxed X = sunk, crosshair = firing
	let { kind, animate = false } = $props();
</script>

<svg class="icon {kind}" class:animate viewBox="0 0 24 24" aria-hidden="true" focusable="false">
	{#if kind === 'miss'}
		<circle class="ripple" cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.5" />
		<circle cx="12" cy="12" r="3.5" fill="currentColor" />
	{:else if kind === 'hit'}
		<path d="M5 5 L19 19 M19 5 L5 19" stroke="currentColor" stroke-width="4" stroke-linecap="round" />
	{:else if kind === 'sunk'}
		<rect x="2.5" y="2.5" width="19" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="2" />
		<path d="M7 7 L17 17 M17 7 L7 17" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" />
	{:else if kind === 'target'}
		<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2" />
		<path
			d="M12 2 V7 M12 17 V22 M2 12 H7 M17 12 H22"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
		/>
	{/if}
</svg>

<style>
	.icon {
		display: block;
		width: 70%;
		height: 70%;
		overflow: visible;
	}

	.target {
		animation: aim 0.9s ease-in-out infinite;
	}

	.animate {
		animation: pop 0.45s cubic-bezier(0.2, 1.6, 0.4, 1) both;
	}

	.animate.miss .ripple {
		transform-origin: center;
		animation: ripple 0.9s ease-out both;
	}

	.animate.hit {
		animation:
			pop 0.45s cubic-bezier(0.2, 1.6, 0.4, 1) both,
			shake 0.4s 0.4s ease-in-out;
	}

	.animate.sunk {
		animation:
			pop 0.45s cubic-bezier(0.2, 1.6, 0.4, 1) both,
			shake 0.5s 0.4s ease-in-out;
	}

	@keyframes pop {
		from {
			transform: scale(0.2);
			opacity: 0;
		}
		to {
			transform: scale(1);
			opacity: 1;
		}
	}

	@keyframes ripple {
		from {
			transform: scale(0.3);
			opacity: 1;
		}
		to {
			transform: scale(1);
			opacity: 1;
		}
	}

	@keyframes shake {
		0%,
		100% {
			transform: translateX(0);
		}
		25% {
			transform: translateX(-12%);
		}
		75% {
			transform: translateX(12%);
		}
	}

	@keyframes aim {
		50% {
			transform: scale(0.8) rotate(45deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.icon,
		.icon .ripple {
			animation: none !important;
		}
	}
</style>
