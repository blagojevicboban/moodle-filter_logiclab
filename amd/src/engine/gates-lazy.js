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
 * Component catalogue: types, pins and the three-valued gate functions (docs/SEMANTICS.md sections 1 to 3).
 *
 * @module     filter_logiclab/engine/gates-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {MACRO_TYPES, macroPins} from './macros-lazy';

/** Internal value of the unknown state; 0 and 1 are themselves. */
export const X = 2;
/** Internal value of high impedance (nothing drives the net); only OUTPUT, TRISTATE and JUNCTION see it, others read X. */
export const Z = 3;

export const GATES = ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
export const UNARY = ['NOT', 'BUFFER'];
export const SEQUENTIAL = ['D_FF', 'T_FF', 'JK_FF', 'SR_LATCH'];
/** Node types that are not counted as gates. */
export const NON_GATES = ['INPUT', 'CLOCK', 'OUTPUT', 'SEVEN_SEG', 'CONST_0', 'CONST_1', 'PROBE', 'TUNNEL', 'NOTE', 'JUNCTION',
    'BUS_INPUT', 'BUS_OUTPUT', 'SPLITTER', 'MERGER', 'SUBCIRCUIT', ...MACRO_TYPES];
/** Optional input pins read 0 when unconnected. */
export const OPTIONAL_PINS = ['SET', 'RESET'];

const SEQ_PINS = {
    D_FF: ['D', 'CLK', 'SET', 'RESET'],
    T_FF: ['T', 'CLK', 'SET', 'RESET'],
    JK_FF: ['J', 'K', 'CLK', 'SET', 'RESET'],
    SR_LATCH: ['S', 'R'],
};

/**
 * Number of bits of a bus node (BUS_INPUT, BUS_OUTPUT, SPLITTER, MERGER), 4 when not set.
 *
 * @param {object} node circuit node
 * @returns {number}
 */
export function busWidth(node) {
    const w = node.props && node.props.width;
    return w === undefined ? 4 : w;
}

/**
 * Number of bits carried by a pin: 1 except on the bus side of bus nodes and on integrated circuit pins.
 *
 * @param {object} node circuit node
 * @param {string} pin pin name
 * @returns {number}
 */
export function pinWidth(node, pin) {
    const t = node.type;
    if (t === 'BUS_INPUT' || t === 'BUS_OUTPUT' || (t === 'SPLITTER' && pin === 'in') || (t === 'MERGER' && pin === 'out')) {
        return busWidth(node);
    }
    if (MACRO_TYPES.includes(t)) {
        return macroPins(node).widths[pin] || 1;
    }
    if (t === 'SUBCIRCUIT') {
        const widths = (node.props && node.props.pins && node.props.pins.widths) || {};
        return widths[pin] || 1;
    }
    return 1;
}

const HIERARCHY = ['BUS_INPUT', 'BUS_OUTPUT', 'SPLITTER', 'MERGER', 'SUBCIRCUIT', ...MACRO_TYPES];

/**
 * Pins of buses, splitters, mergers and integrated circuits.
 *
 * @param {object} node circuit node
 * @returns {{inputs: string[], outputs: string[]}}
 */
function hierarchyPins(node) {
    const t = node.type;
    if (MACRO_TYPES.includes(t)) {
        const pins = macroPins(node);
        return {inputs: pins.inputs, outputs: pins.outputs};
    }
    if (t === 'BUS_INPUT') {
        return {inputs: [], outputs: ['out']};
    }
    if (t === 'BUS_OUTPUT') {
        return {inputs: ['in'], outputs: []};
    }
    if (t === 'SUBCIRCUIT') {
        const pins = (node.props && node.props.pins) || {};
        return {inputs: pins.inputs || [], outputs: pins.outputs || []};
    }
    const bits = Array.from({length: busWidth(node)}, (_, i) => 'b' + i);
    return t === 'SPLITTER' ? {inputs: ['in'], outputs: bits} : {inputs: bits, outputs: ['out']};
}

/**
 * Pins of a node.
 *
 * @param {object} node circuit node
 * @returns {{inputs: string[], outputs: string[]}|null} null when the type is not simulated
 */
export function pinsOf(node) {
    const t = node.type;
    if (t === 'INPUT' || t === 'CLOCK' || t === 'CONST_0' || t === 'CONST_1') {
        return {inputs: [], outputs: ['out']};
    }
    if (t === 'OUTPUT') {
        return {inputs: ['in'], outputs: []};
    }
    if (t === 'SEVEN_SEG') {
        return {inputs: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], outputs: []};
    }
    if (GATES.includes(t)) {
        const n = (node.props && node.props.inputs) || 2;
        return {inputs: Array.from({length: n}, (_, i) => 'in' + i), outputs: ['out']};
    }
    if (UNARY.includes(t)) {
        return {inputs: ['in0'], outputs: ['out']};
    }
    if (t === 'TRISTATE') {
        return {inputs: ['in', 'en'], outputs: ['out']};
    }
    if (HIERARCHY.includes(t)) {
        return hierarchyPins(node);
    }
    if (t === 'JUNCTION') {
        const n = (node.props && node.props.inputs) || 2;
        return {inputs: Array.from({length: n}, (_, i) => 'in' + i), outputs: ['out']};
    }
    if (SEQ_PINS[t]) {
        return {inputs: SEQ_PINS[t], outputs: ['Q', 'QN']};
    }
    return null;
}

