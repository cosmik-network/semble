export interface Placed {
  x: number;
  y: number;
  r: number;
}

export interface Crowd {
  faces: Placed[];
  grains: Placed[];
  width: number;
  height: number;
}

/** Where a circle of radius r touches both a and b, either side of them */
function touching(a: Placed, b: Placed, r: number, gap: number) {
  const ra = a.r + r + gap;
  const rb = b.r + r + gap;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  if (d === 0 || d > ra + rb || d < Math.abs(ra - rb)) return [];
  const along = (ra * ra - rb * rb + d * d) / (2 * d);
  const across = Math.sqrt(Math.max(0, ra * ra - along * along));
  const mx = a.x + (dx * along) / d;
  const my = a.y + (dy * along) / d;
  return [
    { x: mx - (dy * across) / d, y: my + (dx * across) / d },
    { x: mx + (dy * across) / d, y: my - (dx * across) / d },
  ];
}

/**
 * Packs circles, biggest first, into a tight round cluster: each settles
 * against two already placed, as near the cluster's middle as it fits
 */
function pack(radii: number[], gap: number): Placed[] {
  const placed: Placed[] = [];

  for (const r of radii) {
    if (placed.length < 2) {
      placed.push({ x: placed.length ? placed[0].r + r + gap : 0, y: 0, r });
      continue;
    }

    // The middle by area, so the cluster grows round instead of lopsided
    const area = placed.reduce((sum, p) => sum + p.r * p.r, 0);
    const cx = placed.reduce((sum, p) => sum + p.x * p.r * p.r, 0) / area;
    const cy = placed.reduce((sum, p) => sum + p.y * p.r * p.r, 0) / area;

    let best = { x: cx, y: cy };
    let bestDistance = Infinity;
    for (let i = 0; i < placed.length; i++) {
      for (let j = i + 1; j < placed.length; j++) {
        for (const spot of touching(placed[i], placed[j], r, gap)) {
          const distance = Math.hypot(spot.x - cx, spot.y - cy);
          if (distance >= bestDistance) continue;
          const fits = placed.every(
            (p) =>
              Math.hypot(p.x - spot.x, p.y - spot.y) >= p.r + r + gap - 1e-6,
          );
          if (fits) {
            best = spot;
            bestDistance = distance;
          }
        }
      }
    }
    placed.push({ ...best, r });
  }

  return placed;
}

/**
 * One round crowd: the faces packed at its heart, and `count` equal grains
 * on a hexagonal grid filling in around them, nearest the middle first
 */
export function crowd(
  faceRadii: number[],
  count: number,
  grainR: number,
  gap = 2,
): Crowd {
  const faces = pack(faceRadii, gap);
  const area = faces.reduce((sum, p) => sum + p.r * p.r, 0);
  const cx = faces.reduce((sum, p) => sum + p.x * p.r * p.r, 0) / area;
  const cy = faces.reduce((sum, p) => sum + p.y * p.r * p.r, 0) / area;

  const grains: Placed[] = [];
  if (count > 0 && grainR > 0) {
    const step = 2 * grainR + gap / 2;
    const rowStep = (step * Math.sqrt(3)) / 2;
    const facesReach = Math.max(
      ...faces.map((p) => Math.hypot(p.x - cx, p.y - cy) + p.r),
    );
    // Generous enough to hold the faces and every grain around them
    const reach = Math.sqrt(facesReach ** 2 + (count * step * step) / 2) + step;
    const spots: Placed[] = [];
    for (let row = -Math.ceil(reach / rowStep); row * rowStep <= reach; row++) {
      for (let col = -Math.ceil(reach / step); col * step <= reach; col++) {
        const x = cx + col * step + (row % 2 === 0 ? 0 : step / 2);
        const y = cy + row * rowStep;
        const clear = faces.every(
          (p) => Math.hypot(p.x - x, p.y - y) >= p.r + grainR + gap,
        );
        if (clear) spots.push({ x, y, r: grainR });
      }
    }
    spots.sort(
      (a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy),
    );
    grains.push(...spots.slice(0, count));
  }

  const all = [...faces, ...grains];
  const left = Math.min(...all.map((p) => p.x - p.r));
  const top = Math.min(...all.map((p) => p.y - p.r));
  const shift = (p: Placed) => ({ x: p.x - left, y: p.y - top, r: p.r });
  return {
    faces: faces.map(shift),
    grains: grains.map(shift),
    width: Math.max(...all.map((p) => p.x + p.r)) - left,
    height: Math.max(...all.map((p) => p.y + p.r)) - top,
  };
}
