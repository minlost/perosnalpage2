export const MAX_PLAYERS = 16;

export interface Seat {
  /** Position on the board in percent. */
  x: number;
  y: number;
  /** Direction from the centre in degrees, 0 = up, clockwise. */
  angle: number;
}

/** The board is 3:4, so percentages convert to real distances in this ratio. */
const BOARD_W = 3;
const BOARD_H = 4;

/** Spreads players evenly around an ellipse, first one at the top. */
export function seatPlayers(count: number): Seat[] {
  return Array.from({ length: count }, (_, i) => {
    const t = (i / count) * 2 * Math.PI;
    const round = Math.cos(t);
    // big groups: even out the row spacing, otherwise names at the top and
    // bottom of the ellipse collide side by side
    const evenRows = 1 - (2 * Math.acos(round)) / Math.PI;
    const dx = 37 * Math.sin(t);
    const dy = -45 * (count > 9 ? 0.4 * round + 0.6 * evenRows : round);
    const angle = (Math.atan2(dx * BOARD_W, -dy * BOARD_H) * 180) / Math.PI;
    return { x: 50 + dx, y: 50 + dy, angle: (angle + 360) % 360 };
  });
}

/** Shortest distance between two directions, 0–180. */
export function angleGap(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

export function nearestSeat(seats: Seat[], rotation: number): number {
  const angle = ((rotation % 360) + 360) % 360;
  let best = 0;
  seats.forEach((seat, i) => {
    if (angleGap(seat.angle, angle) < angleGap(seats[best].angle, angle)) best = i;
  });
  return best;
}

/**
 * Final rotation for a spin that ends on `target`. The bottle stops a little
 * off-centre so it looks natural, but always clearly closest to the target.
 */
export function landingRotation(
  seats: Seat[],
  target: number,
  from: number,
  direction: 1 | -1,
  turns: number,
): number {
  const { angle } = seats[target];
  const room = Math.min(
    60,
    ...seats.filter((_, i) => i !== target).map((seat) => angleGap(seat.angle, angle)),
  );
  const stop = angle + (Math.random() - 0.5) * room * 0.5;
  const travel = ((((stop - from) * direction) % 360) + 360) % 360;
  return from + direction * (travel + turns * 360);
}
