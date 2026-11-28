export function load({ locals }) {
	const user = locals.user;
	return {
		user: user ? { username: user.username, email: user.email } : null
	};
}
