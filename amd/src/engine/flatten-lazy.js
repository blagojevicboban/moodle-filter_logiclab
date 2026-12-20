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
 * Flattening of buses and integrated circuits into a plain gate-level circuit (docs/SEMANTICS.md section 9).
 *
 * A bus wire is a bundle of single-bit wires, SPLITTER and MERGER only regroup bits, and a SUBCIRCUIT is replaced by
 * the nodes of its definition. Nothing is added: the flat circuit is exactly the circuit the picture describes, with no
 * extra delay at the borders of an integrated circuit.
 *
 * @module     filter_logiclab/engine/flatten-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {pinsOf, pinWidth, busWidth} from './gates-lazy';
import {MACRO_TYPES, macroDef} from './macros-lazy';

export const HIERARCHY_TYPES = ['BUS_INPUT', 'BUS_OUTPUT', 'SPLITTER', 'MERGER', 'SUBCIRCUIT', ...MACRO_TYPES];
const INSTANCES = ['SUBCIRCUIT', ...MACRO_TYPES];
export const MAX_FLAT_NODES = 2000;
export const MAX_DEPTH = 8;
const PORTS = ['INPUT', 'CLOCK', 'OUTPUT', 'BUS_INPUT', 'BUS_OUTPUT'];

/**
 * True when the circuit uses buses or integrated circuits.
 *
 * @param {object} circuit circuit
 * @returns {boolean}
 */
export function isHierarchical(circuit) {
    return circuit.nodes.some((n) => HIERARCHY_TYPES.includes(n.type));
}

/**
 * Pins that an integrated circuit made from a definition has.
 *
 * @param {object} def circuit used as a definition
 * @returns {{inputs: string[], outputs: string[], widths: object}}
 */
export function icPins(def) {
    const result = {inputs: [], outputs: [], widths: {}};
    for (const node of def.nodes) {
        if (node.type === 'INPUT' || node.type === 'CLOCK' || node.type === 'BUS_INPUT') {
            result.inputs.push(node.id);
        } else if (node.type === 'OUTPUT' || node.type === 'BUS_OUTPUT') {
            result.outputs.push(node.id);
        } else {
            continue;
        }
        result.widths[node.id] = node.type.startsWith('BUS') ? busWidth(node) : 1;
    }
    return result;
}

/**
 * One circuit level: the top circuit or the definition of one integrated circuit instance.
 */
class Scope {
    /**
     * @param {object} def circuit of this level
     * @param {string} prefix prefix of the flat ids of its nodes
     * @param {Map<string, function(): (string|null)[]>|null} inputs boundary inputs of an instance, null at the top
     * @param {number} depth nesting depth
     * @param {object} ctx shared state of the flattening
     */
    constructor(def, prefix, inputs, depth, ctx) {
        this.def = def;
        this.prefix = prefix;
        this.inputs = inputs;
        this.depth = depth;
        this.ctx = ctx;
        this.byId = new Map(def.nodes.map((n) => [n.id, n]));
        this.driver = new Map(def.wires.map((w) => [w.to, w.from]));
        this.children = new Map();
        this.memo = new Map();
        this.busy = new Set();
    }

    /**
     * Instance scope of a SUBCIRCUIT node.
     *
     * @param {string} id node id
     * @returns {Scope|null}
     */
    child(id) {
        if (!this.children.has(id)) {
            const node = this.byId.get(id);
            const def = MACRO_TYPES.includes(node.type) ? macroDef(node) : this.ctx.ics[node.props && node.props.ic];
            let scope = null;
            if (def && this.depth < MAX_DEPTH) {
                const inputs = new Map();
                for (const pin of icPins(def).inputs) {
                    inputs.set(pin, () => this.readIn(id, pin));
                }
                scope = new Scope(def, this.prefix + id + '/', inputs, this.depth + 1, this.ctx);
            }
            this.children.set(id, scope);
        }
        return this.children.get(id);
    }

    /**
     * Flat output pins that drive an input pin; null for a bit that nothing drives.
     *
     * @param {string} id node id
     * @param {string} pin input pin name
     * @returns {(string|null)[]} one entry per bit, least significant first
     */
    readIn(id, pin) {
        const from = this.driver.get(id + ':' + pin);
        if (from === undefined) {
            return new Array(pinWidth(this.byId.get(id), pin)).fill(null);
        }
        const [fromId, fromPin] = from.split(':');
        return this.readOut(fromId, fromPin);
    }

    /**
     * Flat output pins behind an output pin of this level.
     *
     * @param {string} id node id
     * @param {string} pin output pin name
     * @returns {(string|null)[]} one entry per bit, least significant first
     */
    readOut(id, pin) {
        const key = id + ':' + pin;
        if (this.memo.has(key)) {
            return this.memo.get(key);
        }
        if (this.busy.has(key)) {
            return [null];
        }
        this.busy.add(key);
        const result = this.compute(this.byId.get(id), pin);
        this.busy.delete(key);
        this.memo.set(key, result);
        return result;
    }

