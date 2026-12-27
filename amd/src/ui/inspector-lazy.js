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
 * Inspector panel template context builder for filter_logiclab (extracted from workspace-lazy).
 *
 * @module     filter_logiclab/ui/inspector-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {t} from './strings-lazy';
import {GATES, SEQUENTIAL, pinsOf, pinWidth, busWidth} from '../engine/gates-lazy';
import {isDcCircuit, DC_TYPES, dcPinsOf, dcProps} from '../engine/dc-lazy';

/**
 * Inspector fields of buses, ALUs, RAMs and ROMs.
 *
 * @param {object} node node
 * @returns {object} template context
 */
function blockContext(node) {
    const props = node.props || {};
    const options = (values, current) => values.map((v) => ({value: v, label: String(v), selected: v === current}));
    const busTypes = ['BUS_INPUT', 'BUS_OUTPUT', 'SPLITTER', 'MERGER', 'ALU'];
    return {
        hasWidth: busTypes.includes(node.type),
        widthOptions: options(node.type === 'ALU' ? [2, 3, 4, 5, 6, 7, 8] : [2, 3, 4, 5, 6, 7, 8, 12, 16], busWidth(node)),
        hasMemory: node.type === 'RAM' || node.type === 'ROM',
        addrOptions: options([1, 2, 3, 4], props.addrWidth || 3),
        dataOptions: options([1, 2, 3, 4, 5, 6, 7, 8], props.dataWidth || 4),
        hasContents: node.type === 'ROM',
        contents: (props.contents || []).join(', '),
    };
}

/**
 * Inspector fields specific to LogicLab DC components.
 *
 * @param {object} node circuit node
 * @returns {object}
 */
function dcNodeContext(node) {
    const dcp = DC_TYPES.includes(node.type) ? dcProps(node) : {};
    return {
        hasVoltage: node.type === 'DC_SOURCE',
        voltage: dcp.voltage || 5,
        hasResistance: node.type === 'DC_RESISTOR',
        resistance: dcp.resistance || 1000,
        hasClosed: node.type === 'DC_SWITCH',
        closedOptions: [
            {value: 1, label: t('switch_closed'), selected: dcp.closed === 1},
            {value: 0, label: t('switch_open'), selected: dcp.closed === 0},
        ],
        hasVf: node.type === 'DC_LED',
        vf: dcp.vf || 2,
    };
}

/**
 * Pin connection dropdowns for the selected node (digital or DC).
 *
 * @param {object} circuit current circuit
 * @param {object} node circuit node
 * @param {boolean} dcMode true in LogicLab DC mode
 * @param {boolean} editable workspace editable flag
 * @param {boolean} lockable question author lockable flag
 * @returns {object[]}
 */
function pinSelectsContext(circuit, node, dcMode, editable, lockable) {
    if (!editable) {
        return [];
    }
    const sources = [];
    circuit.nodes.forEach((n) => {
        let list = [];
        if (dcMode) {
            list = dcPinsOf(n) || [];
        } else if (pinsOf(n)) {
            list = pinsOf(n).outputs;
        }
        list.forEach((pin) => {
            const width = dcMode ? 1 : pinWidth(n, pin);
            sources.push({value: n.id + ':' + pin, label: (n.label || n.id) + ' (' + pin + ')', width});
        });
    });
    if (dcMode) {
        return (dcPinsOf(node) || []).map((name) => {
            const key = node.id + ':' + name;
            const wire = circuit.wires.find((w) => w.from === key || w.to === key);
            let peer = '';
            if (wire) {
                peer = wire.from === key ? wire.to : wire.from;
            }
            return {
                name,
                fixed: false,
                text: t('connect_pin', name),
                options: [{value: '', label: t('unconnected'), selected: !peer}].concat(
                    sources.filter((s) => s.value !== key)
                        .map((s) => ({value: s.value, label: s.label, selected: s.value === peer}))),
            };
        });
    }
    const pins = pinsOf(node);
    const wired = new Map(circuit.wires.map((w) => [w.to, w.from]));
    return pins ? pins.inputs.map((name) => ({
        name,
        fixed: circuit.wires.some((w) => w.to === node.id + ':' + name && w.locked) && !lockable,
        text: t('connect_pin', name),
        options: [{value: '', label: t('unconnected'), selected: !wired.has(node.id + ':' + name)}].concat(
            sources.filter((s) => s.width === pinWidth(node, name))
                .map((s) => ({value: s.value, label: s.label, selected: wired.get(node.id + ':' + name) === s.value}))),
    })) : [];
}

