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
 * Jacobi delta simulator over a compiled circuit (docs/SEMANTICS.md sections 4 and 5).
 *
 * Values are 0, 1, X = 2 and Z = 3 in Int8Arrays; net 0 is a constant 0 and net 1 a constant X, used for unconnected pins.
 *
 * @module     filter_logiclab/engine/simulator-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {flatten} from './flatten-lazy';
import {X, Z, GATES, UNARY, SEQUENTIAL, OPTIONAL_PINS, pinsOf, not, gate, nextQ, seen, tristate, resolve} from './gates-lazy';

const NET_ZERO = 0;
const NET_X = 1;

export class Simulator {
    /**
     * Compile a validated circuit.
     *
     * @param {object} drawn circuit that passed validate(), possibly with buses and integrated circuits
     */
    constructor(drawn) {
        const flat = flatten(drawn);
        const circuit = flat.circuit;
        this.pinMap = flat.pinMap;
        this.busInputs = flat.busInputs;
        this.nodes = [];
        this.byId = new Map();
        let nets = 2;
        const outNet = new Map(); // Pin key "id:pin" -> net index.
        this.outNet = outNet;
        for (const node of circuit.nodes) {
            const pins = pinsOf(node);
            const rec = {id: node.id, type: node.type, init: node.props && node.props.init, outs: [], ins: [], pinNames: []};
            for (const pin of pins ? pins.outputs : []) {
                rec.outs.push(nets);
                outNet.set(node.id + ':' + pin, nets++);
            }
            this.byId.set(node.id, this.nodes.length);
            this.nodes.push(rec);
            rec.pins = pins;
            rec.value = node.props && node.props.value ? 1 : 0;
        }
        const source = new Map();
        for (const wire of circuit.wires) {
            source.set(wire.to, outNet.get(wire.from));
        }
        for (const rec of this.nodes) {
            for (const pin of rec.pins ? rec.pins.inputs : []) {
                const src = source.get(rec.id + ':' + pin);
                rec.pinNames.push(pin);
                rec.ins.push(src === undefined ? unconnected(pin) : src);
            }
        }
        this.netCount = nets;
        this.limit = Math.max(100, this.nodes.length + 2);
        this.powerUp();
    }

    /**
     * Back to the power-up state (outputs X, flip-flops at their init value) and settle.
     */
    powerUp() {
        this.vals = new Int8Array(this.netCount).fill(X);
        this.vals[NET_ZERO] = 0;
        this.last = new Int8Array(this.nodes.length).fill(X);
        this.nodes.forEach((rec) => {
            if (rec.type === 'INPUT' || rec.type === 'CLOCK') {
                this.vals[rec.outs[0]] = rec.value;
            } else if (rec.type === 'CONST_0') {
                this.vals[rec.outs[0]] = 0;
            } else if (rec.type === 'CONST_1') {
                this.vals[rec.outs[0]] = 1;
            } else if (SEQUENTIAL.includes(rec.type)) {
                const q = rec.init === 0 || rec.init === 1 ? rec.init : X;
                this.vals[rec.outs[0]] = q;
                this.vals[rec.outs[1]] = not(q);
            }
        });
        this.settle();
    }

    /**
     * Set an INPUT node (0 or 1); the circuit is not settled until settle() is called.
     *
     * @param {string} id node id
     * @param {number} value 0 or 1
     */
    setInput(id, value) {
        if (this.busInputs.has(id)) {
            for (let i = 0; i < this.busInputs.get(id); i++) {
                this.setInput(id + '[' + i + ']', Math.floor(value / Math.pow(2, i)) % 2);
            }
            return;
        }
        const rec = this.nodes[this.byId.get(id)];
        rec.value = value ? 1 : 0;
        this.vals[rec.outs[0]] = rec.value;
    }

    /**
     * Value seen by an OUTPUT node.
     *
     * @param {string} id node id
     * @returns {number|string} 0, 1 or 'X'
     */
    output(id) {
        const v = this.vals[this.nodes[this.byId.get(id)].ins[0]];
        return text(v);
    }

    /**
     * Value that reaches an input pin.
     *
     * @param {string} id node id
     * @param {string} pin input pin name
     * @returns {number|string} 0, 1 or 'X'
     */
    inputPin(id, pin) {
        const rec = this.nodes[this.byId.get(id)];
        const v = this.vals[rec.ins[rec.pinNames.indexOf(pin)]];
        return text(v);
    }

