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
 * Geometry of components: size, pin positions and the ANSI/IEEE gate outlines.
 *
 * @module     filter_logiclab/ui/geometry-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {pinsOf, GATES, UNARY, SEQUENTIAL} from '../engine/gates-lazy';
import {MACRO_TYPES} from '../engine/macros-lazy';
import {DC_TYPES, dcPinsOf} from '../engine/dc-lazy';

export const GRID = 20;
const INVERTING = ['NAND', 'NOR', 'XNOR', 'NOT'];
const BUBBLE = 10;

const DC_SIZES = {
    DC_RESISTOR: {w: 80, h: 40},
    DC_SWITCH: {w: 80, h: 40},
    DC_SOURCE: {w: 60, h: 40},
    DC_LED: {w: 60, h: 40},
    DC_VOLTMETER: {w: 60, h: 40},
    DC_AMMETER: {w: 60, h: 40},
    DC_GROUND: {w: 40, h: 40},
};

/**
 * Normalised rotation angle of a node in degrees: 0, 90, 180 or 270.
 *
 * @param {object} node circuit node
 * @returns {number}
 */
export function rotationOf(node) {
    const raw = Number(node && node.rot) || 0;
    const norm = ((Math.round(raw / 90) * 90) % 360 + 360) % 360;
    return norm;
}

/**
 * Rotate a point inside an unrotated (bw x bh) box by 0, 90, 180 or 270 degrees clockwise.
 *
 * @param {{x: number, y: number}} p point in unrotated local coordinates
 * @param {number} bw unrotated width
 * @param {number} bh unrotated height
 * @param {number} rot rotation in degrees (0, 90, 180, 270)
 * @returns {{x: number, y: number}}
 */
export function rotatePoint(p, bw, bh, rot) {
    if (rot === 90) {
        return {x: bh - p.y, y: p.x};
    }
    if (rot === 180) {
        return {x: bw - p.x, y: bh - p.y};
    }
    if (rot === 270) {
        return {x: p.y, y: bw - p.x};
    }
    return {x: p.x, y: p.y};
}

/**
 * Unrotated size of a node in pixels.
 *
 * @param {object} node circuit node
 * @returns {{w: number, h: number}}
 */
export function baseSizeOf(node) {
    const t = node.type;
    if (DC_SIZES[t]) {
        return DC_SIZES[t];
    }
    if (GATES.includes(t) || UNARY.includes(t) || t === 'TRISTATE') {
        const n = pinsOf(node).inputs.length;
        return {w: 60, h: Math.max(40, n * 20)};
    }
    if (t === 'JUNCTION') {
        return {w: 40, h: Math.max(40, pinsOf(node).inputs.length * 20)};
    }
    if (t === 'SUBCIRCUIT' || MACRO_TYPES.includes(t)) {
        const p = pinsOf(node);
        return {w: 100, h: Math.max(60, Math.max(p.inputs.length, p.outputs.length) * 20 + 20)};
    }
    if (t === 'SPLITTER' || t === 'MERGER') {
        const p = pinsOf(node);
        return {w: 40, h: Math.max(40, Math.max(p.inputs.length, p.outputs.length) * 20)};
    }
    if (t === 'BUS_INPUT' || t === 'BUS_OUTPUT') {
        return {w: 60, h: 40};
    }
    if (SEQUENTIAL.includes(t)) {
        const n = pinsOf(node).inputs.length;
        return {w: t === 'SR_LATCH' ? 60 : 80, h: Math.max(t === 'SR_LATCH' ? 60 : 80, n * 20)};
    }
    if (t === 'NOTE') {
        return {w: 120, h: 40};
    }
    if (t === 'SEVEN_SEG') {
        return {w: 80, h: 140};
    }
    return {w: 40, h: 40};
}

/**
 * Size of a node in grid units of pixels (swaps width and height for 90 and 270 degree rotations).
 *
 * @param {object} node circuit node
 * @returns {{w: number, h: number}}
 */
export function sizeOf(node) {
    const {w, h} = baseSizeOf(node);
    const rot = rotationOf(node);
    return (rot === 90 || rot === 270) ? {w: h, h: w} : {w, h};
}

/**
 * Pin positions relative to the node origin, accounting for node rotation.
 *
 * @param {object} node circuit node
 * @returns {{inputs: object, outputs: object, dc?: object}} maps from pin name to {x, y}
 */
export function pinPositions(node) {
    const {w, h} = baseSizeOf(node);
    const rot = rotationOf(node);
    const mapPins = (dict) => {
        if (!rot) {
            return dict;
        }
        const out = {};
        Object.keys(dict).forEach((k) => {
            out[k] = rotatePoint(dict[k], w, h, rot);
        });
        return out;
    };
    if (DC_TYPES.includes(node.type)) {
        const names = dcPinsOf(node) || [];
        const dc = {};
        if (node.type === 'DC_GROUND') {
            dc.gnd = {x: w / 2, y: 0};
        } else if (names.length === 2) {
            dc[names[0]] = {x: 0, y: h / 2};
            dc[names[1]] = {x: w, y: h / 2};
        }
        return {inputs: {}, outputs: {}, dc: mapPins(dc)};
    }
    const pins = pinsOf(node);
    const result = {inputs: {}, outputs: {}};
    if (!pins) {
        return result;
    }
    const spread = (names, x, step) => {
        const out = {};
        names.forEach((name, i) => {
            out[name] = {x, y: h / 2 + (i - (names.length - 1) / 2) * step};
        });
        return out;
    };
    result.inputs = spread(pins.inputs, 0, 20);
    result.outputs = spread(pins.outputs, w, 20);
    if (result.outputs.Q && result.outputs.QN) {
        result.outputs.Q.y = h / 2 - 10;
        result.outputs.QN.y = h / 2 + 10;
    }
    result.inputs = mapPins(result.inputs);
    result.outputs = mapPins(result.outputs);
    return result;
}

