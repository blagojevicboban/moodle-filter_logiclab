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
 * Reference interpreter of docs/SEMANTICS.md. Deliberately small and slow: it exists to prove that the golden
 * corpus is self-consistent and unambiguous. The real engine (JS) and verifier (PHP) are tested against the
 * same corpus.
 *
 * @module     filter_logiclab/tests/golden/reference
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {MACRO_TYPES, macroDef, macroPins, macroError} from '../../amd/src/engine/macros-lazy.js';

const GATES = ['AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
const UNARY = ['NOT', 'BUFFER'];
const SEQ_PINS = {
    D_FF: ['D', 'CLK', 'SET', 'RESET'],
    T_FF: ['T', 'CLK', 'SET', 'RESET'],
    JK_FF: ['J', 'K', 'CLK', 'SET', 'RESET'],
    SR_LATCH: ['S', 'R'],
};
const OPTIONAL = ['SET', 'RESET'];
const NON_GATES = ['INPUT', 'CLOCK', 'OUTPUT', 'SEVEN_SEG', 'CONST_0', 'CONST_1', 'PROBE', 'TUNNEL', 'NOTE', 'JUNCTION',
    'BUS_INPUT', 'BUS_OUTPUT', 'SPLITTER', 'MERGER', 'SUBCIRCUIT', 'ALU', 'RAM', 'ROM'];
const LIMITS = {nodes: 500, wires: 1000, vectors: 256, flat: 2000};
const HIER = ['BUS_INPUT', 'BUS_OUTPUT', 'SPLITTER', 'MERGER', 'SUBCIRCUIT', 'ALU', 'RAM', 'ROM'];
const PORT_TYPES = ['INPUT', 'CLOCK', 'OUTPUT', 'BUS_INPUT', 'BUS_OUTPUT'];

const busW = (node) => (node.props && node.props.width !== undefined ? node.props.width : 4);

/**
 * @param {object} node
 * @param {string} pin
 * @returns {number} bits carried by the pin
 */
const widthOf = (node, pin) => {
    const t = node.type;
    if (t === 'BUS_INPUT' || t === 'BUS_OUTPUT' || (t === 'SPLITTER' && pin === 'in') || (t === 'MERGER' && pin === 'out')) {
        return busW(node);
    }
    if (MACRO_TYPES.includes(t)) {
        return macroPins(node).widths[pin] || 1;
    }
    if (t === 'SUBCIRCUIT') {
        return ((node.props && node.props.pins && node.props.pins.widths) || {})[pin] || 1;
    }
    return 1;
};

const not = (v) => (v === 'X' ? 'X' : 1 - v);

/**
 * @param {object} node
 * @returns {{inputs: string[], outputs: string[]}|null} pins of a node type, null when the type is unknown
 */
const pinsOf = (node) => {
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
    if (t === 'BUS_INPUT') {
        return {inputs: [], outputs: ['out']};
    }
    if (t === 'BUS_OUTPUT') {
        return {inputs: ['in'], outputs: []};
    }
    if (t === 'SPLITTER' || t === 'MERGER') {
        const bits = Array.from({length: busW(node)}, (_, i) => 'b' + i);
        return t === 'SPLITTER' ? {inputs: ['in'], outputs: bits} : {inputs: bits, outputs: ['out']};
    }
    if (MACRO_TYPES.includes(t)) {
        const pins = macroPins(node);
        return {inputs: pins.inputs, outputs: pins.outputs};
    }
    if (t === 'SUBCIRCUIT') {
        const pins = (node.props && node.props.pins) || {};
        return {inputs: pins.inputs || [], outputs: pins.outputs || []};
    }
    if (t === 'JUNCTION') {
        const n = (node.props && node.props.inputs) || 2;
        return {inputs: Array.from({length: n}, (_, i) => 'in' + i), outputs: ['out']};
    }
    if (SEQ_PINS[t]) {
        return {inputs: SEQ_PINS[t], outputs: ['Q', 'QN']};
    }
    return null;
};

/**
 * @param {object} circuit
 * @returns {string|null} first error code or null
 */
const checkLevel = (circuit, ics) => {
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
        if (['BUS_INPUT', 'BUS_OUTPUT', 'SPLITTER', 'MERGER'].includes(node.type) && node.props && node.props.width !== undefined
            && !(Number.isInteger(node.props.width) && node.props.width >= 1 && node.props.width <= 16)) {
            return 'bad_width';
        }
        if (MACRO_TYPES.includes(node.type) && macroError(node)) {
            return macroError(node);
        }
        if (node.type === 'SUBCIRCUIT') {
            const def = ics[node.props && node.props.ic];
            if (!def || !Array.isArray(def.nodes)) {
                return 'unknown_ic';
            }
            const want = portsOf(def);
            const have = (node.props && node.props.pins) || {};
            const norm = (x) => JSON.stringify([x.inputs, x.outputs, Object.entries(x.widths || {}).sort()]);
            if (norm(want) !== norm(have)) {
                return 'bad_ic';
            }
        }
    }
    const driven = new Set();
    const wireIds = new Set();
    for (const wire of circuit.wires) {
        if (wireIds.has(wire.id)) {
            return 'duplicate_id';
        }
        wireIds.add(wire.id);
        const [fromId, fromPin] = wire.from.split(':');
        const [toId, toPin] = wire.to.split(':');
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
        if (widthOf(from, fromPin) !== widthOf(to, toPin)) {
            return 'width';
        }
    }
    return null;
};

