<script>
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import GithubButton from '#lib/components/GithubButton.svelte';

	let { data, form } = $props();
	let submitting = $state(false);

	function submit() {
		submitting = true;
		return async ({ update }) => {
			await update({ reset: false });
			submitting = false;
		};
	}
</script>

<svelte:head>
	<title>Log in | Jason Te</title>
</svelte:head>

<style>
	.github-error {
		margin-bottom: var(--space-3);
		max-width: 24rem;
	}
</style>

<div class="auth-card">
	<h1>Log in</h1>
	<p>Log in to play The Mind with friends, or Battleship against friends or the AI.</p>

	{#if data.githubError}
		<p class="form-error github-error" role="alert">{data.githubError}</p>
	{/if}

	<form method="POST" class="form" use:enhance={submit} aria-busy={submitting}>
		<div class="field">
			<label for="email">Email</label>
			<input id="email" name="email" type="email" autocomplete="email" required value={form?.email ?? ''} />
		</div>
		<div class="field">
			<label for="password">Password</label>
			<input id="password" name="password" type="password" autocomplete="current-password" required />
		</div>

		{#if form?.message}
			<p class="form-error" role="alert">{form.message}</p>
		{/if}

		<button class="button" disabled={submitting}>
			{#if submitting}<span class="spinner" aria-hidden="true"></span> Logging in...{:else}Log in{/if}
		</button>
	</form>

	{#if data.githubEnabled}
		<GithubButton redirectTo={data.redirectTo} />
	{/if}

	<p>
		New here?
		<a href="{resolve('/register')}?redirectTo={encodeURIComponent(data.redirectTo)}">Create an account</a>
	</p>
</div>
