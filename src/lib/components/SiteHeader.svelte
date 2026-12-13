<script>
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	let { user = null } = $props();

	const links = [
		{ route: '/', label: 'Home', match: (id) => id === '/' },
		{ route: '/crossword', label: 'Crossword', match: (id) => id === '/crossword' },
		{ route: '/2048', label: '2048', match: (id) => id === '/2048' },
		{
			route: '/games/battleship',
			label: 'Battleship',
			match: (id) => id?.startsWith('/games/battleship') ?? false
		},
		{
			route: '/games/the-mind',
			label: 'The Mind',
			match: (id) => id?.startsWith('/games/the-mind') ?? false
		},
		{ route: '/high-score', label: 'High scores', match: (id) => id === '/high-score' },
		{ route: '/about', label: 'About', match: (id) => id === '/about' },
		{ route: '/contact', label: 'Contact', match: (id) => id === '/contact' }
	];

	let loggingOut = $state(false);

	// send people back to this page after logging in
	let returnTo = $derived(
		['/login', '/register'].includes(page.url.pathname)
			? (page.url.searchParams.get('redirectTo') ?? '/games/battleship')
			: page.url.pathname
	);
	let returnQuery = $derived(`?redirectTo=${encodeURIComponent(returnTo)}`);

	function logout() {
		loggingOut = true;
		return async ({ update }) => {
			await update();
			loggingOut = false;
		};
	}
</script>

<header>
	<a href={resolve('/')} class="site-title">Jason Te</a>

	<div class="account">
		{#if user}
			<span class="user">
				<span class="avatar" aria-hidden="true">{user.username.slice(0, 1).toUpperCase()}</span>
				<span class="visually-hidden">Logged in as</span>
				<span class="username">{user.username}</span>
			</span>
			<form method="POST" action={resolve('/logout')} use:enhance={logout}>
				<button class="text-button" disabled={loggingOut}>
					{loggingOut ? 'Logging out...' : 'Log out'}
				</button>
			</form>
		{:else}
			<a
				href="{resolve('/login')}{returnQuery}"
				aria-current={page.route.id === '/login' ? 'page' : undefined}>Log in</a
			>
			<a
				href="{resolve('/register')}{returnQuery}"
				class="register"
				aria-current={page.route.id === '/register' ? 'page' : undefined}>Register</a
			>
		{/if}
	</div>

	<nav aria-label="Main">
		<ul>
			{#each links as link (link.route)}
				<li class:home={link.route === '/'}>
					<a href={resolve(link.route)} aria-current={link.match(page.route.id) ? 'page' : undefined}>
						{link.label}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
</header>

<style>
	header {
		position: sticky;
		top: 0;
		z-index: 5;
		background-color: var(--color-bg);
		border-bottom: 1px solid var(--color-border);
		padding: var(--space-2) var(--space-3);
		display: grid;
		grid-template-columns: auto 1fr auto;
		grid-template-areas: 'title nav account';
		align-items: center;
		gap: var(--space-2);
	}

	.site-title {
		grid-area: title;
		font-size: var(--font-size-lg);
		font-weight: 700;
		color: var(--color-text);
		text-decoration: none;
		display: flex;
		align-items: center;
		min-height: var(--tap-min);
		white-space: nowrap;
	}

	.site-title::before {
		content: '▶' / '';
		color: var(--color-accent);
		margin-right: var(--space-2);
	}

	nav {
		grid-area: nav;
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		justify-content: center;
		gap: var(--space-1);
	}

	nav a,
	.account a {
		display: flex;
		align-items: center;
		min-height: var(--tap-min);
		padding: 0 var(--space-3);
		color: var(--color-text);
		text-decoration: none;
		border-bottom: 3px solid transparent;
		border-radius: var(--radius);
		white-space: nowrap;
		transition:
			color 0.2s,
			background-color 0.2s;
	}

	nav a[aria-current='page'],
	.account a[aria-current='page'] {
		color: var(--color-accent);
		font-weight: 600;
		border-bottom-color: var(--color-accent);
	}

	nav a:hover,
	.account a:hover {
		color: var(--color-accent-dark);
		background-color: var(--color-surface);
	}

	.account {
		grid-area: account;
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: var(--space-2);
	}

	.account .register {
		border: 1px solid var(--color-accent);
		color: var(--color-accent-dark);
	}

	.user {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		min-width: 0;
	}

	.avatar {
		display: grid;
		place-items: center;
		flex: none;
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		background-color: var(--color-accent-dark);
		color: #ffffff;
		font-weight: 700;
	}

	.username {
		font-weight: 600;
		max-width: 12ch;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	form {
		margin: 0;
	}

	.text-button {
		min-height: var(--tap-min);
		padding: 0 var(--space-2);
		border: 0;
		border-radius: var(--radius);
		background: none;
		color: var(--color-accent-dark);
		font: inherit;
		text-decoration: underline;
		cursor: pointer;
		white-space: nowrap;
	}

	.text-button:hover {
		background-color: var(--color-surface);
	}

	/* Not enough room for everything on one row: the nav gets its own row. */
	@media (max-width: 64rem) {
		header {
			grid-template-columns: auto 1fr;
			grid-template-areas:
				'title account'
				'nav nav';
			row-gap: 0;
		}

		ul {
			justify-content: flex-start;
			flex-wrap: wrap;
		}
	}

	/* Phones: the nav becomes a bar along the bottom of the screen. */
	@media (max-width: 40rem) {
		header {
			padding: var(--space-1) var(--space-2);
		}

		nav {
			position: fixed;
			bottom: 0;
			left: 0;
			right: 0;
			background-color: var(--color-bg);
			border-top: 1px solid var(--color-border);
		}

		/* two rows of four, so every link stays readable and tappable at 320px */
		ul {
			display: grid;
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 0;
		}

		/* The site title already links home. */
		.home {
			display: none;
		}

		nav a {
			justify-content: center;
			padding: 0 var(--space-1);
			font-size: var(--font-size-xs);
			text-align: center;
			white-space: normal;
			line-height: 1.2;
		}

		.account a,
		.text-button {
			padding: 0 var(--space-2);
			font-size: var(--font-size-sm);
		}

		.username {
			max-width: 7ch;
			font-size: var(--font-size-sm);
		}

		.avatar {
			width: 1.75rem;
			height: 1.75rem;
		}
	}
</style>