/**
 * @param {object} def circuit used as an integrated circuit
 * @returns {{inputs: string[], outputs: string[], widths: object}}
 */
const portsOf = (def) => {
    const result = {inputs: [], outputs: [], widths: {}};
    for (const node of def.nodes) {
        const isIn = ['INPUT', 'CLOCK', 'BUS_INPUT'].includes(node.type);
        const isOut = ['OUTPUT', 'BUS_OUTPUT'].includes(node.type);
        if (isIn || isOut) {
            (isIn ? result.inputs : result.outputs).push(node.id);
            result.widths[node.id] = node.type.startsWith('BUS') ? busW(node) : 1;
        }
    }
    return result;
};

const recursive = (ics) => Object.keys(ics).some((start) => {
    const seen = new Set();
    const queue = [start];
    while (queue.length) {
        const key = queue.pop();
        for (const n of ics[key].nodes.filter((x) => x.type === 'SUBCIRCUIT' && x.props && ics[x.props.ic])) {
            if (n.props.ic === start) {
                return true;
            }
            if (!seen.has(n.props.ic)) {
                seen.add(n.props.ic);
                queue.push(n.props.ic);
            }
        }
    }
    return false;
});

export const validate = (circuit) => {
    if (circuit.schema !== 'logiclab-v1') {
        return 'schema';
    }
    const ics = circuit.ics || {};
    const top = checkLevel(circuit, ics);
    if (top) {
        return top;
    }
    for (const def of Object.values(ics)) {
        const inner = checkLevel(def, ics);
        if (inner) {
            return inner;
        }
    }
    if (recursive(ics)) {
        return 'recursion';
    }
    return flattenRef(circuit).nodes.length > LIMITS.flat ? 'limit' : null;
};

/**
 * Flat circuit by inlining: every bus or integrated circuit node becomes ALIAS nodes (one per bit and port), then the
 * aliases are removed by following the wires. An ALIAS reached through a loop of aliases only drives nothing.
 *
 * @param {object} circuit
 * @returns {object} circuit without hierarchy
 */
