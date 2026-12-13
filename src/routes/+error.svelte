<script>
	import { invalidateAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	const TITLES = {
		401: 'Log in to see this game',
		403: 'This game is private',
		404: 'Page not found',
		409: 'This game has already started',
		503: 'The game server is waking up'
	};

	let title = $derived(TITLES[page.status] ?? 'Something went wrong');
	let loginHref = $derived(
		`${resolve('/login')}?redirectTo=${encodeURIComponent(page.url.pathname)}`
	);
	let retrying = $state(false);

	async function retry() {
		retrying = true;
		await invalidateAll();
		retrying = false;
	}
</script>

<svelte:head>
	<title>{title} | Jason Te</title>
</svelte:head>

<h1>{title}</h1>
<p class="notice error" role="alert">{page.error?.message ?? 'Unexpected error.'} (Error {page.status})</p>

{#if page.status === 401}
	<p>
		Only the two players can follow a game while it's being played. Once it's over, anyone can view
		it.
	</p>
	<p><a class="button" href={loginHref}>Log in</a></p>
{:else if page.status === 403}
	<p>You're not one of the players in this game. You can watch it once it's finished.</p>
{:else if page.status === 409}
	<p>
		Only the players who were in the room when it started can open this game. Start a new room, or join
		an open one.
	</p>
	<p><a class="button" href={resolve('/games/the-mind')}>See The Mind rooms</a></p>
{:else if page.status >= 500}
	<p>
		<button class="button" onclick={retry} disabled={retrying}>
			{retrying ? 'Trying again...' : 'Try again'}
		</button>
	</p>
{/if}

<p>
	<a href={resolve('/games/the-mind')}>The Mind</a> · <a href={resolve('/games/battleship')}>Battleship</a> ·
	<a href={resolve('/')}>Home</a>
</p>
