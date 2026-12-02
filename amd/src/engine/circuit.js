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
 * Circuit model: validation and structural measures (docs/SEMANTICS.md sections 7 and 8).
 *
 * @module     filter_logiclab/engine/circuit
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {GATES, UNARY, NON_GATES, OPTIONAL_PINS, pinsOf} from './gates';

export const SCHEMA = 'logiclab-v1';
export const LIMITS = {nodes: 500, wires: 1000, vectors: 256, steps: 10000, bytes: 65536};

/**
 * Structural validation; returns the first error found.
 *
 * @param {object} circuit parsed circuit
 * @returns {string|null} error code (schema, unknown_type, duplicate_id, bad_pin, multi_driver, limit) or null
 */
export function validate(circuit) {
    if (!circuit || circuit.schema !== SCHEMA || !Array.isArray(circuit.nodes) || !Array.isArray(circuit.wires)) {
        return 'schema';
    }
    if (circuit.nodes.length > LIMITS.nodes || circuit.wires.length > LIMITS.wires) {
        return 'limit';
    }
    const byId = new Map();
    for (const node of circuit.nodes) {
        if (!pinsOf(node) && !NON_GATES.includes(node.type)) {
            return 'unknown_type';
        }
        if (byId.has(node.id)) {
            return 'duplicate_id';
        }
        byId.set(node.id, node);
    }
    const driven = new Set();
    const wireIds = new Set();
    for (const wire of circuit.wires) {
        if (wireIds.has(wire.id)) {
            return 'duplicate_id';
        }
        wireIds.add(wire.id);
        const [fromId, fromPin] = String(wire.from).split(':');
        const [toId, toPin] = String(wire.to).split(':');
        const from = byId.get(fromId);
        const to = byId.get(toId);
        const fromPins = from && pinsOf(from);
        const toPins = to && pinsOf(to);
        if (!fromPins || !toPins || !fromPins.outputs.includes(fromPin) || !toPins.inputs.includes(toPin)) {
            return 'bad_pin';
        }
        if (driven.has(wire.to)) {
            return 'multi_driver';
        }
        driven.add(wire.to);
    }
    return null;
}

/**
 * Gate count, depth and floating pins of a valid circuit.
 *
 * @param {object} circuit validated circuit
 * @returns {{valid: boolean, gates: number, depth: (number|null), floating: string[]}}
 */
export function analyse(circuit) {
    const gates = circuit.nodes.filter((n) => !NON_GATES.includes(n.type)).length;
    const wired = new Set(circuit.wires.map((w) => w.to));
    const floating = [];
    for (const node of circuit.nodes) {
        const pins = pinsOf(node);
        for (const pin of pins ? pins.inputs : []) {
            if (!OPTIONAL_PINS.includes(pin) && !wired.has(node.id + ':' + pin)) {
                floating.push(node.id + ':' + pin);
            }
        }
    }
    floating.sort();
    const combTypes = [...GATES, ...UNARY, 'TRISTATE', 'JUNCTION'];
    const comb = new Set(circuit.nodes.filter((n) => combTypes.includes(n.type)).map((n) => n.id));
    const preds = new Map();
    for (const w of circuit.wires) {
        const from = w.from.split(':')[0];
        const to = w.to.split(':')[0];
        if (comb.has(to) && comb.has(from)) {
            preds.set(to, (preds.get(to) || []).concat(from));
        }
    }
    const byType = new Map(circuit.nodes.map((n) => [n.id, n.type]));
    const memo = new Map();
    let cyclic = false;
    const longest = (id, stack) => {
        if (memo.has(id)) {
            return memo.get(id);
        }
        if (stack.has(id)) {
            cyclic = true;
            return 0;
        }
        stack.add(id);
        const d = (byType.get(id) === 'JUNCTION' ? 0 : 1) + Math.max(0, ...(preds.get(id) || []).map((p) => longest(p, stack)));
        stack.delete(id);
        memo.set(id, d);
        return d;
    };
    let depth = 0;
    for (const id of comb) {
        depth = Math.max(depth, longest(id, new Set()));
    }
    return {valid: true, gates, depth: cyclic ? null : depth, floating};
}