export const flattenRef = (circuit) => {
    if (!circuit.nodes.some((n) => HIER.includes(n.type))) {
        return circuit;
    }
    const ics = circuit.ics || {};
    const nodes = [];
    const wires = [];
    const level = (def, prefix, top, depth) => {
        const kids = new Map();
        const alias = (id, bit) => prefix + id + '~' + bit;
        const keyOf = (node, pin, bit, side) => {
            const t = node.type;
            const id = node.id;
            if (t === 'SUBCIRCUIT' || MACRO_TYPES.includes(t)) {
                return kids.get(id).port(pin, bit, side);
            }
            if (t === 'SPLITTER') {
                return alias(id, pin === 'in' ? bit : Number(pin.slice(1))) + ':' + side;
            }
            if (t === 'MERGER') {
                return alias(id, pin === 'out' ? bit : Number(pin.slice(1))) + ':' + side;
            }
            if (!top && PORT_TYPES.includes(t)) {
                return alias(id, bit) + ':' + side;
            }
            if (t === 'BUS_INPUT' || t === 'BUS_OUTPUT') {
                return id + '[' + bit + ']:' + (t === 'BUS_INPUT' ? 'out' : 'in');
            }
            return prefix + id + ':' + pin;
        };
        for (const node of def.nodes) {
            const t = node.type;
            const w = HIER.includes(t) && t !== 'SUBCIRCUIT' && !MACRO_TYPES.includes(t) ? busW(node) : 1;
            if (t === 'SUBCIRCUIT' || MACRO_TYPES.includes(t)) {
                const childDef = MACRO_TYPES.includes(t) ? macroDef(node) : ics[node.props.ic];
                kids.set(node.id, depth < 8 ? level(childDef, prefix + node.id + '/', false, depth + 1) : {port: () => 'none:in'});
            } else if (t === 'SPLITTER' || t === 'MERGER' || (!top && PORT_TYPES.includes(t))) {
                const bits = t === 'SPLITTER' || t === 'MERGER' || t === 'BUS_INPUT' || t === 'BUS_OUTPUT' ? w : 1;
                for (let i = 0; i < bits; i++) {
                    nodes.push({id: alias(node.id, i), type: 'ALIAS'});
                }
            } else if (t === 'BUS_INPUT') {
                for (let i = 0; i < w; i++) {
                    nodes.push({id: node.id + '[' + i + ']', type: 'INPUT',
                        props: {value: Math.floor(((node.props && node.props.value) || 0) / (2 ** i)) % 2}});
                }
            } else if (t === 'BUS_OUTPUT') {
                for (let i = 0; i < w; i++) {
                    nodes.push({id: node.id + '[' + i + ']', type: 'OUTPUT'});
                }
            } else {
                nodes.push({...node, id: prefix + node.id});
            }
        }
        const byId = new Map(def.nodes.map((n) => [n.id, n]));
        for (const wire of def.wires) {
            const [fromId, fromPin] = wire.from.split(':');
            const [toId, toPin] = wire.to.split(':');
            const from = byId.get(fromId);
            const to = byId.get(toId);
            for (let bit = 0; bit < widthOf(from, fromPin); bit++) {
                wires.push({from: keyOf(from, fromPin, bit, 'out'), to: keyOf(to, toPin, bit, 'in')});
            }
        }
        const icPorts = portsOf(def);
        return {
            port: (pin, bit, side) => alias(pin, bit) + ':' + side,
            ports: icPorts,
        };
    };
    level(circuit, '', true, 0);
    const driver = new Map(wires.map((w) => [w.to, w.from]));
    const isAlias = new Set(nodes.filter((n) => n.type === 'ALIAS').map((n) => n.id));
    const real = nodes.filter((n) => n.type !== 'ALIAS');
    const flatWires = [];
    for (const w of wires) {
        if (isAlias.has(w.to.split(':')[0])) {
            continue;
        }
        let src = w.from;
        for (let guard = 0; src && isAlias.has(src.split(':')[0]) && guard < 100000; guard++) {
            src = driver.get(src.split(':')[0] + ':in');
        }
        if (src && !isAlias.has(src.split(':')[0])) {
            flatWires.push({id: 'f' + (flatWires.length + 1), from: src, to: w.to});
        }
    }
    return {schema: circuit.schema, nodes: real, wires: flatWires};
};

/**
 * @param {object} circuit validated circuit
 * @returns {object} simulator state holder
 */
