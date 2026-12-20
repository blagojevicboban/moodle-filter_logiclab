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
 * Arithmetic and memory blocks (ALU, RAM, ROM) as built-in integrated circuits: each is a definition made of gates,
 * generated from the node properties (docs/SEMANTICS.md section 9.1). The PHP verifier builds the same circuits.
 *
 * @module     filter_logiclab/engine/macros-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const MACRO_TYPES = ['ALU', 'RAM', 'ROM'];
const cache = new Map();

/**
 * Sizes of a block with the defaults filled in.
 *
 * @param {object} node ALU, RAM or ROM node
 * @returns {{w: number, aw: number, dw: number}} ALU width, address width, data width
 */
export function macroParams(node) {
    const p = node.props || {};
    return {
        w: p.width === undefined ? 4 : p.width,
        aw: p.addrWidth === undefined ? 3 : p.addrWidth,
        dw: p.dataWidth === undefined ? 4 : p.dataWidth,
    };
}

/**
 * Error code of the properties of a block, or null.
 *
 * @param {object} node ALU, RAM or ROM node
 * @returns {string|null} bad_width, bad_contents or null
 */
export function macroError(node) {
    const {w, aw, dw} = macroParams(node);
    const inRange = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
    if (node.type === 'ALU') {
        return inRange(w, 2, 8) ? null : 'bad_width';
    }
    if (!inRange(aw, 1, 4) || !inRange(dw, 1, 8)) {
        return 'bad_width';
    }
    const contents = node.props && node.props.contents;
    if (node.type === 'ROM' && contents !== undefined) {
        const good = Array.isArray(contents) && contents.length <= Math.pow(2, aw) &&
            contents.every((v) => inRange(v, 0, Math.pow(2, dw) - 1));
        return good ? null : 'bad_contents';
    }
    return null;
}

/**
 * Pins of a block, without building it.
 *
 * @param {object} node ALU, RAM or ROM node
 * @returns {{inputs: string[], outputs: string[], widths: object}}
 */
export function macroPins(node) {
    const {w, aw, dw} = macroParams(node);
    if (node.type === 'ALU') {
        return {inputs: ['a', 'b', 'op'], outputs: ['y', 'cout', 'z'], widths: {a: w, b: w, op: 3, y: w, cout: 1, z: 1}};
    }
    if (node.type === 'RAM') {
        return {inputs: ['addr', 'din', 'we', 'clk'], outputs: ['dout'], widths: {addr: aw, din: dw, we: 1, clk: 1, dout: dw}};
    }
    return {inputs: ['addr'], outputs: ['dout'], widths: {addr: aw, dout: dw}};
}

/**
 * Collects nodes and wires of a definition.
 */
class Builder {
    /**
     * Start an empty definition.
     */
    constructor() {
        this.nodes = [];
        this.wires = [];
        this.count = 0;
    }

    /**
     * Connect two pins.
     *
     * @param {string} from output pin key
     * @param {string} to input pin key
     */
    wire(from, to) {
        this.wires.push({id: 'm' + (this.wires.length + 1), from, to});
    }

    /**
     * Add a gate and wire its inputs.
     *
     * @param {string} type gate type
     * @param {string[]} sources output pin keys, 1 to 4
     * @returns {string} output pin key of the gate
     */
    gate(type, sources) {
        const id = 'g' + (++this.count);
        this.nodes.push({id, type, props: sources.length > 2 ? {inputs: sources.length} : {}});
        sources.forEach((s, i) => this.wire(s, id + ':in' + i));
        return id + ':out';
    }

    /**
     * Inverter.
     *
     * @param {string} source output pin key
     * @returns {string} output pin key
     */
    not(source) {
        return this.gate('NOT', [source]);
    }