    /**
     * Value of an output pin, for drawing wires and pins.
     *
     * @param {string} key pin key "node:pin"
     * @returns {number|string} 0, 1 or 'X'
     */
    pin(key) {
        const bits = this.pinMap.get(key);
        if (bits === undefined) {
            return this.flatPin(key);
        }
        const values = bits.map((k) => (k ? this.flatPin(k) : 'X'));
        if (values.length === 1) {
            return values[0];
        }
        if (values.includes('X') || values.includes('Z')) {
            return values.includes('X') ? 'X' : 'Z';
        }
        return values.reduce((sum, v, i) => sum + v * Math.pow(2, i), 0);
    }

    /**
     * Value of an output pin of the flat circuit.
     *
     * @param {string} key flat pin key
     * @returns {number|string} 0, 1, 'X' or 'Z'
     */
    flatPin(key) {
        const net = this.outNet.get(key);
        return text(net === undefined ? X : this.vals[net]);
    }

    /**
     * Compute one delta from prev into next.
     *
     * @param {Int8Array} prev previous values
     * @param {Int8Array} next values to write (a copy of prev on entry)
     * @param {Int8Array} lastPrev previous lastClk
     * @param {Int8Array} lastNext lastClk to write
     */
    delta(prev, next, lastPrev, lastNext) {
        for (let i = 0; i < this.nodes.length; i++) {
            const rec = this.nodes[i];
            const t = rec.type;
            if (GATES.includes(t)) {
                next[rec.outs[0]] = gate(t, rec.ins.map((n) => seen(prev[n])));
            } else if (t === 'TRISTATE') {
                next[rec.outs[0]] = tristate(prev[rec.ins[0]], seen(prev[rec.ins[1]]));
            } else if (t === 'JUNCTION') {
                next[rec.outs[0]] = resolve(rec.ins.map((n) => prev[n]));
            } else if (UNARY.includes(t)) {
                const v = seen(prev[rec.ins[0]]);
                next[rec.outs[0]] = t === 'NOT' ? not(v) : v;
            } else if (SEQUENTIAL.includes(t)) {
                const pins = {};
                rec.pinNames.forEach((name, k) => {
                    pins[name] = seen(prev[rec.ins[k]]);
                });
                let edge = false;
                if (t !== 'SR_LATCH') {
                    edge = lastPrev[i] === 0 && pins.CLK === 1;
                    lastNext[i] = pins.CLK;
                }
                const q = nextQ(t, pins, prev[rec.outs[0]], edge);
                next[rec.outs[0]] = q;
                next[rec.outs[1]] = not(q);
            }
        }
    }

    /**
     * One delta only, for step-by-step teaching: the signals move one gate further.
     *
     * @returns {boolean} true when something changed (the circuit is not stable yet)
     */
    step() {
        const next = new Int8Array(this.vals.length);
        const lastNext = new Int8Array(this.last.length);
        next.set(this.vals);
        lastNext.set(this.last);
        this.delta(this.vals, next, this.last, lastNext);
        const changed = !(equal(next, this.vals) && equal(lastNext, this.last));
        this.vals = next;
        this.last = lastNext;
        return changed;
    }

    /**
     * Run deltas until a fixed point or the delta limit.
     *
     * @returns {boolean} true when the circuit oscillates
     */
    settle() {
        let prev = this.vals;
        let lastPrev = this.last;
        let next = new Int8Array(prev.length);
        let lastNext = new Int8Array(lastPrev.length);
        for (let k = 1; k <= this.limit; k++) {
            next.set(prev);
            lastNext.set(lastPrev);
            this.delta(prev, next, lastPrev, lastNext);
            if (equal(next, prev) && equal(lastNext, lastPrev)) {
                this.vals = prev;
                this.last = lastPrev;
                return false;
            }
            if (k === this.limit) {
                for (let n = 0; n < next.length; n++) {
                    if (next[n] !== prev[n]) {
                        next[n] = X;
                    }
                }
                this.vals = next;
                this.last = lastNext;
                return true;
            }
            [prev, next] = [next, prev];
            [lastPrev, lastNext] = [lastNext, lastPrev];
        }
        return false;
    }
}

/**
 * Public form of an internal value.
 *
 * @param {number} v 0, 1, X or Z
 * @returns {number|string} 0, 1, 'X' or 'Z'
 */
function text(v) {
    if (v === X) {
        return 'X';
    }
    return v === Z ? 'Z' : v;
}

/**
 * Net read by an unconnected input pin: 0 for the optional SET and RESET, X for all others.
 *
 * @param {string} pin pin name
 * @returns {number} net index
 */
function unconnected(pin) {
    return OPTIONAL_PINS.includes(pin) ? NET_ZERO : NET_X;
}

/**
 * Element-wise equality of two Int8Arrays.
 *
 * @param {Int8Array} a
 * @param {Int8Array} b
 * @returns {boolean}
 */
function equal(a, b) {
    for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i]) {
            return false;
        }
    }
    return true;
}
