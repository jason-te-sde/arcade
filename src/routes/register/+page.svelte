<script>
	import { enhance } from '$app/forms';
	import GithubButton from '#lib/components/GithubButton.svelte';
	import { resolve } from '$app/paths';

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
	<title>Register | Jason Te</title>
</svelte:head>

<div class="auth-card">
	<h1>Create an account</h1>
	<p>Other players only ever see your display name, never your email.</p>

	<form method="POST" class="form" use:enhance={submit} aria-busy={submitting}>
		<div class="field">
			<label for="email">Email</label>
			<input id="email" name="email" type="email" autocomplete="email" required value={form?.email ?? ''} />
		</div>
		<div class="field">
			<label for="username">Display name</label>
			<input
				id="username"
				name="username"
				autocomplete="username"
				required
				minlength="3"
				maxlength="20"
				pattern={'[A-Za-z0-9_\\-]{3,20}'}
				aria-describedby="username-hint"
				value={form?.username ?? ''}
			/>
			<p class="hint" id="username-hint">3 to 20 letters, numbers, dashes or underscores.</p>
		</div>
		<div class="field">
			<label for="password">Password</label>
			<input
				id="password"
				name="password"
				type="password"
				autocomplete="new-password"
				required
				minlength="8"
				aria-describedby="password-hint"
			/>
			<p class="hint" id="password-hint">At least 8 characters.</p>
		</div>
		<div class="field">
			<label for="confirm">Confirm password</label>
			<input id="confirm" name="confirm" type="password" autocomplete="new-password" required minlength="8" />
		</div>

		{#if form?.message}
			<p class="form-error" role="alert">{form.message}</p>
		{/if}

		<button class="button" disabled={submitting}>
			{#if submitting}<span class="spinner" aria-hidden="true"></span> Creating account...{:else}Create account{/if}
		</button>
	</form>

	{#if data.githubEnabled}
		<GithubButton redirectTo={data.redirectTo} label="Sign up with GitHub" />
	{/if}

	<p>
		Already have an account?
		<a href="{resolve('/login')}?redirectTo={encodeURIComponent(data.redirectTo)}">Log in</a>
	</p>
</div>
