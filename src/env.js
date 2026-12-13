import { defineEnvVars } from '@sveltejs/kit/env';

/** @param {string | undefined} value */
function optional(value) {
	return value === '' ? undefined : value;
}

// Read when the server starts (set them in Render's dashboard). API_URL and ORIGIN
// are read directly by src/lib/server/api.js and adapter-node.
export const variables = defineEnvVars({
	PUBLIC_REALTIME_URL: {
		public: true,
		schema: optional,
		description: 'The realtime (WebSocket) service, e.g. https://jason-te-arcade-realtime.onrender.com'
	},
	GITHUB_CLIENT_ID: {
		schema: optional,
		description: 'Client id of the GitHub OAuth app. Unset hides GitHub login.'
	}
});
