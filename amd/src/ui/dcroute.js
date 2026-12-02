// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Wire routing for LogicLab DC mode. DC pins have no direction of signal, so a wire leaves each pin on the side the pin
 * sits on (left, right or up), then joins the two stubs with horizontal and vertical segments. Of a set of candidate paths
 * the router keeps the one that does not cross a component body, does not lie on top of a wire of another net and has
 * the fewest bends.
 *
 * @module     filter_logiclab/ui/dcroute
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const STUB = 20;
const STEP = 10;
const MARGIN = 6;

/**
 * Exit direction of a DC pin: away from the body.
 *
 * @param {{x: number, y: number}} p pin position relative to the node
 * @param {{w: number, h: number}} size node size
 * @returns {{dx: number, dy: number}}
 */
export function pinDirection(p, size) {
    if (p.y <= 0) {
        return {dx: 0, dy: -1};
    }
    if (p.y >= size.h) {
        return {dx: 0, dy: 1};
    }
    return {dx: p.x <= size.w / 2 ? -1 : 1, dy: 0};
}

const snap = (v) => Math.round(v / STEP) * STEP;

/**
 * Split a polyline into axis-aligned segments, dropping zero-length ones.
 *
 * @param {{x: number, y: number}[]} pts points
 * @returns {{x1: number, y1: number, x2: number, y2: number}[]}
 */
function segments(pts) {
    const out = [];
    for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1];
        const q = pts[i];
        if (p.x !== q.x || p.y !== q.y) {
            out.push({x1: p.x, y1: p.y, x2: q.x, y2: q.y});
        }
    }
    return out;
}

/**
 * Length of the part of a segment that lies inside a rectangle.
 *
 * @param {object} s segment
 * @param {{x1: number, y1: number, x2: number, y2: number}} r rectangle
 * @returns {number}
 */
function insideLength(s, r) {
    if (s.y1 === s.y2) {
        if (s.y1 <= r.y1 || s.y1 >= r.y2) {
            return 0;
        }
        return Math.max(0, Math.min(Math.max(s.x1, s.x2), r.x2) - Math.max(Math.min(s.x1, s.x2), r.x1));
    }
    if (s.x1 <= r.x1 || s.x1 >= r.x2) {
        return 0;
    }
    return Math.max(0, Math.min(Math.max(s.y1, s.y2), r.y2) - Math.max(Math.min(s.y1, s.y2), r.y1));
}

/**
 * Length two collinear segments share, and whether two perpendicular segments cross.
 *
 * @param {object} s segment
 * @param {object} o other segment
 * @returns {{overlap: number, cross: boolean}}
 */
function relation(s, o) {
    const sh = s.y1 === s.y2;
    const oh = o.y1 === o.y2;
    if (sh && oh) {
        if (Math.abs(s.y1 - o.y1) >= 4) {
            return {overlap: 0, cross: false};
        }
        const lo = Math.max(Math.min(s.x1, s.x2), Math.min(o.x1, o.x2));
        const hi = Math.min(Math.max(s.x1, s.x2), Math.max(o.x1, o.x2));
        return {overlap: Math.max(0, hi - lo), cross: false};
    }
    if (!sh && !oh) {
        if (Math.abs(s.x1 - o.x1) >= 4) {
            return {overlap: 0, cross: false};
        }
        const lo = Math.max(Math.min(s.y1, s.y2), Math.min(o.y1, o.y2));
        const hi = Math.min(Math.max(s.y1, s.y2), Math.max(o.y1, o.y2));
        return {overlap: Math.max(0, hi - lo), cross: false};
    }
    const h = sh ? s : o;
    const v = sh ? o : s;
    const cross = v.x1 > Math.min(h.x1, h.x2) && v.x1 < Math.max(h.x1, h.x2) &&
        h.y1 > Math.min(v.y1, v.y2) && h.y1 < Math.max(v.y1, v.y2);
    return {overlap: 0, cross};
}

/**
 * Cost of a candidate path.
 *
 * @param {{x: number, y: number}[]} pts full path from pin to pin
 * @param {object[]} obstacles rectangles of the component bodies
 * @param {object[]} taken segments of wires already routed, each with a net
 * @param {string} net net of this wire
 * @returns {number}
 */
function cost(pts, obstacles, taken, net) {
    const segs = segments(pts);
    let total = 0;
    segs.forEach((s, i) => {
        total += Math.abs(s.x2 - s.x1) + Math.abs(s.y2 - s.y1);
        // The first and last segments are the stubs on the pin side; they start on a body edge.
        const end = pts[pts.length - 1];
        const inner = !(s.x1 === pts[0].x && s.y1 === pts[0].y) && !(s.x2 === end.x && s.y2 === end.y);
        obstacles.forEach((r) => {
            const len = insideLength(s, r);
            if (len > 0 && (inner || !r.own)) {
                total += 1000 + len * 20;
            }
        });
        taken.forEach((o) => {
            if (o.net === net) {
                return;
            }
            const rel = relation(s, o);
            total += rel.overlap * 40 + (rel.cross ? 250 : 0);
        });
        if (i > 0) {
            const p = segs[i - 1];
            const turned = (p.y1 === p.y2) !== (s.y1 === s.y2);
            total += turned ? 15 : 0;
            const back = !turned && ((p.x2 - p.x1) * (s.x2 - s.x1) < 0 || (p.y2 - p.y1) * (s.y2 - s.y1) < 0);
            total += back ? 500 : 0;
        }
    });
    return total;
}