const build = (circuit) => {
    const nodes = circuit.nodes;
    const source = new Map(); // Input pin "id:pin" -> output pin "id:pin".
    for (const wire of circuit.wires) {
        source.set(wire.to, wire.from);
    }
    const inputs = new Map();
    for (const node of nodes) {
        if (node.type === 'INPUT' || node.type === 'CLOCK') {
            inputs.set(node.id, (node.props && node.props.value) || 0);
        }
    }
    return {nodes, source, inputs, byId: new Map(nodes.map((n) => [n.id, n]))};
};

const powerUp = (sim) => {
    const vals = new Map();
    const last = new Map();
    for (const node of sim.nodes) {
        const pins = pinsOf(node);
        if (!pins) {
            continue;
        }
        for (const pin of pins.outputs) {
            vals.set(node.id + ':' + pin, 'X');
        }
        if (node.type === 'INPUT' || node.type === 'CLOCK') {
            vals.set(node.id + ':out', sim.inputs.get(node.id));
        } else if (node.type === 'CONST_0') {
            vals.set(node.id + ':out', 0);
        } else if (node.type === 'CONST_1') {
            vals.set(node.id + ':out', 1);
        } else if (SEQ_PINS[node.type]) {
            const init = node.props && node.props.init !== undefined ? node.props.init : 'X';
            vals.set(node.id + ':Q', init);
            vals.set(node.id + ':QN', not(init));
            last.set(node.id, 'X');
        }
    }
    return {vals, last};
};

const read = (sim, vals, id, pin, optional) => {
    const src = sim.source.get(id + ':' + pin);
    if (src === undefined) {
        return optional ? 0 : 'X';
    }
    return vals.get(src);
};

const gate = (type, ins) => {
    const has = (v) => ins.includes(v);
    let out;
    switch (type) {
        case 'AND': case 'NAND':
            out = has(0) ? 0 : (has('X') ? 'X' : 1);
            break;
        case 'OR': case 'NOR':
            out = has(1) ? 1 : (has('X') ? 'X' : 0);
            break;
        default:
            out = has('X') ? 'X' : ins.reduce((a, b) => a ^ b, 0);
    }
    return ['NAND', 'NOR', 'XNOR'].includes(type) ? not(out) : out;
};

const delta = (sim, prev) => {
    const vals = new Map(prev.vals);
    const last = new Map(prev.last);
    for (const node of sim.nodes) {
        const id = node.id;
        const raw = (pin) => read(sim, prev.vals, id, pin, OPTIONAL.includes(pin));
        const rd = (pin) => (raw(pin) === 'Z' ? 'X' : raw(pin));
        if (node.type === 'TRISTATE') {
            const en = rd('en');
            vals.set(id + ':out', en === 0 ? 'Z' : (en === 1 ? rd('in') : 'X'));
            continue;
        }
        if (node.type === 'JUNCTION') {
            const n = (node.props && node.props.inputs) || 2;
            const drivers = Array.from({length: n}, (_, i) => raw('in' + i)).filter((v) => v !== 'Z');
            let out = 'Z';
            if (drivers.length) {
                out = drivers.every((v) => v === drivers[0]) && drivers[0] !== 'X' ? drivers[0] : 'X';
            }
            vals.set(id + ':out', out);
            continue;
        }
        if (GATES.includes(node.type)) {
            const n = (node.props && node.props.inputs) || 2;
            vals.set(id + ':out', gate(node.type, Array.from({length: n}, (_, i) => rd('in' + i))));
        } else if (UNARY.includes(node.type)) {
            const v = rd('in0');
            vals.set(id + ':out', node.type === 'NOT' ? not(v) : v);
        } else if (node.type === 'SR_LATCH') {
            const s = rd('S');
            const r = rd('R');
            const qp = prev.vals.get(id + ':Q');
            let q = qp;
            if (s === 'X' || r === 'X' || (s === 1 && r === 1)) {
                q = 'X';
            } else if (s === 1) {
                q = 1;
            } else if (r === 1) {
                q = 0;
            }
            vals.set(id + ':Q', q);
            vals.set(id + ':QN', not(q));
        } else if (SEQ_PINS[node.type]) {
            const clk = rd('CLK');
            const edge = prev.last.get(id) === 0 && clk === 1;
            last.set(id, clk);
            const set = rd('SET');
            const reset = rd('RESET');
            const qp = prev.vals.get(id + ':Q');
            let q = qp;
            if (set === 'X' || reset === 'X' || (set === 1 && reset === 1)) {
                q = 'X';
            } else if (set === 1) {
                q = 1;
            } else if (reset === 1) {
                q = 0;
            } else if (edge) {
                if (node.type === 'D_FF') {
                    q = rd('D');
                } else if (node.type === 'T_FF') {
                    const t = rd('T');
                    q = t === 1 ? not(qp) : (t === 0 ? qp : 'X');
                } else {
                    const j = rd('J');
                    const k = rd('K');
                    if (j === 'X' || k === 'X') {
                        q = 'X';
                    } else if (j === 1 && k === 1) {
                        q = not(qp);
                    } else if (j === 1) {
                        q = 1;
                    } else if (k === 1) {
                        q = 0;
                    }
                }
            }
            vals.set(id + ':Q', q);
            vals.set(id + ':QN', not(q));
        }
    }
    return {vals, last};
};

