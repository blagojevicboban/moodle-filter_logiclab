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
 * Built-in laboratory exercises (the 27 presets of the plan). Titles and descriptions are language
 * strings named preset_<id>_title and preset_<id>_desc.
 *
 * @module     filter_logiclab/ui/presets-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {autoLayout} from './layout-lazy';
import {minimize} from '../engine/analyzer-lazy';
import {toDefinition} from './icdef-lazy';
import {icPins} from '../engine/flatten-lazy';

const inp = (id, label, value = 0) => ({id, type: 'INPUT', label, props: {value}});
const clk = (id, label) => ({id, type: 'CLOCK', label, props: {value: 0}});
const out = (id, label) => ({id, type: 'OUTPUT', label});
const gate = (id, type, inputs) => (inputs ? {id, type, props: {inputs}} : {id, type});
const flop = (id, type, init) => ({id, type, props: init === undefined ? {} : {init}});

/**
 * Build a circuit from compact node and wire lists ("from:pin>to:pin") and lay it out.
 *
 * @param {string} id preset id
 * @param {object[]} nodes nodes without positions
 * @param {string[]} wires wires as "node:pin>node:pin"
 * @returns {object} logiclab-v1 circuit
 */
function build(id, nodes, wires) {
    return autoLayout({
        schema: 'logiclab-v1',
        meta: {preset: id},
        nodes,
        wires: wires.map((spec, i) => {
            const [from, to] = spec.split('>');
            return {id: 'w' + (i + 1), from, to};
        }),
    });
}

/**
 * Wires from one output pin to several input pins.
 *
 * @param {string} from source pin
 * @param {string[]} targets input pins
 * @returns {string[]}
 */
const fan = (from, targets) => targets.map((t) => from + '>' + t);


/**
 * A chain of OR gates (four inputs at most each) that sums a list of sources.
 *
 * @param {string} prefix id prefix of the gates
 * @param {string[]} sources output pin keys to combine
 * @param {object[]} nodes node list to append to
 * @param {string[]} wires wire list to append to
 * @returns {string} output pin key of the sum
 */
function orTree(prefix, sources, nodes, wires) {
    let level = sources.slice();
    let n = 0;
    while (level.length > 1) {
        const next = [];
        for (let i = 0; i < level.length; i += 4) {
            const group = level.slice(i, i + 4);
            if (group.length === 1) {
                next.push(group[0]);
                continue;
            }
            const id = prefix + (n++);
            nodes.push(gate(id, 'OR', group.length > 2 ? group.length : 0));
            group.forEach((src, k) => wires.push(src + '>' + id + ':in' + k));
            next.push(id + ':out');
        }
        level = next;
    }
    return level[0];
}

/** Segments a to g of the digits 0 to 9 on a seven-segment display. */
const DIGITS = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];

/**
 * BCD to seven-segment decoder, minimised with Quine-McCluskey (codes 10 to 15 are don't cares).
 *
 * @returns {object} logiclab-v1 circuit
 */
function bcdToSegments() {
    const nodes = [inp('d3', 'D3'), inp('d2', 'D2'), inp('d1', 'D1'), inp('d0', 'D0')];
    const wires = [];
    ['d3', 'd2', 'd1', 'd0'].forEach((id) => {
        nodes.push(gate('n' + id, 'NOT'));
        wires.push(id + ':out>n' + id + ':in0');
    });
    nodes.push({id: 'seg', type: 'SEVEN_SEG'});
    const terms = new Map();
    'abcdefg'.split('').forEach((segment, s) => {
        const ones = [];
        for (let digit = 0; digit < 10; digit++) {
            if (DIGITS[digit][s] === '1') {
                ones.push(digit);
            }
        }
        const sources = minimize(ones, [10, 11, 12, 13, 14, 15], 4).map((implicant) => {
            if (!terms.has(implicant)) {
                const literals = [];
                [...implicant].forEach((c, i) => {
                    if (c !== '-') {
                        literals.push((c === '1' ? 'd' : 'nd') + (3 - i) + ':out');
                    }
                });
                if (literals.length === 1) {
                    terms.set(implicant, literals[0]);
                } else {
                    const id = 'and' + terms.size;
                    nodes.push(gate(id, 'AND', literals.length > 2 ? literals.length : 0));
                    literals.forEach((src, k) => wires.push(src + '>' + id + ':in' + k));
                    terms.set(implicant, id + ':out');
                }
            }
            return terms.get(implicant);
        });
        wires.push(orTree('or' + segment, sources, nodes, wires) + '>seg:' + segment);
    });
    return build('p15_bcd_7seg', nodes, wires);
}

/**
 * N-bit ripple-carry adder from full adders.
 *
 * @param {string} id preset id
 * @param {number} bits number of bits
 * @returns {object} logiclab-v1 circuit
 */