/**
 * Remove repeated points and points in the middle of a straight run that keeps its direction.
 *
 * @param {{x: number, y: number}[]} pts points
 * @returns {{x: number, y: number}[]}
 */
function simplify(pts) {
    const out = [];
    pts.forEach((p) => {
        const last = out[out.length - 1];
        if (last && last.x === p.x && last.y === p.y) {
            return;
        }
        const prev = out[out.length - 2];
        const straight = prev && last && (((prev.x === last.x && last.x === p.x) && (last.y - prev.y) * (p.y - last.y) > 0) ||
            ((prev.y === last.y && last.y === p.y) && (last.x - prev.x) * (p.x - last.x) > 0));
        if (straight) {
            out[out.length - 1] = p;
            return;
        }
        out.push(p);
    });
    return out;
}

/**
 * Route one DC wire.
 *
 * @param {{x: number, y: number, dx: number, dy: number}} a first pin, absolute, with its exit direction
 * @param {{x: number, y: number, dx: number, dy: number}} b second pin
 * @param {{x1: number, y1: number, x2: number, y2: number, id: string}[]} obstacles component bodies
 * @param {object[]} taken segments routed before, each with a net; this wire's segments are added to it
 * @param {string} net net of this wire
 * @param {string[]} owners ids of the two components the wire connects
 * @returns {string} SVG path data
 */
export function routeDc(a, b, obstacles, taken, net, owners) {
    const sa = {x: a.x + a.dx * STUB, y: a.y + a.dy * STUB};
    const sb = {x: b.x + b.dx * STUB, y: b.y + b.dy * STUB};
    const obs = obstacles.map((r) => ({
        x1: r.x1 - MARGIN, y1: r.y1 - MARGIN, x2: r.x2 + MARGIN, y2: r.y2 + MARGIN, own: owners.includes(r.id),
    }));
    const xs = new Set([sa.x, sb.x, snap((sa.x + sb.x) / 2)]);
    const ys = new Set([sa.y, sb.y, snap((sa.y + sb.y) / 2)]);
    obstacles.forEach((r) => {
        xs.add(snap(r.x1 - STUB));
        xs.add(snap(r.x2 + STUB));
        ys.add(snap(r.y1 - STUB));
        ys.add(snap(r.y2 + STUB));
    });
    const candidates = [
        [sa, {x: sb.x, y: sa.y}, sb],
        [sa, {x: sa.x, y: sb.y}, sb],
    ];
    xs.forEach((x) => candidates.push([sa, {x, y: sa.y}, {x, y: sb.y}, sb]));
    ys.forEach((y) => candidates.push([sa, {x: sa.x, y}, {x: sb.x, y}, sb]));
    // Two-channel detours: out along a column, across a row, then along another column.
    xs.forEach((x1) => ys.forEach((y) => {
        candidates.push([sa, {x: x1, y: sa.y}, {x: x1, y}, {x: sb.x, y}, sb]);
        candidates.push([sa, {x: sa.x, y}, {x: x1, y}, {x: x1, y: sb.y}, sb]);
    }));
    let best = null;
    let bestCost = Infinity;
    candidates.forEach((mid) => {
        // The cost sees the stubs as separate segments, so only they may touch the bodies of the two components.
        const pts = [a, ...mid, b];
        const c = cost(pts, obs, taken, net);
        if (c < bestCost) {
            bestCost = c;
            best = pts;
        }
    });
    best = simplify(best);
    segments(best).forEach((s) => taken.push({...s, net}));
    return 'M' + best.map((p) => `${p.x},${p.y}`).join(' L');
}

/**
 * Group DC wires into nets: wires that share a pin belong to the same net.
 *
 * @param {{from: string, to: string}[]} wires circuit wires
 * @returns {Map<string, string>} pin key to net id
 */
export function dcNets(wires) {
    const parent = new Map();
    const find = (k) => {
        if (!parent.has(k)) {
            parent.set(k, k);
        }
        let r = k;
        while (parent.get(r) !== r) {
            r = parent.get(r);
        }
        parent.set(k, r);
        return r;
    };
    wires.forEach((w) => {
        const ra = find(w.from);
        const rb = find(w.to);
        if (ra !== rb) {
            parent.set(ra, rb);
        }
    });
    const out = new Map();
    parent.forEach((_, k) => out.set(k, find(k)));
    return out;
}
