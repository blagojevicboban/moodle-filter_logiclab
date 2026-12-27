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
 * Automatic layered layout used by the presets (sources left, outputs right).
 *
 * @module     filter_logiclab/ui/layout-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {sizeOf, GRID} from './geometry-lazy';

const SOURCES = ['INPUT', 'CLOCK', 'CONST_0', 'CONST_1'];
const COLUMN = 160;
const MARGIN = 40;
const GAP = 40;

/**
 * Layer of every node: sources 0, others one more than their deepest driver; feedback edges are ignored, outputs
 * are moved to the last layer.
 *
 * @param {object} circuit circuit without positions
 * @returns {Map<string, number>} layer by node id
 */
function layers(circuit) {
    const drivers = new Map();
    circuit.wires.forEach((w) => {
        const to = w.to.split(':')[0];
        drivers.set(to, (drivers.get(to) || []).concat(w.from.split(':')[0]));
    });
    const layer = new Map();
    const visiting = new Set();
    const depth = (id) => {
        if (layer.has(id)) {
            return layer.get(id);
        }
        const node = circuit.nodes.find((n) => n.id === id);
        if (!node || SOURCES.includes(node.type) || visiting.has(id)) {
            return 0;
        }
        visiting.add(id);
        const d = 1 + Math.max(-1, ...(drivers.get(id) || []).map((p) => depth(p)));
        visiting.delete(id);
        layer.set(id, d);
        return d;
    };
    circuit.nodes.forEach((n) => depth(n.id));
    const last = Math.max(0, ...circuit.nodes.filter((n) => n.type !== 'OUTPUT').map((n) => layer.get(n.id) || 0)) + 1;
    circuit.nodes.filter((n) => n.type === 'OUTPUT').forEach((n) => layer.set(n.id, last));
    return layer;
}

/**
 * Give every node of the circuit an x and y position.
 *
 * @param {object} circuit circuit without positions
 * @returns {object} the same circuit with positions
 */
export function autoLayout(circuit) {
    const layer = layers(circuit);
    const next = new Map();
    circuit.nodes.forEach((node) => {
        const l = layer.get(node.id) || 0;
        const y = next.get(l) || MARGIN;
        node.x = MARGIN + l * COLUMN;
        node.y = Math.round(y / GRID) * GRID;
        next.set(l, node.y + sizeOf(node).h + GAP);
    });
    return circuit;
}
