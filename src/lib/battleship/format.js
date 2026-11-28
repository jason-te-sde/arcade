// rows A-J (y), columns 1-10 (x)
export const ROW_LABELS = 'ABCDEFGHIJ';

// x = 6, y = 1 -> 'B7'
export function squareName(x, y) {
	return `${ROW_LABELS[y]}${x + 1}`;
}

export function shipName(name) {
	return name ? name[0].toUpperCase() + name.slice(1) : '';
}

// aria-label text for a square
export function describeForScreenReader(square, own) {
	const name = squareName(square.x, square.y);
	if (square.shot === 'miss') return `${name}, miss`;
	if (square.shot === 'hit' && square.sunk) return `${name}, hit, ${shipName(square.ship)} sunk`;
	if (square.shot === 'hit') return square.ship ? `${name}, hit on ${own ? 'your ' : ''}${square.ship}` : `${name}, hit`;
	if (square.ship) return `${name}, ${own ? 'your ' : ''}${square.ship}`;
	return own ? `${name}, water` : `${name}, not fired at`;
}

// e.g. "You fired at B7: hit!" (mySeat is null for spectators)
export function describeShot(shot, mySeat) {
	if (!shot) return '';
	const mine = mySeat !== null && shot.seat === mySeat;
	const who = mine ? 'You' : shot.by;
	const start = `${who} fired at ${squareName(shot.x, shot.y)}`;
	if (!shot.hit) return `${start}: miss.`;
	if (!shot.sunk) return `${start}: hit!`;
	const whose = mySeat === null ? 'a' : mine ? 'their' : 'your';
	return `${start}: hit! ${who} sank ${whose} ${shot.sunk}.`;
}
