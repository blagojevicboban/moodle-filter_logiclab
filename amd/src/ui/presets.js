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
 * Built-in laboratory exercises (the first twelve presets of the plan). Titles and descriptions are language
 * strings named preset_<id>_title and preset_<id>_desc.
 *
 * @module     filter_logiclab/ui/presets
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {autoLayout} from './layout';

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
};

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
    {id: 'p12_mux_2to1', group: 'msi'},
    {id: 'p17_sr_latch', group: 'seq'},
    {id: 'p18_d_flip_flop', group: 'seq'},
    {id: 'p22_shift_register', group: 'seq'},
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