/**
 * Properties of one node for the inspector template.
 *
 * @param {object} circuit current circuit
 * @param {object} node circuit node
 * @param {boolean} editable workspace editable flag
 * @param {boolean} lockable question author lockable flag
 * @returns {object}
 */
function nodeContext(circuit, node, editable, lockable) {
    const dcMode = isDcCircuit(circuit);
    const init = node.props && node.props.init !== undefined ? String(node.props.init) : '';
    const count = (node.props && node.props.inputs) || 2;
    const value = node.props && node.props.value ? 1 : 0;
    const canEdit = editable && (!node.locked || lockable);
    return {
        id: node.id,
        typeLabel: t('type_' + node.type),
        label: node.label || '',
        locked: !!node.locked,
        canEdit,
        canRotate: canEdit && node.type !== 'NOTE',
        lockable,
        hasLabel: !['CONST_0', 'CONST_1', 'DC_GROUND'].includes(node.type),
        hasValue: node.type === 'INPUT' || node.type === 'CLOCK',
        valueOptions: [0, 1].map((v) => ({value: v, label: String(v), selected: v === value})),
        hasCount: GATES.includes(node.type) || node.type === 'JUNCTION',
        countOptions: (node.type === 'JUNCTION' ? [2, 3, 4, 5, 6, 8] : [2, 3, 4]).map(
            (v) => ({value: v, label: String(v), selected: v === count})),
        ...blockContext(node),
        hasBusValue: node.type === 'BUS_INPUT',
        busValue: (node.props && node.props.value) || 0,
        busMax: Math.pow(2, busWidth(node)) - 1,
        hasInit: SEQUENTIAL.includes(node.type),
        initOptions: [{value: '', label: t('init_unknown'), selected: init === ''}].concat(
            ['0', '1'].map((v) => ({value: v, label: v, selected: v === init}))),
        ...dcNodeContext(node),
        pins: pinSelectsContext(circuit, node, dcMode, editable, lockable),
    };
}

/**
 * Build the complete Mustache template context for filter_logiclab/inspector.
 *
 * @param {object} state workspace state {circuit, selection, editable, lockable}
 * @returns {object}
 */
export function buildInspectorContext(state) {
    const {circuit, selection: sel, editable, lockable} = state;
    const findNode = (id) => circuit.nodes.find((n) => n.id === id);
    const label = (n) => t('type_' + n.type) + ' ' + (n.label || n.id);
    const context = {
        editable,
        nodes: circuit.nodes.map((n) => ({
            id: n.id, label: label(n), selected: !!sel && sel.type === 'node' && sel.id === n.id,
        })),
        hasNode: false,
        hasWire: false,
    };
    if (sel && sel.type === 'wire') {
        const wire = circuit.wires.find((w) => w.id === sel.id);
        if (wire) {
            const name = (key) => {
                const n = findNode(key.split(':')[0]);
                return (n.label || n.id) + ' (' + key.split(':')[1] + ')';
            };
            const canEditWire = editable && (!wire.locked || lockable);
            context.hasWire = true;
            context.wireText = t('wire_selected', {from: name(wire.from), to: name(wire.to)});
            context.wireLocked = !!wire.locked;
            context.wireLockable = lockable;
            context.wireHasWaypoints = canEditWire && Array.isArray(wire.waypoints) && wire.waypoints.length > 0;
            context.wireCanDelete = canEditWire;
        }
    } else if (sel) {
        const node = findNode(sel.id);
        if (node) {
            context.hasNode = true;
            context.node = nodeContext(circuit, node, editable, lockable);
        }
    }
    return context;
}
