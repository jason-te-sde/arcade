export function load({ locals }) {
	const user = locals.user;
	return {
		user: user ? { id: user.id, username: user.username, email: user.email } : null
	};
}