const same = (a, b) => {
    for (const [k, v] of a.vals) {
        if (b.vals.get(k) !== v) {
            return false;
        }
    }
    for (const [k, v] of a.last) {
        if (b.last.get(k) !== v) {
            return false;
        }
    }
    return true;
};

/**
 * @param {object} sim
 * @param {object} state {vals, last}, replaced in place
 * @returns {boolean} true when the circuit oscillates
 */
const settle = (sim, state) => {
    const limit = Math.max(100, sim.nodes.length + 2);
    let prev = state;
    for (let k = 1; k <= limit; k++) {
        const next = delta(sim, prev);
        if (same(next, prev)) {
            state.vals = next.vals;
            state.last = next.last;
            return false;
        }
        if (k === limit) {
            for (const [key, v] of next.vals) {
                if (prev.vals.get(key) !== v) {
                    next.vals.set(key, 'X');
                }
            }
            state.vals = next.vals;
            state.last = next.last;
            return true;
        }
        prev = next;
    }
    return false;
};

const outputOf = (sim, state, id) => read(sim, state.vals, id, 'in', false);

const setInput = (sim, state, id, value) => {
    sim.inputs.set(id, value);
    state.vals.set(id + ':out', value);
};

const runTruthTable = (sim, run) => {
    const rows = [];
    const n = run.inputs.length;
    for (let i = 0; i < (1 << n); i++) {
        const state = powerUp(sim);
        const row = {in: {}, out: {}};
        run.inputs.forEach((id, idx) => {
            const v = (i >> (n - 1 - idx)) & 1;
            row.in[id] = v;
            setInput(sim, state, id, v);
        });
        row.osc = settle(sim, state);
        run.outputs.forEach((id) => {
            row.out[id] = outputOf(sim, state, id);
        });
        rows.push(row);
    }
    return {rows};
};

const runSequence = (sim, run) => {
    const state = powerUp(sim);
    settle(sim, state);
    const steps = [];
    for (const step of run.steps) {
        let osc = false;
        for (const [id, v] of Object.entries(step.set || {})) {
            setInput(sim, state, id, v);
        }
        osc = settle(sim, state) || osc;
        if (step.clock === 'pulse' || step.clock === 'rise') {
            setInput(sim, state, run.clock, 1);
            osc = settle(sim, state) || osc;
        }
        if (step.clock === 'pulse' || step.clock === 'fall') {
            setInput(sim, state, run.clock, 0);
            osc = settle(sim, state) || osc;
        }
        const out = {};
        run.outputs.forEach((id) => {
            out[id] = outputOf(sim, state, id);
        });
        steps.push({out, osc});
    }
    return {steps};
};

