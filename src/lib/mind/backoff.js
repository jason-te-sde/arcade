// Wait before reconnect attempt n (from 0): 1 s, 2 s, 4 s, 8 s, then 10 s.
export function backoffDelay(attempt) {
	return Math.min(1000 * 2 ** attempt, 10_000);
}