/**
 * SVG outline of a gate symbol (ANSI/IEEE), or null for components drawn as boxes.
 *
 * @param {object} node circuit node
 * @returns {{paths: string[], bubble: ({cx: number, cy: number, r: number}|null)}|null}
 */
export function outline(node) {
    const t = node.type;
    if (!GATES.includes(t) && !UNARY.includes(t) && t !== 'TRISTATE') {
        return null;
    }
    const {w, h} = baseSizeOf(node);
    const inverting = INVERTING.includes(t);
    const bw = inverting ? w - BUBBLE : w;
    const bubble = inverting ? {cx: bw + BUBBLE / 2, cy: h / 2, r: BUBBLE / 2} : null;
    const half = h / 2;
    const base = t.replace(/^N/, '').replace('XNOR', 'XOR');
    let paths;
    if (t === 'NOT' || t === 'BUFFER' || t === 'TRISTATE') {
        paths = [`M0,0 L${bw},${half} L0,${h} Z`];
    } else if (base === 'AND') {
        paths = [`M0,0 H${bw / 2} A${bw / 2},${half} 0 0 1 ${bw / 2},${h} H0 Z`];
    } else {
        paths = [`M0,0 Q${bw * 0.6},0 ${bw},${half} Q${bw * 0.6},${h} 0,${h} Q${bw * 0.25},${half} 0,0 Z`];
        if (base === 'XOR') {
            paths.push(`M-6,0 Q${bw * 0.25 - 6},${half} -6,${h}`);
        }
    }
    return {paths, bubble};
}

/** Text inside an IEC 60617 rectangle. */
const IEC_LABEL = {
    AND: '&', NAND: '&', OR: '≥1', NOR: '≥1', XOR: '=1', XNOR: '=1', NOT: '1', BUFFER: '1', TRISTATE: '1▽',
};

/**
 * IEC 60617 rectangular symbol of a gate, or null for components drawn as boxes.
 *
 * @param {object} node circuit node
 * @returns {{paths: string[], bubble: ({cx: number, cy: number, r: number}|null), label: string}|null}
 */
export function iecOutline(node) {
    const t = node.type;
    if (!IEC_LABEL[t]) {
        return null;
    }
    const {w, h} = baseSizeOf(node);
    const inverting = INVERTING.includes(t);
    const bw = inverting ? w - BUBBLE : w;
    return {
        paths: [`M0,0 H${bw} V${h} H0 Z`],
        bubble: inverting ? {cx: bw + BUBBLE / 2, cy: h / 2, r: BUBBLE / 2} : null,
        label: IEC_LABEL[t],
    };
}

/**
 * Number 0 to 4 that spreads the vertical segments of wires from different sources, so that they do not lie on one another.
 *
 * @param {string} key source pin key "node:pin"
 * @returns {number}
 */
export function lane(key) {
    let h = 0;
    for (let i = 0; i < key.length; i++) {
        h = (h * 31 + key.charCodeAt(i)) % 997;
    }
    return h % 5;
}

/**
 * Path of a wire made of horizontal and vertical segments only. A forward wire has its vertical segment between the
 * pins, shifted by its lane; a wire that runs back (feedback) leaves the pin, goes round below both components and enters
 * the target from the left, so it never crosses the bodies.
 *
 * @param {{x: number, y: number}} a output pin position
 * @param {{x: number, y: number}} b input pin position
 * @param {number} laneNo spread number from lane()
 * @param {number} bottom lowest y of the source and target components
 * @returns {string} SVG path data
 */
export function routeWire(a, b, laneNo, bottom) {
    if (b.x > a.x + 24) {
        const mid = Math.min(b.x - 8, Math.max(a.x + 8, (a.x + b.x) / 2 + (laneNo - 2) * 4));
        return `M${a.x},${a.y} H${mid} V${b.y} H${b.x}`;
    }
    const channel = bottom + 16 + laneNo * 4;
    return `M${a.x},${a.y} H${a.x + 12 + laneNo * 2} V${channel} H${b.x - 12 - laneNo * 2} V${b.y} H${b.x}`;
}

/**
 * Build an orthogonal SVG path from pin a through manual waypoints to pin b.
 *
 * @param {{x: number, y: number}} a start pin
 * @param {{x: number, y: number}[]} waypoints intermediate bends
 * @param {{x: number, y: number}} b end pin
 * @returns {{d: string, points: {x: number, y: number}[]}}
 */
export function waypointPath(a, waypoints, b) {
    const raw = [a, ...waypoints, b];
    const points = [raw[0]];
    for (let i = 1; i < raw.length; i++) {
        const prev = points[points.length - 1];
        const next = raw[i];
        if (prev.x !== next.x && prev.y !== next.y) {
            points.push({x: next.x, y: prev.y});
        }
        if (prev.x !== next.x || prev.y !== next.y) {
            points.push(next);
        }
    }
    const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
    return {d, points};
}
