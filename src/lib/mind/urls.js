// PUBLIC_REALTIME_URL may be written as http(s) or ws(s); these give the two forms we need.

function parse(base) {
	const url = new URL(base);
	url.pathname = '/';
	url.search = '';
	url.hash = '';
	return url;
}

export function socketUrl(base) {
	const url = parse(base);
	url.protocol = url.protocol === 'https:' || url.protocol === 'wss:' ? 'wss:' : 'ws:';
	return url.toString();
}

export function healthUrl(base) {
	const url = parse(base);
	url.protocol = url.protocol === 'https:' || url.protocol === 'wss:' ? 'https:' : 'http:';
	url.pathname = '/health';
	return url.toString();
}
