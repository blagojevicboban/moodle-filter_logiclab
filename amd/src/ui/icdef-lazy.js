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
 * IC definitions made from circuits.
 *
 * @module     filter_logiclab/ui/icdef-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {flatten, isHierarchical} from '../engine/flatten-lazy';

/**
 * A circuit prepared as an IC definition: flat, without positions, locks and limits.
 *
 * @param {object} circuit circuit with buses or ICs allowed
 * @returns {object} definition
 */
export function toDefinition(circuit) {
    const flat = isHierarchical(circuit) ? flatten(circuit).circuit : circuit;
    return {
        schema: flat.schema,
        meta: {title: (circuit.meta && circuit.meta.title) || ''},
        nodes: flat.nodes.map((n) => {
            const copy = {id: n.id, type: n.type};
            ['label', 'props'].forEach((k) => {
                if (n[k] !== undefined) {
                    copy[k] = JSON.parse(JSON.stringify(n[k]));
                }
            });
            return copy;
        }),
        wires: flat.wires.map((w) => ({id: w.id, from: w.from, to: w.to})),
    };
}