function rippleAdder(id, bits) {
    const nodes = [];
    const wires = [];
    for (let i = 0; i < bits; i++) {
        nodes.push(inp('a' + i, 'A' + i));
    }
    for (let i = 0; i < bits; i++) {
        nodes.push(inp('b' + i, 'B' + i));
    }
    nodes.push(inp('cin', 'Cin'));
    let carry = 'cin:out';
    for (let i = 0; i < bits; i++) {
        nodes.push(gate('x' + i, 'XOR'), gate('s' + i, 'XOR'), gate('g' + i, 'AND'), gate('p' + i, 'AND'), gate('c' + i, 'OR'));
        wires.push('a' + i + ':out>x' + i + ':in0', 'b' + i + ':out>x' + i + ':in1', 'x' + i + ':out>s' + i + ':in0',
            carry + '>s' + i + ':in1', 'a' + i + ':out>g' + i + ':in0', 'b' + i + ':out>g' + i + ':in1',
            'x' + i + ':out>p' + i + ':in0', carry + '>p' + i + ':in1',
            'g' + i + ':out>c' + i + ':in0', 'p' + i + ':out>c' + i + ':in1');
        carry = 'c' + i + ':out';
    }
    nodes.push(out('cout', 'Cout'));
    wires.push(carry + '>cout:in');
    for (let i = bits - 1; i >= 0; i--) {
        nodes.push(out('o' + i, 'S' + i));
        wires.push('s' + i + ':out>o' + i + ':in');
    }
    return build(id, nodes, wires);
}