    /**
     * @param {object} node node
     * @param {string} pin output pin
     * @returns {(string|null)[]}
     */
    compute(node, pin) {
        const type = node.type;
        if (type === 'INPUT' || type === 'CLOCK' || type === 'BUS_INPUT') {
            const boundary = this.inputs && this.inputs.get(node.id);
            const width = type === 'BUS_INPUT' ? busWidth(node) : 1;
            if (boundary) {
                const bits = boundary();
                return Array.from({length: width}, (_, i) => bits[i] || null);
            }
            if (type === 'BUS_INPUT') {
                return Array.from({length: width}, (_, i) => this.prefix + node.id + '[' + i + ']:out');
            }
            return [this.prefix + node.id + ':out'];
        }
        if (type === 'SPLITTER') {
            return [this.readIn(node.id, 'in')[Number(pin.slice(1))] || null];
        }
        if (type === 'MERGER') {
            return Array.from({length: busWidth(node)}, (_, i) => this.readIn(node.id, 'b' + i)[0] || null);
        }
        if (INSTANCES.includes(type)) {
            const scope = this.child(node.id);
            return scope && scope.byId.has(pin) ? scope.readIn(pin, 'in') : [null];
        }
        return [this.prefix + node.id + ':' + pin];
    }

    /**
     * Add the flat nodes and wires of this level and of the instances in it.
     */
    emit() {
        for (const node of this.def.nodes) {
            if (this.ctx.nodes.length > MAX_FLAT_NODES) {
                this.ctx.tooBig = true;
                return;
            }
            if (INSTANCES.includes(node.type)) {
                const scope = this.child(node.id);
                if (scope) {
                    scope.emit();
                }
            } else if (!this.inputs || !PORTS.includes(node.type)) {
                this.emitNode(node);
            }
        }
    }

    /**
     * Flat copy of a plain node, or the bits of a top-level bus port.
     *
     * @param {object} node node
     */
    emitNode(node) {
        const {nodes} = this.ctx;
        const type = node.type;
        if (type === 'SPLITTER' || type === 'MERGER') {
            return;
        }
        if (type === 'BUS_INPUT') {
            const value = Number((node.props && node.props.value) || 0);
            for (let i = 0; i < busWidth(node); i++) {
                nodes.push({id: node.id + '[' + i + ']', type: 'INPUT', label: (node.label || node.id) + '[' + i + ']',
                    props: {value: Math.floor(value / Math.pow(2, i)) % 2}});
            }
            this.ctx.busInputs.set(node.id, busWidth(node));
        } else if (type === 'BUS_OUTPUT') {
            const bits = this.readIn(node.id, 'in');
            for (let i = 0; i < busWidth(node); i++) {
                nodes.push({id: node.id + '[' + i + ']', type: 'OUTPUT', label: (node.label || node.id) + '[' + i + ']'});
                this.connect(bits[i], node.id + '[' + i + ']:in');
            }
        } else {
            nodes.push({...node, id: this.prefix + node.id, props: node.props ? {...node.props} : undefined});
            const pins = pinsOf(node);
            for (const pin of pins ? pins.inputs : []) {
                this.connect(this.readIn(node.id, pin)[0], this.prefix + node.id + ':' + pin);
            }
        }
    }

    /**
     * Add a flat wire when the source exists.
     *
     * @param {string|null} from flat output pin
     * @param {string} to flat input pin
     */
    connect(from, to) {
        if (from) {
            this.ctx.wires.push({id: 'f' + (this.ctx.wires.length + 1), from, to});
        }
    }
}

/**
 * Flat gate-level circuit equal to a circuit with buses and integrated circuits.
 *
 * @param {object} circuit validated circuit
 * @returns {{circuit: object, pinMap: Map<string, (string|null)[]>, busInputs: Map<string, number>, tooBig: boolean}}
 *     pinMap tells, for the output pins of buses, splitters, mergers and integrated circuits, which flat pins they carry
 */
export function flatten(circuit) {
    const ctx = {nodes: [], wires: [], ics: circuit.ics || {}, busInputs: new Map(), tooBig: false};
    if (!isHierarchical(circuit)) {
        return {circuit, pinMap: new Map(), busInputs: ctx.busInputs, tooBig: false};
    }
    const top = new Scope(circuit, '', null, 0, ctx);
    top.emit();
    const pinMap = new Map();
    for (const node of circuit.nodes) {
        if (['BUS_INPUT', 'SPLITTER', 'MERGER', ...INSTANCES].includes(node.type)) {
            for (const pin of pinsOf(node).outputs) {
                pinMap.set(node.id + ':' + pin, top.readOut(node.id, pin));
            }
        }
    }
    const flat = {schema: circuit.schema, meta: circuit.meta, nodes: ctx.nodes, wires: ctx.wires};
    return {circuit: flat, pinMap, busInputs: ctx.busInputs, tooBig: ctx.tooBig};
}