    /**
     * AND or OR of any number of signals, as a tree of gates with at most four inputs.
     *
     * @param {string} type AND or OR
     * @param {string[]} sources output pin keys (at least one)
     * @returns {string} output pin key
     */
    reduce(type, sources) {
        if (sources.length === 1) {
            return sources[0];
        }
        if (sources.length <= 4) {
            return this.gate(type, sources);
        }
        const parts = [];
        for (let i = 0; i < sources.length; i += 4) {
            parts.push(this.reduce(type, sources.slice(i, i + 4)));
        }
        return this.reduce(type, parts);
    }

    /**
     * Bus input port with a splitter; returns the bit pins.
     *
     * @param {string} id port id (the pin name of the block)
     * @param {number} width number of bits
     * @returns {string[]} output pin keys of the bits, least significant first
     */
    busIn(id, width) {
        this.nodes.push({id, type: 'BUS_INPUT', props: {width, value: 0}});
        this.nodes.push({id: 's_' + id, type: 'SPLITTER', props: {width}});
        this.wire(id + ':out', 's_' + id + ':in');
        return Array.from({length: width}, (_, i) => 's_' + id + ':b' + i);
    }

    /**
     * Single-bit port.
     *
     * @param {string} id port id
     * @param {string} type INPUT or CLOCK
     * @returns {string} output pin key
     */
    bit(id, type) {
        this.nodes.push({id, type});
        return id + ':out';
    }

    /**
     * Bus output port fed by bits through a merger.
     *
     * @param {string} id port id
     * @param {string[]} bits output pin keys, least significant first
     */
    busOut(id, bits) {
        this.nodes.push({id: 'm_' + id, type: 'MERGER', props: {width: bits.length}});
        this.nodes.push({id, type: 'BUS_OUTPUT', props: {width: bits.length}});
        bits.forEach((s, i) => this.wire(s, 'm_' + id + ':b' + i));
        this.wire('m_' + id + ':out', id + ':in');
    }

    /**
     * Address decoder: one line per address, line i is 1 when the address bits count i.
     *
     * @param {string[]} bits address bits, least significant first
     * @returns {string[]} output pin keys of the lines
     */
    decoder(bits) {
        const inverted = bits.map((x) => this.not(x));
        return Array.from({length: Math.pow(2, bits.length)}, (_, i) =>
            this.reduce('AND', bits.map((x, k) => (Math.floor(i / Math.pow(2, k)) % 2 ? x : inverted[k]))));
    }

    /**
     * The finished definition.
     *
     * @param {string} title name of the block
     * @returns {object} circuit
     */
    done(title) {
        return {schema: 'logiclab-v1', meta: {title}, nodes: this.nodes, wires: this.wires};
    }
}

/**
 * ALU of w bits: y = a op b with op 0 add, 1 subtract, 2 AND, 3 OR, 4 XOR, 5 NOT a, 6 increment a, 7 pass a.
 * cout is the carry out of the adder (1 means no borrow for a subtraction) and is 0 for the logic operations;
 * z is 1 when y is zero.
 *
 * @param {number} w width
 * @returns {object} definition
 */
function buildAlu(w) {
    const b = new Builder();
    const A = b.busIn('a', w);
    const B = b.busIn('b', w);
    const O = b.busIn('op', 3);
    const no = O.map((x) => b.not(x));
    const sel = Array.from({length: 8}, (_, k) => b.reduce('AND',
        [0, 1, 2].map((bit) => (Math.floor(k / Math.pow(2, bit)) % 2 ? O[bit] : no[bit]))));
    const arith = b.reduce('OR', [sel[0], sel[1], sel[6]]);
    const notInc = b.not(sel[6]);
    let carry = b.reduce('OR', [sel[1], sel[6]]);
    const sum = [];
    for (let i = 0; i < w; i++) {
        const operand = b.gate('XOR', [b.gate('AND', [B[i], notInc]), sel[1]]);
        const half = b.gate('XOR', [A[i], operand]);
        sum.push(b.gate('XOR', [half, carry]));
        carry = b.gate('OR', [b.gate('AND', [A[i], operand]), b.gate('AND', [carry, half])]);
    }
    const result = [];
    for (let i = 0; i < w; i++) {
        result.push(b.reduce('OR', [
            b.gate('AND', [arith, sum[i]]),
            b.gate('AND', [sel[2], b.gate('AND', [A[i], B[i]])]),
            b.gate('AND', [sel[3], b.gate('OR', [A[i], B[i]])]),
            b.gate('AND', [sel[4], b.gate('XOR', [A[i], B[i]])]),
            b.gate('AND', [sel[5], b.not(A[i])]),
            b.gate('AND', [sel[7], A[i]]),
        ]));
    }
    b.busOut('y', result);
    b.nodes.push({id: 'cout', type: 'OUTPUT'});
    b.wire(b.gate('AND', [arith, carry]), 'cout:in');
    b.nodes.push({id: 'z', type: 'OUTPUT'});
    b.wire(b.not(b.reduce('OR', result)), 'z:in');
    return b.done('ALU');
}