/* eslint-disable max-len */
const BUILDERS = {
    'p01_basic_gates': () => build('p01_basic_gates',
        [inp('a', 'A'), inp('b', 'B'), gate('g_and', 'AND'), gate('g_or', 'OR'), gate('g_not', 'NOT'),
            out('y_and', 'A AND B'), out('y_or', 'A OR B'), out('y_not', 'NOT A')],
        [...fan('a:out', ['g_and:in0', 'g_or:in0', 'g_not:in0']), ...fan('b:out', ['g_and:in1', 'g_or:in1']),
            'g_and:out>y_and:in', 'g_or:out>y_or:in', 'g_not:out>y_not:in']),
    'p02_xor_xnor': () => build('p02_xor_xnor',
        [inp('a', 'A'), inp('b', 'B'), gate('g_xor', 'XOR'), gate('g_xnor', 'XNOR'), out('y_xor', 'A XOR B'),
            out('y_xnor', 'A XNOR B')],
        [...fan('a:out', ['g_xor:in0', 'g_xnor:in0']), ...fan('b:out', ['g_xor:in1', 'g_xnor:in1']),
            'g_xor:out>y_xor:in', 'g_xnor:out>y_xnor:in']),
    'p03_de_morgan': () => build('p03_de_morgan',
        [inp('a', 'A'), inp('b', 'B'), gate('nand', 'NAND'), gate('na', 'NOT'), gate('nb', 'NOT'), gate('or', 'OR'),
            gate('nor', 'NOR'), gate('and', 'AND'), out('y1', 'NAND'), out('y2', 'NOT A OR NOT B'), out('y3', 'NOR'),
            out('y4', 'NOT A AND NOT B')],
        [...fan('a:out', ['nand:in0', 'na:in0', 'nor:in0']), ...fan('b:out', ['nand:in1', 'nb:in0', 'nor:in1']),
            'na:out>or:in0', 'nb:out>or:in1', 'na:out>and:in0', 'nb:out>and:in1',
            'nand:out>y1:in', 'or:out>y2:in', 'nor:out>y3:in', 'and:out>y4:in']),
    'p04_nand_universal': () => build('p04_nand_universal',
        [inp('a', 'A'), inp('b', 'B'), gate('not', 'NAND'), gate('n1', 'NAND'), gate('and', 'NAND'), gate('o1', 'NAND'),
            gate('o2', 'NAND'), gate('or', 'NAND'), out('y_not', 'NOT A'), out('y_and', 'A AND B'), out('y_or', 'A OR B')],
        [...fan('a:out', ['not:in0', 'not:in1', 'n1:in0', 'o1:in0', 'o1:in1']), ...fan('b:out', ['n1:in1', 'o2:in0', 'o2:in1']),
            'n1:out>and:in0', 'n1:out>and:in1', 'o1:out>or:in0', 'o2:out>or:in1',
            'not:out>y_not:in', 'and:out>y_and:in', 'or:out>y_or:in']),
    'p05_nor_universal': () => build('p05_nor_universal',
        [inp('a', 'A'), inp('b', 'B'), gate('not', 'NOR'), gate('n1', 'NOR'), gate('or', 'NOR'), gate('a1', 'NOR'),
            gate('a2', 'NOR'), gate('and', 'NOR'), out('y_not', 'NOT A'), out('y_or', 'A OR B'), out('y_and', 'A AND B')],
        [...fan('a:out', ['not:in0', 'not:in1', 'n1:in0', 'a1:in0', 'a1:in1']), ...fan('b:out', ['n1:in1', 'a2:in0', 'a2:in1']),
            'n1:out>or:in0', 'n1:out>or:in1', 'a1:out>and:in0', 'a2:out>and:in1',
            'not:out>y_not:in', 'or:out>y_or:in', 'and:out>y_and:in']),
    'p06_minimisation': () => build('p06_minimisation',
        [inp('a', 'A'), inp('b', 'B'), inp('c', 'C'), gate('na', 'NOT'), gate('nb', 'NOT'),
            gate('m1', 'AND', 3), gate('m3', 'AND', 3), gate('m5', 'AND', 3), gate('m7', 'AND', 3), gate('sum', 'OR', 4),
            out('y_full', 'Y (four terms)'), out('y_min', 'Y (minimised)')],
        [...fan('a:out', ['na:in0', 'm5:in0', 'm7:in0']), ...fan('b:out', ['nb:in0', 'm3:in1', 'm7:in1']),
            ...fan('c:out', ['m1:in2', 'm3:in2', 'm5:in2', 'm7:in2']),
            'na:out>m1:in0', 'nb:out>m1:in1', 'na:out>m3:in0', 'nb:out>m5:in1',
            'm1:out>sum:in0', 'm3:out>sum:in1', 'm5:out>sum:in2', 'm7:out>sum:in3', 'sum:out>y_full:in',
            'c:out>y_min:in']),
    'p07_half_adder': () => build('p07_half_adder',
        [inp('a', 'A'), inp('b', 'B'), gate('x', 'XOR'), gate('c', 'AND'), out('s', 'S'), out('cout', 'C')],
        [...fan('a:out', ['x:in0', 'c:in0']), ...fan('b:out', ['x:in1', 'c:in1']), 'x:out>s:in', 'c:out>cout:in']),
    'p08_full_adder': () => build('p08_full_adder',
        [inp('a', 'A'), inp('b', 'B'), inp('cin', 'Cin'), gate('x1', 'XOR'), gate('x2', 'XOR'), gate('a1', 'AND'),
            gate('a2', 'AND'), gate('o1', 'OR'), out('s', 'S'), out('cout', 'Cout')],
        [...fan('a:out', ['x1:in0', 'a1:in0']), ...fan('b:out', ['x1:in1', 'a1:in1']),
            ...fan('x1:out', ['x2:in0', 'a2:in0']), ...fan('cin:out', ['x2:in1', 'a2:in1']),
            'a1:out>o1:in0', 'a2:out>o1:in1', 'x2:out>s:in', 'o1:out>cout:in']),
    'p12_mux_2to1': () => build('p12_mux_2to1',
        [inp('a', 'A'), inp('b', 'B', 1), inp('s', 'S'), gate('ns', 'NOT'), gate('a1', 'AND'), gate('a2', 'AND'),
            gate('o', 'OR'), out('y', 'Y')],
        [...fan('s:out', ['ns:in0', 'a2:in1']), 'a:out>a1:in0', 'ns:out>a1:in1', 'b:out>a2:in0',
            'a1:out>o:in0', 'a2:out>o:in1', 'o:out>y:in']),
    'p17_sr_latch': () => build('p17_sr_latch',
        [inp('s', 'S'), inp('r', 'R'), gate('n1', 'NOR'), gate('n2', 'NOR'), out('q', 'Q'), out('qn', 'Q̅'),
            inp('sn', 'S̅', 1), inp('rn', 'R̅', 1), gate('d1', 'NAND'), gate('d2', 'NAND'), out('q2', 'Q'),
            out('qn2', 'Q̅')],
        ['r:out>n1:in0', 'n2:out>n1:in1', 's:out>n2:in0', 'n1:out>n2:in1', 'n1:out>q:in', 'n2:out>qn:in',
            'sn:out>d1:in0', 'd2:out>d1:in1', 'rn:out>d2:in0', 'd1:out>d2:in1', 'd1:out>q2:in', 'd2:out>qn2:in']),
    'p18_d_flip_flop': () => build('p18_d_flip_flop',
        [inp('d', 'D'), clk('clk', 'CLK'), flop('ff', 'D_FF'), out('q', 'Q'), out('qn', 'Q̅')],
        ['d:out>ff:D', 'clk:out>ff:CLK', 'ff:Q>q:in', 'ff:QN>qn:in']),
    'p22_shift_register': () => build('p22_shift_register',
        [inp('sin', 'SIN'), clk('clk', 'CLK'), flop('f0', 'D_FF', 0), flop('f1', 'D_FF', 0), flop('f2', 'D_FF', 0),
            flop('f3', 'D_FF', 0), out('q0', 'Q0'), out('q1', 'Q1'), out('q2', 'Q2'), out('q3', 'Q3')],
        ['sin:out>f0:D', 'f0:Q>f1:D', 'f1:Q>f2:D', 'f2:Q>f3:D',
            ...fan('clk:out', ['f0:CLK', 'f1:CLK', 'f2:CLK', 'f3:CLK']),
            'f0:Q>q0:in', 'f1:Q>q1:in', 'f2:Q>q2:in', 'f3:Q>q3:in']),

    'p09_adder_2bit': () => build('p09_adder_2bit',
        [inp('a1', 'A1'), inp('a0', 'A0'), inp('b1', 'B1'), inp('b0', 'B0'), gate('x0', 'XOR'), gate('c0', 'AND'), gate('x1', 'XOR'),
            gate('s1g', 'XOR'), gate('g1', 'AND'), gate('p1', 'AND'), gate('c1', 'OR'), out('cout', 'Cout'), out('s1', 'S1'),
            out('s0', 'S0')],
        ['a0:out>x0:in0', 'b0:out>x0:in1', 'a0:out>c0:in0', 'b0:out>c0:in1', 'a1:out>x1:in0', 'b1:out>x1:in1',
            'x1:out>s1g:in0', 'c0:out>s1g:in1', 'a1:out>g1:in0', 'b1:out>g1:in1', 'x1:out>p1:in0', 'c0:out>p1:in1',
            'g1:out>c1:in0', 'p1:out>c1:in1', 'c1:out>cout:in', 's1g:out>s1:in', 'x0:out>s0:in']),
    'p10_adder_4bit': () => rippleAdder('p10_adder_4bit', 4),
    'p11_comparator_2bit': () => build('p11_comparator_2bit',
        [inp('a1', 'A1'), inp('a0', 'A0'), inp('b1', 'B1'), inp('b0', 'B0'), gate('eq1', 'XNOR'), gate('eq0', 'XNOR'),
            gate('nb1', 'NOT'), gate('nb0', 'NOT'), gate('na1', 'NOT'), gate('na0', 'NOT'), gate('gt1', 'AND'), gate('gt0', 'AND', 3),
            gate('gt', 'OR'), gate('lt1', 'AND'), gate('lt0', 'AND', 3), gate('lt', 'OR'), gate('eq', 'AND'),
            out('ogt', 'A > B'), out('oeq', 'A = B'), out('olt', 'A < B')],
        ['a1:out>eq1:in0', 'b1:out>eq1:in1', 'a0:out>eq0:in0', 'b0:out>eq0:in1', 'b1:out>nb1:in0', 'b0:out>nb0:in0',
            'a1:out>na1:in0', 'a0:out>na0:in0', 'a1:out>gt1:in0', 'nb1:out>gt1:in1', 'eq1:out>gt0:in0', 'a0:out>gt0:in1',
            'nb0:out>gt0:in2', 'gt1:out>gt:in0', 'gt0:out>gt:in1', 'na1:out>lt1:in0', 'b1:out>lt1:in1', 'eq1:out>lt0:in0',
            'na0:out>lt0:in1', 'b0:out>lt0:in2', 'lt1:out>lt:in0', 'lt0:out>lt:in1', 'eq1:out>eq:in0', 'eq0:out>eq:in1',
            'gt:out>ogt:in', 'eq:out>oeq:in', 'lt:out>olt:in']),
    'p13_mux_4to1': () => build('p13_mux_4to1',
        [inp('d0', 'D0'), inp('d1', 'D1', 1), inp('d2', 'D2'), inp('d3', 'D3', 1), inp('s1', 'S1'), inp('s0', 'S0'),
            gate('ns1', 'NOT'), gate('ns0', 'NOT'), gate('t0', 'AND', 3), gate('t1', 'AND', 3), gate('t2', 'AND', 3), gate('t3', 'AND', 3),
            gate('y', 'OR', 4), out('oy', 'Y')],
        ['s1:out>ns1:in0', 's0:out>ns0:in0', 'd0:out>t0:in0', 'ns1:out>t0:in1', 'ns0:out>t0:in2', 'd1:out>t1:in0', 'ns1:out>t1:in1',
            's0:out>t1:in2', 'd2:out>t2:in0', 's1:out>t2:in1', 'ns0:out>t2:in2', 'd3:out>t3:in0', 's1:out>t3:in1', 's0:out>t3:in2',
            't0:out>y:in0', 't1:out>y:in1', 't2:out>y:in2', 't3:out>y:in3', 'y:out>oy:in']),
    'p14_decoder_2to4': () => build('p14_decoder_2to4',
        [inp('a1', 'A1'), inp('a0', 'A0'), inp('en', 'EN', 1), gate('na1', 'NOT'), gate('na0', 'NOT'), gate('d0', 'AND', 3),
            gate('d1', 'AND', 3), gate('d2', 'AND', 3), gate('d3', 'AND', 3), out('y0', 'Y0'), out('y1', 'Y1'), out('y2', 'Y2'),
            out('y3', 'Y3')],
        ['a1:out>na1:in0', 'a0:out>na0:in0', 'en:out>d0:in0', 'na1:out>d0:in1', 'na0:out>d0:in2', 'en:out>d1:in0', 'na1:out>d1:in1',
            'a0:out>d1:in2', 'en:out>d2:in0', 'a1:out>d2:in1', 'na0:out>d2:in2', 'en:out>d3:in0', 'a1:out>d3:in1', 'a0:out>d3:in2',
            'd0:out>y0:in', 'd1:out>y1:in', 'd2:out>y2:in', 'd3:out>y3:in']),
    'p15_bcd_7seg': () => bcdToSegments(),
    'p16_majority': () => build('p16_majority',
        [inp('a', 'A'), inp('b', 'B'), inp('c', 'C'), gate('ab', 'AND'), gate('bc', 'AND'), gate('ac', 'AND'), gate('m', 'OR', 3),
            out('y', 'Y')],
        ['a:out>ab:in0', 'b:out>ab:in1', 'b:out>bc:in0', 'c:out>bc:in1', 'a:out>ac:in0', 'c:out>ac:in1', 'ab:out>m:in0',
            'bc:out>m:in1', 'ac:out>m:in2', 'm:out>y:in']),
    'p19_jk_flip_flop': () => build('p19_jk_flip_flop',
        [inp('j', 'J'), inp('k', 'K'), clk('clk', 'CLK'), flop('ff', 'JK_FF', 0), out('q', 'Q'), out('qn', 'Q\u0305')],
        ['j:out>ff:J', 'k:out>ff:K', 'clk:out>ff:CLK', 'ff:Q>q:in', 'ff:QN>qn:in']),
    'p20_ripple_counter_2bit': () => build('p20_ripple_counter_2bit',
        [clk('clk', 'CLK'), flop('f0', 'D_FF', 0), flop('f1', 'D_FF', 0), out('q1', 'Q1'), out('q0', 'Q0')],
        ['f0:QN>f0:D', 'clk:out>f0:CLK', 'f1:QN>f1:D', 'f0:QN>f1:CLK', 'f1:Q>q1:in', 'f0:Q>q0:in']),
    'p21_sync_counter_3bit': () => build('p21_sync_counter_3bit',
        [clk('clk', 'CLK'), flop('f0', 'D_FF', 0), flop('f1', 'D_FF', 0), flop('f2', 'D_FF', 0), gate('n0', 'NOT'), gate('x1', 'XOR'),
            gate('c1', 'AND'), gate('x2', 'XOR'), out('q2', 'Q2'), out('q1', 'Q1'), out('q0', 'Q0')],
        ['f0:Q>n0:in0', 'n0:out>f0:D', 'f1:Q>x1:in0', 'f0:Q>x1:in1', 'x1:out>f1:D', 'f1:Q>c1:in0', 'f0:Q>c1:in1', 'f2:Q>x2:in0',
            'c1:out>x2:in1', 'x2:out>f2:D', ...fan('clk:out', ['f0:CLK', 'f1:CLK', 'f2:CLK']), 'f2:Q>q2:in', 'f1:Q>q1:in', 'f0:Q>q0:in']),
    'p23_code_lock': () => build('p23_code_lock',
        [inp('b3', 'B3'), inp('b2', 'B2'), inp('b1', 'B1'), inp('b0', 'B0'), {id: 'k3', type: 'CONST_1'}, {id: 'k2', type: 'CONST_0'},
            {id: 'k1', type: 'CONST_1'}, {id: 'k0', type: 'CONST_0'}, gate('e3', 'XNOR'), gate('e2', 'XNOR'), gate('e1', 'XNOR'),
            gate('e0', 'XNOR'), gate('all', 'AND', 4), out('open', 'OPEN')],
        ['b3:out>e3:in0', 'k3:out>e3:in1', 'b2:out>e2:in0', 'k2:out>e2:in1', 'b1:out>e1:in0', 'k1:out>e1:in1', 'b0:out>e0:in0',
            'k0:out>e0:in1', 'e3:out>all:in0', 'e2:out>all:in1', 'e1:out>all:in2', 'e0:out>all:in3', 'all:out>open:in']),
    'p24_traffic_light': () => build('p24_traffic_light',
        [clk('clk', 'CLK'), flop('f0', 'D_FF', 0), flop('f1', 'D_FF', 0), gate('n0', 'NOT'), gate('x1', 'XOR'), gate('g', 'NOR'),
            out('r', 'R'), out('y', 'Y'), out('green', 'G')],
        ['f0:Q>n0:in0', 'n0:out>f0:D', 'f1:Q>x1:in0', 'f0:Q>x1:in1', 'x1:out>f1:D', ...fan('clk:out', ['f0:CLK', 'f1:CLK']),
            'f1:Q>g:in0', 'f0:Q>g:in1', 'f1:Q>r:in', 'f0:Q>y:in', 'g:out>green:in']),
    'p25_alarm': () => build('p25_alarm',
        [inp('arm', 'ARM', 1), inp('door', 'DOOR'), inp('window', 'WINDOW'), inp('reset', 'RESET', 1), gate('or1', 'OR'), gate('and1', 'AND'),
            gate('n1', 'NOR'), gate('n2', 'NOR'), out('alarm', 'ALARM')],
        ['door:out>or1:in0', 'window:out>or1:in1', 'arm:out>and1:in0', 'or1:out>and1:in1', 'reset:out>n1:in0', 'n2:out>n1:in1',
            'and1:out>n2:in0', 'n1:out>n2:in1', 'n1:out>alarm:in']),
    'p26_fix_full_adder': () => build('p26_fix_full_adder',
        [inp('a', 'A'), inp('b', 'B'), inp('cin', 'Cin'), gate('x1', 'XOR'), gate('x2', 'OR'), gate('a1', 'AND'), gate('a2', 'AND'),
            gate('o1', 'AND'), out('s', 'S'), out('cout', 'Cout')],
        [...fan('a:out', ['x1:in0', 'a1:in0']), ...fan('b:out', ['x1:in1', 'a1:in1']), ...fan('x1:out', ['x2:in0', 'a2:in0']),
            ...fan('cin:out', ['x2:in1', 'a2:in1']), 'a1:out>o1:in0', 'a2:out>o1:in1', 'x2:out>s:in', 'o1:out>cout:in']),
    'p27_fix_counter': () => build('p27_fix_counter',
        [clk('clk', 'CLK'), flop('f0', 'D_FF', 0), flop('f1', 'D_FF', 0), out('q1', 'Q1'), out('q0', 'Q0')],
        ['f0:QN>f0:D', 'clk:out>f0:CLK', 'f1:QN>f1:D', 'f0:Q>f1:CLK', 'f1:Q>q1:in', 'f0:Q>q0:in']),
    'p28_tristate_bus': () => build('p28_tristate_bus',
        [inp('a', 'A', 1), inp('ea', 'EA', 1), inp('b', 'B', 0), inp('eb', 'EB', 0), {id: 't1', type: 'TRISTATE'},
            {id: 't2', type: 'TRISTATE'}, {id: 'bus', type: 'JUNCTION', props: {inputs: 2}}, out('y', 'BUS')],
        ['a:out>t1:in', 'ea:out>t1:en', 'b:out>t2:in', 'eb:out>t2:en', 't1:out>bus:in0', 't2:out>bus:in1', 'bus:out>y:in']),
    'p29_ic_full_adder': () => {
        const half = toDefinition(BUILDERS.p07_half_adder());
        return withIcs(build('p29_ic_full_adder',
            [inp('a', 'A'), inp('b', 'B'), inp('cin', 'Cin'), instance('ha1', 'halfAdder', half), instance('ha2', 'halfAdder', half),
                gate('or1', 'OR'), out('s', 'S'), out('cout', 'Cout')],
            ['a:out>ha1:a', 'b:out>ha1:b', 'ha1:s>ha2:a', 'cin:out>ha2:b', 'ha1:cout>or1:in0', 'ha2:cout>or1:in1', 'ha2:s>s:in',
                'or1:out>cout:in']), {halfAdder: half});
    },
    'p31_alu': () => build('p31_alu',
        [busIn('a', 'A', 4, 5), busIn('b', 'B', 4, 3), busIn('op', 'OP', 3, 0), {id: 'alu', type: 'ALU', props: {width: 4}},
            busOut('y', 'Y', 4), out('cout', 'Cout'), out('zero', 'Zero')],
        ['a:out>alu:a', 'b:out>alu:b', 'op:out>alu:op', 'alu:y>y:in', 'alu:cout>cout:in', 'alu:z>zero:in']),
    'p32_ram': () => build('p32_ram',
        [busIn('addr', 'ADDR', 2, 0), busIn('din', 'DIN', 4, 9), inp('we', 'WE', 1), clk('clk', 'CLK'),
            {id: 'ram', type: 'RAM', props: {addrWidth: 2, dataWidth: 4}}, busOut('dout', 'DOUT', 4)],
        ['addr:out>ram:addr', 'din:out>ram:din', 'we:out>ram:we', 'clk:out>ram:clk', 'ram:dout>dout:in']),
    'p33_rom_display': () => build('p33_rom_display',
        [busIn('d', 'D', 4, 3), {id: 'rom', type: 'ROM', props: {addrWidth: 4, dataWidth: 7,
            contents: [63, 6, 91, 79, 102, 109, 125, 7, 127, 111]}}, bus('sp', 'SPLITTER', 7), {id: 'seg', type: 'SEVEN_SEG'}],
        ['d:out>rom:addr', 'rom:dout>sp:in', 'sp:b0>seg:a', 'sp:b1>seg:b', 'sp:b2>seg:c', 'sp:b3>seg:d', 'sp:b4>seg:e', 'sp:b5>seg:f',
            'sp:b6>seg:g']),
    'p30_bus_inverter': () => build('p30_bus_inverter',
        [busIn('bi', 'D', 4, 5), bus('sp', 'SPLITTER', 4), gate('n0', 'NOT'), gate('n1', 'NOT'), gate('n2', 'NOT'), gate('n3', 'NOT'),
            bus('mg', 'MERGER', 4), busOut('bo', 'Q', 4)],
        ['bi:out>sp:in', 'sp:b0>n0:in0', 'sp:b1>n1:in0', 'sp:b2>n2:in0', 'sp:b3>n3:in0', 'n0:out>mg:b0', 'n1:out>mg:b1',
            'n2:out>mg:b2', 'n3:out>mg:b3', 'mg:out>bo:in']),
    'p34_dc_ohms_law': () => buildDc('p34_dc_ohms_law', [
        {id: 'v1', type: 'DC_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 5}},
        {id: 'am1', type: 'DC_AMMETER', label: 'A1', x: 160, y: 40},
        {id: 'r1', type: 'DC_RESISTOR', label: 'R1', x: 280, y: 40, props: {resistance: 1000}},
        {id: 'vm1', type: 'DC_VOLTMETER', label: 'VM1', x: 290, y: 140},
        {id: 'gnd', type: 'DC_GROUND', x: 180, y: 200},
    ], ['v1:p>am1:p', 'am1:n>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd', 'r1:a>vm1:p', 'r1:b>vm1:n']),
    'p35_dc_voltage_divider': () => buildDc('p35_dc_voltage_divider', [
        {id: 'v1', type: 'DC_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 10}},
        {id: 'r1', type: 'DC_RESISTOR', label: 'R1', x: 160, y: 40, props: {resistance: 1000}},
        {id: 'r2', type: 'DC_RESISTOR', label: 'R2', x: 300, y: 40, props: {resistance: 3000}},
        {id: 'vm1', type: 'DC_VOLTMETER', label: 'Vout', x: 310, y: 140},
        {id: 'gnd', type: 'DC_GROUND', x: 180, y: 200},
    ], ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>v1:n', 'v1:n>gnd:gnd', 'r2:a>vm1:p', 'r2:b>vm1:n']),
    'p36_dc_parallel_kcl': () => buildDc('p36_dc_parallel_kcl', [
        {id: 'v1', type: 'DC_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 12}},
        {id: 'am0', type: 'DC_AMMETER', label: 'Itot', x: 140, y: 40},
        {id: 'r1', type: 'DC_RESISTOR', label: 'R1', x: 260, y: 40, props: {resistance: 600}},
        {id: 'am1', type: 'DC_AMMETER', label: 'I1', x: 380, y: 40},
        {id: 'r2', type: 'DC_RESISTOR', label: 'R2', x: 260, y: 160, props: {resistance: 300}},
        {id: 'am2', type: 'DC_AMMETER', label: 'I2', x: 380, y: 160},
        {id: 'gnd', type: 'DC_GROUND', x: 100, y: 220},
    ], ['v1:p>am0:p', 'am0:n>r1:a', 'am0:n>r2:a', 'r1:b>am1:p', 'r2:b>am2:p', 'am1:n>v1:n', 'am2:n>v1:n', 'v1:n>gnd:gnd']),
    'p37_dc_led_switch': () => buildDc('p37_dc_led_switch', [
        {id: 'v1', type: 'DC_SOURCE', label: 'V1', x: 40, y: 120, props: {voltage: 5}},
        {id: 's1', type: 'DC_SWITCH', label: 'S1', x: 140, y: 40, props: {closed: 1}},
        {id: 'r1', type: 'DC_RESISTOR', label: 'R1', x: 260, y: 40, props: {resistance: 150}},
        {id: 'd1', type: 'DC_LED', label: 'LED1', x: 380, y: 40, props: {vf: 2, rOn: 20, maxCurrent: 0.03}},
        {id: 'am1', type: 'DC_AMMETER', label: 'I', x: 380, y: 140},
        {id: 'gnd', type: 'DC_GROUND', x: 200, y: 200},
    ], ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>d1:a', 'd1:k>am1:p', 'am1:n>v1:n', 'v1:n>gnd:gnd']),
};
/* eslint-enable max-len */

/**
 * Build a LogicLab DC mode preset with explicit positions.
 *
 * @param {string} id preset id
 * @param {object[]} nodes positioned DC nodes
 * @param {string[]} wires wires as "node:pin>node:pin"
 * @returns {object} logiclab-v1 DC circuit
 */
function buildDc(id, nodes, wires) {
    return {
        schema: 'logiclab-v1',
        meta: {preset: id, mode: 'dc'},
        nodes,
        wires: wires.map((spec, i) => {
            const [from, to] = spec.split('>');
            return {id: 'w' + (i + 1), from, to};
        }),
    };
}

/**
 * Add integrated circuit definitions to a preset.
 *
 * @param {object} circuit preset circuit
 * @param {Object<string, object>} ics definitions by key
 * @returns {object} the same circuit
 */
function withIcs(circuit, ics) {
    circuit.ics = ics;
    return circuit;
}

/**
 * A SUBCIRCUIT node for a definition.
 *
 * @param {string} id node id
 * @param {string} key key of the definition
 * @param {object} def definition
 * @returns {object}
 */
const instance = (id, key, def) => ({id, type: 'SUBCIRCUIT', props: {ic: key, pins: icPins(def)}});
const busIn = (id, label, width, value) => ({id, type: 'BUS_INPUT', label, props: {width, value}});
const busOut = (id, label, width) => ({id, type: 'BUS_OUTPUT', label, props: {width}});
const bus = (id, type, width) => ({id, type, props: {width}});

/** Presets in menu order, with the teaching unit they belong to (a language string group_<group>). */
export const PRESETS = [
    {id: 'p01_basic_gates', group: 'basic'},
    {id: 'p02_xor_xnor', group: 'basic'},
    {id: 'p03_de_morgan', group: 'basic'},
    {id: 'p04_nand_universal', group: 'basic'},
    {id: 'p05_nor_universal', group: 'basic'},
    {id: 'p06_minimisation', group: 'basic'},
    {id: 'p07_half_adder', group: 'arith'},
    {id: 'p08_full_adder', group: 'arith'},
    {id: 'p09_adder_2bit', group: 'arith'},
    {id: 'p10_adder_4bit', group: 'arith'},
    {id: 'p11_comparator_2bit', group: 'arith'},
    {id: 'p12_mux_2to1', group: 'msi'},
    {id: 'p13_mux_4to1', group: 'msi'},
    {id: 'p14_decoder_2to4', group: 'msi'},
    {id: 'p15_bcd_7seg', group: 'msi'},
    {id: 'p16_majority', group: 'msi'},
    {id: 'p17_sr_latch', group: 'seq'},
    {id: 'p18_d_flip_flop', group: 'seq'},
    {id: 'p19_jk_flip_flop', group: 'seq'},
    {id: 'p20_ripple_counter_2bit', group: 'seq'},
    {id: 'p21_sync_counter_3bit', group: 'seq'},
    {id: 'p22_shift_register', group: 'seq'},
    {id: 'p23_code_lock', group: 'project'},
    {id: 'p24_traffic_light', group: 'project'},
    {id: 'p25_alarm', group: 'project'},
    {id: 'p26_fix_full_adder', group: 'debug'},
    {id: 'p27_fix_counter', group: 'debug'},
    {id: 'p28_tristate_bus', group: 'msi'},
    {id: 'p29_ic_full_adder', group: 'msi'},
    {id: 'p30_bus_inverter', group: 'msi'},
    {id: 'p31_alu', group: 'msi'},
    {id: 'p32_ram', group: 'seq'},
    {id: 'p33_rom_display', group: 'msi'},
    {id: 'p34_dc_ohms_law', group: 'dc'},
    {id: 'p35_dc_voltage_divider', group: 'dc'},
    {id: 'p36_dc_parallel_kcl', group: 'dc'},
    {id: 'p37_dc_led_switch', group: 'dc'},
];

/**
 * Circuit of a preset.
 *
 * @param {string} id preset id
 * @returns {object|null} logiclab-v1 circuit, or null for an unknown id
 */
export function getPreset(id) {
    return BUILDERS[id] ? BUILDERS[id]() : null;
}
