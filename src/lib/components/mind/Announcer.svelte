<script>
	// Reads game events to screen readers. Visually hidden; the same events are on screen elsewhere.
	let { text = '' } = $props();
</script>

<p class="visually-hidden" aria-live="polite" aria-atomic="true">{text}</p>
