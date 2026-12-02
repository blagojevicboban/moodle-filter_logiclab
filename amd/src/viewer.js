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
 * Entry point of filter_logiclab: mounts a workspace in every [data-logiclab] container of the page.
 *
 * Attributes: data-preset (preset id), data-circuit (logiclab-v1 JSON), data-mode ("sandbox" or "readonly"),
 * data-analyzer ("0" hides the analysis), data-presets ("0" hides the exercise menu).
 *
 * @module     filter_logiclab/viewer
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {Workspace} from './ui/workspace';
import {load} from './ui/langload';
import {validate} from './engine/circuit';
import {autoLayout} from './ui/layout';

/**
 * Circuit given in the data-circuit attribute, or null when missing or invalid.
 *
 * @param {Element} node container
 * @returns {object|null}
 */
function embeddedCircuit(node) {
    if (!node.dataset.circuit) {
        return null;
    }
    try {
        const circuit = JSON.parse(node.dataset.circuit);
        if (validate(circuit) !== null) {
            return null;
        }
        return circuit.nodes.every((n) => Number.isInteger(n.x) && Number.isInteger(n.y)) ? circuit : autoLayout(circuit);
    } catch (e) {
        return null;
    }
}

/**
 * Mount all unmounted LogicLab widgets of the page.
 */
export async function init() {
    await load();
    document.querySelectorAll('[data-logiclab]:not([data-logiclab-mounted])').forEach((node) => {
        node.setAttribute('data-logiclab-mounted', '1');
        const readonly = node.dataset.mode === 'readonly';
        new Workspace(node, {
            circuit: embeddedCircuit(node),
            preset: node.dataset.preset,
            editable: !readonly,
            analyzer: node.dataset.analyzer !== '0',
            showPresets: node.dataset.presets !== '0' && !node.dataset.circuit,
        });
    });
}
