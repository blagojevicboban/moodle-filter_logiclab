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

import {load} from './ui/langload';

/**
 * Circuit given in the data-circuit attribute, or null when missing or invalid.
 *
 * @param {Element} node container
 * @param {object} helpers validate, isDcCircuit, validateDc, autoLayout
 * @returns {object|null}
 */
function embeddedCircuit(node, helpers) {
    if (!node.dataset.circuit) {
        return null;
    }
    try {
        const circuit = JSON.parse(node.dataset.circuit);
        const error = helpers.isDcCircuit(circuit) ? helpers.validateDc(circuit) : helpers.validate(circuit);
        if (error !== null) {
            return null;
        }
        return circuit.nodes.every((n) => Number.isInteger(n.x) && Number.isInteger(n.y))
            ? circuit : helpers.autoLayout(circuit);
    } catch (e) {
        return null;
    }
}

/**
 * What the class view and follow the teacher need of one circuit (see classlive.js).
 *
 * @param {object} Workspace constructor
 * @param {object} workspace instance
 * @param {boolean} editable
 * @param {object} options the options the workspace was made with
 * @returns {object} the adapter
 */
function adapterFor(Workspace, workspace, editable, options) {
    const listeners = [];
    let last = JSON.stringify(workspace.getCircuit());
    const adapter = {
        root: workspace.root,
        editable,
        original: last,
        getState: () => JSON.stringify(workspace.getCircuit()),
        setState: (json) => {
            workspace.load(JSON.parse(json));
        },
        // The workspace calls back at every redraw: only a changed circuit counts as a change.
        onChange: (callback) => listeners.push(callback),
        mount: (element, json) => new Workspace(element, {...options, circuit: JSON.parse(json), editable: false,
            showPresets: false}),
    };
    workspace.changeCallback = () => {
        const now = adapter.getState();
        if (now !== last) {
            last = now;
            listeners.forEach((callback) => callback());
        }
    };
    return adapter;
}

/**
 * Plain-text statement before a LogicLab embed.
 *
 * @param {Element} node
 * @returns {string}
 */
function taskOf(node) {
    const before = node.previousElementSibling;
    return before && /^(P|H[1-6]|DIV)$/.test(before.tagName) && !before.querySelector('[data-logiclab]')
        ? before.textContent.trim().slice(0, 1500) : '';
}

/**
 * Mount the optional Lab Tutor character (local_labtutor) beside an editable LogicLab simulator.
 *
 * @param {Element} node
 * @param {object} workspace
 * @param {boolean} readonly
 * @param {?object} tutor
 */
async function addTutor(node, workspace, readonly, tutor) {
    if (!tutor || readonly || !workspace || !workspace.root) {
        return;
    }
    const task = taskOf(node);
    try {
        const {mount: mountTutor} = await import('local_labtutor/avatar');
        await mountTutor(workspace.root, {
            contextid: tutor.contextid,
            kind: 'logiclab',
            name: tutor.name,
            ai: tutor.ai,
            openquiz: tutor.openquiz || '',
            speech: Boolean(tutor.speech),
            speechlang: tutor.speechlang || '',
            lang: () => 'Digital Logic / DC',
            getTask: () => task,
            getWork: () => {
                try {
                    return JSON.stringify(workspace.getCircuit()).slice(0, 5000);
                } catch (e) {
                    return '';
                }
            },
            getProblem: () => {
                const el = workspace.root.querySelector('.alert-danger, .logiclab-error, .logiclab-status');
                return el ? el.textContent.trim().slice(0, 1000) : '';
            },
            getOutcome: () => (workspace.root.querySelector('.alert-danger, .logiclab-error') ? 'error' : ''),
        });
    } catch (e) {
        // Optional companion plugin: without local_labtutor the simulator works as before.
    }
}

/**
 * Mount all unmounted LogicLab widgets of the page.
 *
 * @param {object} [work] the class view and follow the teacher: {contextid, share, view, broadcast, follow}
 * @param {?object} [tutor] Lab Tutor config (local_labtutor), null when off
 */
export async function init(work = {}, tutor = null) {
    const nodes = Array.from(document.querySelectorAll('[data-logiclab]:not([data-logiclab-mounted])'));
    if (!nodes.length) {
        return;
    }
    const [, {Workspace}, {validate}, {isDcCircuit, validateDc}, {autoLayout}, {attach}] = await Promise.all([
        load(),
        import('filter_logiclab/ui/workspace-lazy'),
        import('filter_logiclab/engine/circuit-lazy'),
        import('filter_logiclab/engine/dc-lazy'),
        import('filter_logiclab/ui/layout-lazy'),
        import('filter_logiclab/classlive-lazy'),
    ]);
    const helpers = {validate, isDcCircuit, validateDc, autoLayout};
    nodes.forEach((node) => {
        node.setAttribute('data-logiclab-mounted', '1');
        const readonly = node.dataset.mode === 'readonly';
        const circuit = embeddedCircuit(node, helpers);
        const options = {
            circuit,
            preset: node.dataset.preset,
            editable: !readonly,
            analyzer: node.dataset.analyzer !== '0',
            showPresets: node.dataset.presets === '1' || (node.dataset.presets !== '0' && !node.dataset.circuit),
        };
        const workspace = new Workspace(node, options);
        workspace.ready.then(() => addTutor(node, workspace, readonly, tutor)).catch(() => null);
        // An exercise (a circuit or a fixed preset) gets the class view and follow the teacher.
        if (work && work.contextid && (circuit || node.dataset.preset)) {
            workspace.ready.then(() => attach({adapter: adapterFor(Workspace, workspace, !readonly, options), work}))
                .catch(() => null);
        }
    });
}