/**
 * Logical NOT of an internal value.
 *
 * @param {number} v 0, 1 or X
 * @returns {number}
 */
export function not(v) {
    return v === X ? X : 1 - v;
}

/**
 * What a gate, flip-flop or display sees: high impedance reads as unknown.
 *
 * @param {number} v 0, 1, X or Z
 * @returns {number} 0, 1 or X
 */
export function seen(v) {
    return v === Z ? X : v;
}

/**
 * Tri-state buffer: drives in when en is 1, releases the net (Z) when en is 0.
 *
 * @param {number} din data value
 * @param {number} en enable value
 * @returns {number} 0, 1, X or Z
 */
export function tristate(din, en) {
    if (en === 0) {
        return Z;
    }
    return en === 1 ? seen(din) : X;
}

/**
 * Wired junction: the values that drive one net. Z drivers are ignored; no driver gives Z; unknown or
 * disagreeing drivers give X.
 *
 * @param {number[]} ins driver values
 * @returns {number} 0, 1, X or Z
 */
export function resolve(ins) {
    let out = Z;
    for (const v of ins) {
        if (v === Z) {
            continue;
        }
        if (v === X || (out !== Z && out !== v)) {
            return X;
        }
        out = v;
    }
    return out;
}

/**
 * Three-valued gate function.
 *
 * @param {string} type AND, OR, NAND, NOR, XOR or XNOR
 * @param {number[]} ins input values
 * @returns {number} 0, 1 or X
 */
export function gate(type, ins) {
    let out;
    if (type === 'AND' || type === 'NAND') {
        out = dominated(ins, 0, 1);
    } else if (type === 'OR' || type === 'NOR') {
        out = dominated(ins, 1, 0);
    } else {
        out = ins.includes(X) ? X : ins.reduce((a, b) => a + b, 0) % 2;
    }
    return type === 'NAND' || type === 'NOR' || type === 'XNOR' ? not(out) : out;
}

/**
 * AND/OR core: the dominating value wins, else X if any input is X, else the neutral value.
 *
 * @param {number[]} ins input values
 * @param {number} dominating value that decides alone (0 for AND, 1 for OR)
 * @param {number} neutral result when nothing dominates and nothing is unknown
 * @returns {number}
 */
function dominated(ins, dominating, neutral) {
    if (ins.includes(dominating)) {
        return dominating;
    }
    return ins.includes(X) ? X : neutral;
}

/**
 * Asynchronous SET and RESET of a flip-flop.
 *
 * @param {number} set SET value
 * @param {number} reset RESET value
 * @returns {number|null} forced Q, or null when neither is active
 */
function asyncQ(set, reset) {
    if (set === X || reset === X || (set === 1 && reset === 1)) {
        return X;
    }
    if (set === 1) {
        return 1;
    }
    return reset === 1 ? 0 : null;
}

/**
 * Q after a clock edge.
 *
 * @param {string} type D_FF, T_FF or JK_FF
 * @param {object} pins pin values
 * @param {number} qPrev previous Q
 * @returns {number}
 */
function edgeQ(type, pins, qPrev) {
    if (type === 'D_FF') {
        return pins.D;
    }
    if (type === 'T_FF') {
        if (pins.T === X) {
            return X;
        }
        return pins.T === 1 ? not(qPrev) : qPrev;
    }
    const {J: j, K: k} = pins;
    if (j === X || k === X) {
        return X;
    }
    if (j === 1 && k === 1) {
        return not(qPrev);
    }
    if (j === 1) {
        return 1;
    }
    return k === 1 ? 0 : qPrev;
}

/**
 * Next Q of a flip-flop or latch (section 4 of the semantics document).
 *
 * @param {string} type D_FF, T_FF, JK_FF or SR_LATCH
 * @param {object} pins values by pin name (missing optional pins already 0, missing required pins X)
 * @param {number} qPrev previous Q
 * @param {boolean} edge true on a rising clock edge
 * @returns {number} new Q
 */
export function nextQ(type, pins, qPrev, edge) {
    if (type === 'SR_LATCH') {
        const {S: s, R: r} = pins;
        if (s === X || r === X || (s === 1 && r === 1)) {
            return X;
        }
        if (s === 1) {
            return 1;
        }
        return r === 1 ? 0 : qPrev;
    }
    const forced = asyncQ(pins.SET, pins.RESET);
    if (forced !== null) {
        return forced;
    }
    return edge ? edgeQ(type, pins, qPrev) : qPrev;
}