/**
 * RAM of 2^aw words of dw bits: reads at once, writes the word at addr on a rising edge of clk while we is 1;
 * every bit starts at 0.
 *
 * @param {number} aw address width
 * @param {number} dw data width
 * @returns {object} definition
 */
function buildRam(aw, dw) {
    const b = new Builder();
    const addr = b.busIn('addr', aw);
    const din = b.busIn('din', dw);
    const we = b.bit('we', 'INPUT');
    const clk = b.bit('clk', 'CLOCK');
    const lines = b.decoder(addr);
    const cells = [];
    lines.forEach((line, i) => {
        const select = b.gate('AND', [line, we]);
        const keep = b.not(select);
        const word = [];
        for (let k = 0; k < dw; k++) {
            const id = 'c' + i + '_' + k;
            b.nodes.push({id, type: 'D_FF', props: {init: 0}});
            b.wire(clk, id + ':CLK');
            const q = id + ':Q';
            b.wire(b.gate('OR', [b.gate('AND', [select, din[k]]), b.gate('AND', [keep, q])]), id + ':D');
            word.push(q);
        }
        cells.push(word);
    });
    const out = [];
    for (let k = 0; k < dw; k++) {
        out.push(b.reduce('OR', lines.map((line, i) => b.gate('AND', [line, cells[i][k]]))));
    }
    b.busOut('dout', out);
    return b.done('RAM');
}

/**
 * ROM of 2^aw words of dw bits with fixed contents (missing words are 0).
 *
 * @param {number} aw address width
 * @param {number} dw data width
 * @param {number[]} contents words
 * @returns {object} definition
 */
function buildRom(aw, dw, contents) {
    const b = new Builder();
    const lines = b.decoder(b.busIn('addr', aw));
    const out = [];
    for (let k = 0; k < dw; k++) {
        const used = lines.filter((_, i) => Math.floor((contents[i] || 0) / Math.pow(2, k)) % 2 === 1);
        if (used.length) {
            out.push(b.reduce('OR', used));
        } else {
            b.nodes.push({id: 'zero' + k, type: 'CONST_0'});
            out.push('zero' + k + ':out');
        }
    }
    b.busOut('dout', out);
    return b.done('ROM');
}

/**
 * Definition of a block, built once per set of properties.
 *
 * @param {object} node ALU, RAM or ROM node with valid properties
 * @returns {object} circuit used as an integrated circuit definition
 */
export function macroDef(node) {
    const {w, aw, dw} = macroParams(node);
    const contents = (node.props && node.props.contents) || [];
    const key = [node.type, w, aw, dw, node.type === 'ROM' ? contents.join(',') : ''].join('|');
    if (!cache.has(key)) {
        let def;
        if (node.type === 'ALU') {
            def = buildAlu(w);
        } else {
            def = node.type === 'RAM' ? buildRam(aw, dw) : buildRom(aw, dw, contents);
        }
        cache.set(key, def);
    }
    return cache.get(key);
}
