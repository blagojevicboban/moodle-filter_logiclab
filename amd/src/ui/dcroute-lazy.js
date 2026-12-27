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
 * Wire routing for LogicLab (digital and DC modes). A wire leaves each pin on the side the pin sits on,
 * then joins the two stubs with horizontal and vertical segments. An A* search over a sparse grid of channels (beside the
 * component bodies, through the pin stubs and half way between them) finds the cheapest path: length plus penalties for
 * bends, for crossing a component body, and for crossing or covering a wire of another net.
 *
 * @module     filter_logiclab/ui/dcroute-lazy
 * @copyright  2026 Boban BlagojeviÄ‡
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const STUB = 20;
const STEP = 10;
const MARGIN = 6;
const BEND_COST = 15;
const BACK_COST = 500;
const BODY_COST = 1000;
const BODY_LENGTH_COST = 20;
const OVERLAP_COST = 40;
const CROSS_COST = 250;
// Radius of the arc with which a wire hops over a wire of another net.
const HOP = 5;

/**
 * Exit direction of a DC pin: away from the body; 0, 0 for a junction.
 *
 * @param {{x: number, y: number}} p pin position relative to the node
 * @param {{w: number, h: number}} size node size
 * @returns {{dx: number, dy: number}}
 */
export function pinDirection(p, size) {
    // A point has no side: its wires leave in any direction.
    if (!size.w && !size.h) {
        return {dx: 0, dy: 0};
    }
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
 * Penalty for a segment that lies on top of, or crosses, wires of other nets. A crossing counts at the end of a segment
 * too, but not at its start, so that a path split into pieces counts it once.
 *
 * @param {object} s segment of the new wire
 * @param {object[]} taken segments of wires already routed, each with a net
 * @param {string} net net of this wire
 * @returns {number}
 */
function wirePenalty(s, taken, net) {
    const horizontal = s.y1 === s.y2;
    const [from, to, at] = horizontal ? [s.x1, s.x2, s.y1] : [s.y1, s.y2, s.x1];
    const lo = Math.min(from, to);
    const hi = Math.max(from, to);
    let total = 0;
    for (const o of taken) {
        if (o.net === net) {
            continue;
        }
        const parallel = (o.y1 === o.y2) === horizontal;
        const [ofrom, oto, oat] = o.y1 === o.y2 ? [o.x1, o.x2, o.y1] : [o.y1, o.y2, o.x1];
        const olo = Math.min(ofrom, oto);
        const ohi = Math.max(ofrom, oto);
        if (parallel) {
            if (Math.abs(oat - at) < 4) {
                total += Math.max(0, Math.min(hi, ohi) - Math.max(lo, olo)) * OVERLAP_COST;
            }
        } else if (oat >= lo && oat <= hi && oat !== from && at > olo && at < ohi) {
            total += CROSS_COST;
        }
    }
    return total;
}

/**
 * Cost of one straight piece of a path.
 *
 * @param {object} s segment
 * @param {object[]} obstacles rectangles of the component bodies
 * @param {object[]} taken segments of wires already routed
 * @param {string} net net of this wire
 * @returns {number}
 */
function pieceCost(s, obstacles, taken, net) {
    let total = Math.abs(s.x2 - s.x1) + Math.abs(s.y2 - s.y1);
    for (const r of obstacles) {
        const len = insideLength(s, r);
        if (len > 0) {
            // The fixed part is paid once, by the piece that enters the body.
            const within = s.x1 > r.x1 && s.x1 < r.x2 && s.y1 > r.y1 && s.y1 < r.y2;
            total += (within ? 0 : BODY_COST) + len * BODY_LENGTH_COST;
        }
    }
    return total + wirePenalty(s, taken, net);
}

/**
 * A small binary heap of search states ordered by their estimated total cost.
 *
 * @returns {{push: Function, pop: Function}}
 */
function heap() {
    const items = [];
    const swap = (i, j) => {
        [items[i], items[j]] = [items[j], items[i]];
    };
    return {
        push(item) {
            items.push(item);
            for (let i = items.length - 1; i > 0;) {
                const up = Math.floor((i - 1) / 2);
                if (items[up].f <= items[i].f) {
                    break;
                }
                swap(i, up);
                i = up;
            }
        },
        pop() {
            if (!items.length) {
                return null;
            }
            swap(0, items.length - 1);
            const out = items.pop();
            for (let i = 0; ;) {
                let next = i;
                [2 * i + 1, 2 * i + 2].forEach((k) => {
                    if (k < items.length && items[k].f < items[next].f) {
                        next = k;
                    }
                });
                if (next === i) {
                    return out;
                }
                swap(i, next);
                i = next;
            }
        },
    };
}

// Directions of travel, in pairs of opposites.
const DIRS = [{dx: 1, dy: 0}, {dx: -1, dy: 0}, {dx: 0, dy: 1}, {dx: 0, dy: -1}];
const opposite = (d) => d + (d % 2 ? -1 : 1);
const dirIndex = (dx, dy) => DIRS.findIndex((d) => d.dx === dx && d.dy === dy);

/**
 * Cost of changing the direction of travel.
 *
 * @param {number} from previous direction, -1 for none
 * @param {number} to next direction, -1 for none
 * @returns {number}
 */
function turnCost(from, to) {
    if (from < 0 || to < 0 || from === to) {
        return 0;
    }
    return opposite(from) === to ? BACK_COST : BEND_COST;
}

/**
 * A* search over the crossings of the channel lines.
 *
 * @param {object} start point with the direction of travel `dir` (-1 for any)
 * @param {object} goal point with the direction `dir` in which the path continues after it (-1 for any)
 * @param {number[]} xs sorted vertical channels, containing both ends
 * @param {number[]} ys sorted horizontal channels, containing both ends
 * @param {Function} price cost of a segment
 * @returns {{x: number, y: number}[]} corner points from start to goal
 */
function search(start, goal, xs, ys, price) {
    const gx = xs.indexOf(goal.x);
    const gy = ys.indexOf(goal.y);
    const key = (i, j, d) => (j * xs.length + i) * 5 + d + 1;
    const estimate = (i, j) => Math.abs(xs[i] - goal.x) + Math.abs(ys[j] - goal.y);
    const open = heap();
    const best = new Map();
    const prices = new Map();
    const first = {i: xs.indexOf(start.x), j: ys.indexOf(start.y), d: start.dir, g: 0, prev: null};
    first.f = estimate(first.i, first.j);
    best.set(key(first.i, first.j, first.d), 0);
    open.push(first);
    for (let node = open.pop(); node; node = open.pop()) {
        if (node.done) {
            const path = [];
            for (let n = node.prev; n; n = n.prev) {
                path.push({x: xs[n.i], y: ys[n.j]});
            }
            return path.reverse();
        }
        if (node.g > best.get(key(node.i, node.j, node.d))) {
            continue;
        }
        if (node.i === gx && node.j === gy) {
            const g = node.g + turnCost(node.d, goal.dir);
            open.push({done: true, g, f: g, prev: node});
        }
        DIRS.forEach((dir, d) => {
            const i = node.i + dir.dx;
            const j = node.j + dir.dy;
            if (i < 0 || j < 0 || i >= xs.length || j >= ys.length) {
                return;
            }
            // The price of a piece does not depend on the direction of travel apart from a crossing at its far end.
            const edge = (j * xs.length + i) * 4 + d;
            let cost = prices.get(edge);
            if (cost === undefined) {
                cost = price({x1: xs[node.i], y1: ys[node.j], x2: xs[i], y2: ys[j]});
                prices.set(edge, cost);
            }
            const g = node.g + cost + turnCost(node.d, d);
            const k = key(i, j, d);
            if (!best.has(k) || g < best.get(k)) {
                best.set(k, g);
                open.push({i, j, d, g, f: g + estimate(i, j), prev: node});
            }
        });
    }
    return [start, goal];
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

const pathData = (points) => 'M' + points.map((p) => `${p.x},${p.y}`).join(' L');

/**
 * Route one wire. A pin with a direction of 0, 0 (a junction) can be left on any side.
 *
 * @param {{x: number, y: number, dx: number, dy: number}} a first pin, absolute, with its exit direction
 * @param {{x: number, y: number, dx: number, dy: number}} b second pin
 * @param {{x1: number, y1: number, x2: number, y2: number, id: string}[]} obstacles component bodies
 * @param {object[]} taken segments routed before, each with a net; this wire's segments are added to it
 * @param {string} net net of this wire
 * @returns {string} SVG path data
 */
export function routeDc(a, b, obstacles, taken, net) {
    const stub = (p) => ({x: p.x + p.dx * STUB, y: p.y + p.dy * STUB});
    const sa = stub(a);
    const sb = stub(b);
    const obs = obstacles.map((r) => ({x1: r.x1 - MARGIN, y1: r.y1 - MARGIN, x2: r.x2 + MARGIN, y2: r.y2 + MARGIN}));
    const xs = new Set([sa.x, sb.x, snap((sa.x + sb.x) / 2)]);
    const ys = new Set([sa.y, sb.y, snap((sa.y + sb.y) / 2)]);
    obstacles.forEach((r) => {
        xs.add(snap(r.x1 - STUB));
        xs.add(snap(r.x2 + STUB));
        ys.add(snap(r.y1 - STUB));
        ys.add(snap(r.y2 + STUB));
    });
    const sorted = (set) => [...set].sort((p, q) => p - q);
    // The path continues from the second stub against the exit direction of its pin.
    const middle = search(
        {...sa, dir: dirIndex(a.dx, a.dy)},
        {...sb, dir: dirIndex(0 - b.dx, 0 - b.dy)},
        sorted(xs), sorted(ys), (s) => pieceCost(s, obs, taken, net)
    );
    const best = simplify([a, ...middle, b]);
    segments(best).forEach((s) => taken.push({...s, net}));
    return pathData(best);
}

/**
 * Path data of one wire as it is drawn: where a horizontal piece crosses a wire of another net it hops over it with an
 * arc, so that a crossing cannot be read as a connection. Crossings close to each other share one arc; one too close to
 * a corner of this wire is drawn straight.
 *
 * @param {object[]} own segments of the wire in drawing order, each with a net
 * @param {object[]} all segments of all wires
 * @returns {string} SVG path data
 */
function hopData(own, all) {
    if (!own.length) {
        return '';
    }
    let d = `M${own[0].x1},${own[0].y1}`;
    own.forEach((s) => {
        const spans = [];
        if (s.y1 === s.y2) {
            const lo = Math.min(s.x1, s.x2);
            const hi = Math.max(s.x1, s.x2);
            all.filter((o) => o.net !== s.net && o.x1 === o.x2 && o.x1 - HOP > lo && o.x1 + HOP < hi &&
                Math.min(o.y1, o.y2) < s.y1 && s.y1 < Math.max(o.y1, o.y2))
                .map((o) => o.x1)
                .sort((p, q) => p - q)
                .forEach((x) => {
                    const last = spans[spans.length - 1];
                    if (last && x - HOP <= last[1]) {
                        last[1] = x + HOP;
                    } else {
                        spans.push([x - HOP, x + HOP]);
                    }
                });
        }
        const right = s.x2 > s.x1;
        (right ? spans : spans.reverse()).forEach(([from, to]) => {
            const [first, second] = right ? [from, to] : [to, from];
            d += ` L${first},${s.y1} A${(to - from) / 2},${HOP} 0 0 ${right ? 1 : 0} ${second},${s.y1}`;
        });
        d += ` L${s.x2},${s.y2}`;
    });
    return d;
}

/**
 * Route all wires of a drawing: one after another, then once more each with all the others in place, which removes most of
 * the crossings that come from the order of the wires. Hand-shaped wires keep their path; the others route around them.
 *
 * @param {{a: object, b: object, net: string, via: object[]}[]} wires pins, net and optional waypoints of every wire
 * @param {object[]} obstacles component bodies
 * @param {boolean} [refine] run the second pass
 * @returns {{paths: string[], drawn: string[], segments: object[]}} per wire the SVG path data of its corners and the path
 *     as drawn, with hops over other nets; the routed segments with their nets
 */
export function routeAll(wires, obstacles, refine = true) {
    const own = [];
    const paths = wires.map(() => '');
    const route = (i) => {
        const taken = [].concat(...own.filter((list, k) => list && k !== i));
        const before = taken.length;
        paths[i] = routeDc(wires[i].a, wires[i].b, obstacles, taken, wires[i].net);
        own[i] = taken.slice(before);
    };
    wires.forEach((w, i) => route(i));
    if (refine) {
        wires.forEach((w, i) => route(i));
    }
    const all = [].concat(...own);
    return {paths, drawn: wires.map((w, i) => hopData(own[i] || [], all)), segments: all};
}

/**
 * Points where wires of one net branch: three or more directions meet there.
 *
 * @param {{x1: number, y1: number, x2: number, y2: number, net: string}[]} taken routed segments
 * @returns {{x: number, y: number, net: string}[]}
 */
export function junctionDots(taken) {
    const dots = new Map();
    taken.forEach((s) => {
        [{x: s.x1, y: s.y1}, {x: s.x2, y: s.y2}].forEach((p) => {
            const key = `${s.net}|${p.x},${p.y}`;
            if (dots.has(key)) {
                return;
            }
            const arms = new Set();
            taken.filter((o) => o.net === s.net).forEach((o) => {
                if (o.y1 === o.y2 && o.y1 === p.y) {
                    if (Math.min(o.x1, o.x2) < p.x && p.x <= Math.max(o.x1, o.x2)) {
                        arms.add('left');
                    }
                    if (Math.min(o.x1, o.x2) <= p.x && p.x < Math.max(o.x1, o.x2)) {
                        arms.add('right');
                    }
                } else if (o.x1 === o.x2 && o.x1 === p.x) {
                    if (Math.min(o.y1, o.y2) < p.y && p.y <= Math.max(o.y1, o.y2)) {
                        arms.add('up');
                    }
                    if (Math.min(o.y1, o.y2) <= p.y && p.y < Math.max(o.y1, o.y2)) {
                        arms.add('down');
                    }
                }
            });
            dots.set(key, arms.size > 2 ? {x: p.x, y: p.y, net: s.net} : null);
        });
    });
    return [...dots.values()].filter(Boolean);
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
