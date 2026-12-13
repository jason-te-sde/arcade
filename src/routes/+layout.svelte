<script>
	import '#lib/styles/global.css';
	import { onMount } from 'svelte';
	import { navigating } from '$app/state';
	import { resolve } from '$app/paths';
	import { PUBLIC_REALTIME_URL } from '$app/env/public';
	import { healthUrl } from '#lib/mind/urls.js';
	import favicon from '#lib/assets/favicon.svg';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import { game } from '#lib/game2048/game.svelte.js';

	let { children, data } = $props();

	// Restore the saved 2048 game on any page, so the home page can show the best score too
	onMount(() => game.load());

	// Render's free tier puts the API and the realtime service to sleep. Nudge both
	// awake once per tab, as soon as someone opens the site, never on a timer.
	onMount(() => {
		try {
			if (sessionStorage.getItem('arcade-woke')) return;
			sessionStorage.setItem('arcade-woke', '1');
		} catch {
			// storage blocked: wake anyway
		}
		fetch(resolve('/wake'), { method: 'POST' }).catch(() => {});
		if (PUBLIC_REALTIME_URL) {
			// /health allows this site by CORS. Read the body: an unread no-cors response
			// never counts as finished, so Lighthouse waited 45 s for every page.
			fetch(healthUrl(PUBLIC_REALTIME_URL), { cache: 'no-store' })
				.then((res) => res.text())
				.catch(() => {});
		}
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<a class="skip-link" href="#main">Skip to main content</a>

{#if navigating.to}
	<div class="loading-bar" aria-hidden="true"></div>
	<div class="loading-pill" aria-hidden="true"><span class="spinner"></span>Loading...</div>
{/if}
<p class="visually-hidden" aria-live="polite">{navigating.to ? 'Loading page...' : ''}</p>

<SiteHeader user={data.user} />
<main id="main" aria-busy={navigating.to ? 'true' : undefined}>
	{@render children()}
</main>
<SiteFooter />

<style>
	main {
		max-width: var(--max-width-page);
		margin: 0 auto;
		padding: var(--space-4) var(--space-3);
	}

	.skip-link {
		position: absolute;
		top: var(--space-2);
		left: var(--space-3);
		z-index: 10;
		padding: var(--space-2) var(--space-3);
		background-color: var(--color-bg);
		color: var(--color-accent-dark);
		transform: translateY(-200%);
	}

	.skip-link:focus {
		transform: none;
	}

	.loading-bar {
		position: fixed;
		top: 0;
		left: 0;
		z-index: 20;
		height: 4px;
		width: 100%;
		background: linear-gradient(90deg, transparent, var(--color-accent), transparent);
		background-size: 50% 100%;
		background-repeat: no-repeat;
		animation: loading 1s ease-in-out infinite;
	}

	/* delayed so it doesn't flash on fast pages */
	.loading-pill {
		position: fixed;
		top: var(--space-3);
		left: 50%;
		z-index: 20;
		display: flex;
		align-items: center;
		padding: var(--space-1) var(--space-3);
		border-radius: 999px;
		background-color: var(--color-text);
		color: #ffffff;
		font-size: var(--font-size-sm);
		font-weight: 600;
		box-shadow: 0 2px 8px rgb(0 0 0 / 0.25);
		transform: translateX(-50%);
		animation: appear 0.2s 0.3s both;
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@keyframes loading {
		from {
			background-position: -50% 0;
		}
		to {
			background-position: 150% 0;
		}
	}

	@media (max-width: 40rem) {
		main {
			padding: var(--space-3) var(--space-3);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.loading-bar {
			animation: none;
			background: var(--color-accent);
		}
	}
</style>