const analyse = (drawn) => {
    const circuit = flattenRef(drawn);
    const gates = circuit.nodes.filter((n) => !NON_GATES.includes(n.type)).length;
    const floating = [];
    for (const node of drawn.nodes) {
        const pins = pinsOf(node);
        for (const pin of pins ? pins.inputs : []) {
            if (!OPTIONAL.includes(pin) && !drawn.wires.some((w) => w.to === node.id + ':' + pin)) {
                floating.push(node.id + ':' + pin);
            }
        }
    }
    floating.sort();
    // Depth: longest path of combinational gates; sequential elements and non-gates are not counted.
    const comb = new Set(circuit.nodes.filter((n) => GATES.includes(n.type) || UNARY.includes(n.type)
        || n.type === 'TRISTATE' || n.type === 'JUNCTION').map((n) => n.id));
    const preds = new Map();
    for (const w of circuit.wires) {
        const [from] = w.from.split(':');
        const [to] = w.to.split(':');
        if (comb.has(to) && comb.has(from)) {
            preds.set(to, (preds.get(to) || []).concat(from));
        }
    }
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
        const d = (circuit.nodes.find((n) => n.id === id).type === 'JUNCTION' ? 0 : 1) + Math.max(0, ...(preds.get(id) || []).map((p) => longest(p, stack)));
        stack.delete(id);
        memo.set(id, d);
        return d;
    };
    let depth = 0;
    for (const id of comb) {
        depth = Math.max(depth, longest(id, new Set()));
    }
    return {valid: true, gates, depth: cyclic ? null : depth, floating};
};

/**
 * Run one golden case.
 *
 * @param {object} testCase golden case {circuit, run}
 * @returns {object} result in the shape of `expected`
 */
/**
 * Independent evaluation of expression cases: the text is translated to JavaScript, whose bitwise operators have
 * exactly the precedence of the LogicLab grammar (AND, then XOR, then OR).
 *
 * @param {{text: string, vars: string[]}} run expression run
 * @returns {object} rows or error
 */
const runExpression = (run) => {
    const parts = run.text.split(/[;\n]/).map((p) => p.trim()).filter((p) => p !== '');
    if (!parts.length || run.text.length > 1000) {
        return {error: 'syntax'};
    }
    const names = [];
    const bodies = [];
    for (const part of parts) {
        const m = part.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=([^=]+)$/);
        if (!m || /[^A-Za-z0-9_!~&*^|+()\s01]/.test(m[2])) {
            return {error: 'syntax'};
        }
        if (names.includes(m[1])) {
            return {error: 'duplicate'};
        }
        names.push(m[1]);
        bodies.push(m[2].replace(/~/g, '!').replace(/\*/g, '&').replace(/\+/g, '|'));
    }
    const used = new Set(bodies.flatMap((b) => b.match(/[A-Za-z_][A-Za-z0-9_]*/g) || []));
    if ([...used].some((u) => !run.vars.includes(u))) {
        return {error: 'unknown_variable'};
    }
    let fns;
    try {
        fns = bodies.map((b) => new Function(...run.vars, 'return Number(' + b + ');'));
    } catch (e) {
        return {error: 'syntax'};
    }
    const rows = [];
    const n = run.vars.length;
    for (let i = 0; i < Math.pow(2, n); i++) {
        const values = run.vars.map((_, idx) => Math.floor(i / Math.pow(2, n - 1 - idx)) % 2);
        const row = {'in': {}, out: {}};
        run.vars.forEach((v, idx) => {
            row.in[v] = values[idx];
        });
        names.forEach((name, k) => {
            row.out[name] = fns[k](...values);
        });
        rows.push(row);
    }
    return {rows};
};

export const runCase = (testCase) => {
    if (testCase.run.type === 'expr') {
        return runExpression(testCase.run);
    }
    const error = validate(testCase.circuit);
    if (error) {
        return {valid: false, error};
    }
    if (testCase.run.type === 'validate') {
        return {valid: true};
    }
    if (testCase.run.type === 'analysis') {
        return analyse(testCase.circuit);
    }
    const sim = build(flattenRef(testCase.circuit));
    return testCase.run.type === 'truth_table' ? runTruthTable(sim, testCase.run) : runSequence(sim, testCase.run);
};
