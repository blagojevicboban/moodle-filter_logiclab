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
 * Regenerates tests/fixtures/golden/*.json: node tests/golden/build-corpus.mjs tests/fixtures/golden
 * The expected values are typed by hand in this file, never produced by an engine. After a change copy the
 * directory to moodle-qtype_logiclab/tests/fixtures/ as well.
 *
 * @module     filter_logiclab/tests/golden/build-corpus
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import fs from 'node:fs';
const OUT = process.argv[2];
let counter = 0;
const files = [];

const IN = (id, value = 0) => ({id, type: 'INPUT', label: id.toUpperCase(), props: {value}});
const OUTN = (id) => ({id, type: 'OUTPUT', label: id.toUpperCase()});
const G = (id, type, inputs, extra = {}) => ({id, type, props: {...(inputs ? {inputs} : {}), ...extra}});
const circuit = (title, nodes, wires) => ({
    schema: 'logiclab-v1', meta: {title}, nodes,
    wires: wires.map((s, i) => { const [from, to] = s.split('>'); return {id: 'w' + (i + 1), from, to}; }),
});
const strBit = (c) => (c === 'X' || c === 'Z' ? c : Number(c));
// "01:10" -> input bits for ids, output bits for outs; trailing "!" marks oscillation.
const rows = (ins, outs, list) => list.map((s) => {
    const osc = s.endsWith('!');
    const [i, o] = s.replace('!', '').split(':');
    const row = {in: {}, out: {}, osc};
    ins.forEach((id, k) => { row.in[id] = strBit(i[k]); });
    outs.forEach((id, k) => { row.out[id] = strBit(o[k]); });
    return row;
});
const st = (set, clock, outIds, outStr, osc = false) => ({
    run: {set, clock},
    exp: {out: Object.fromEntries(outIds.map((id, k) => [id, strBit(outStr[k])])), osc},
});
const add = (name, description, circ, run, expected) => {
    counter++;
    const fname = String(counter).padStart(2, '0') + '-' + name + '.json';
    files.push([fname, {name, description, circuit: circ, run, expected}]);
};
const table = (name, desc, circ, ins, outs, list) =>
    add(name, desc, circ, {type: 'truth_table', inputs: ins, outputs: outs}, {rows: rows(ins, outs, list)});
const seq = (name, desc, circ, clock, outs, steps) =>
    add(name, desc, circ, {type: 'sequence', clock, outputs: outs, steps: steps.map((s) => s.run)},
        {steps: steps.map((s) => s.exp)});
const analysis = (name, desc, circ, gates, depth, floating) =>
    add(name, desc, circ, {type: 'analysis'}, {valid: true, gates, depth, floating});
const invalid = (name, desc, circ, error) => add(name, desc, circ, {type: 'validate'}, {valid: false, error});
const QQ = ['q', 'qn'];
// Boolean expression cases: rows "01:10" are variable bits and output bits; errors are listed by code.
const expr = (name, desc, text, vars, outs, list) => add(name, desc, null, {type: 'expr', text, vars},
    {rows: list.map((s) => {
        const [i, o] = s.split(':');
        const row = {in: {}, out: {}};
        vars.forEach((v, k) => { row.in[v] = Number(i[k]); });
        outs.forEach((v, k) => { row.out[v] = Number(o[k]); });
        return row;
    })});
const exprError = (name, desc, text, vars, error) => add(name, desc, null, {type: 'expr', text, vars}, {error});

// basic gates
const basic = circuit('Basic gates', [IN('a'), IN('b'),
    G('g_and', 'AND'), G('g_or', 'OR'), G('g_nand', 'NAND'), G('g_nor', 'NOR'), G('g_xor', 'XOR'), G('g_xnor', 'XNOR'),
    ...['and', 'or', 'nand', 'nor', 'xor', 'xnor'].map((n) => OUTN('o_' + n))],
['and', 'or', 'nand', 'nor', 'xor', 'xnor'].flatMap((n) => [`a:out>g_${n}:in0`, `b:out>g_${n}:in1`, `g_${n}:out>o_${n}:in`]));
const basicOuts = ['o_and', 'o_or', 'o_nand', 'o_nor', 'o_xor', 'o_xnor'];
table('basic-gates', 'Two-input gates, all four rows', basic, ['a', 'b'], basicOuts,
    ['00:001101', '01:011010', '10:011010', '11:110001']);
analysis('basic-gates-analysis', 'Six gates in parallel, depth 1', basic, 6, 1, []);

table('not-buffer', 'NOT and BUFFER', circuit('Not and buffer', [IN('a'), G('n', 'NOT'), G('b', 'BUFFER'), OUTN('o_not'), OUTN('o_buf')],
    ['a:out>n:in0', 'a:out>b:in0', 'n:out>o_not:in', 'b:out>o_buf:in']), ['a'], ['o_not', 'o_buf'], ['0:10', '1:01']);

const half = circuit('Half adder', [IN('a'), IN('b'), G('x', 'XOR'), G('c', 'AND'), OUTN('s'), OUTN('cout')],
    ['a:out>x:in0', 'b:out>x:in1', 'a:out>c:in0', 'b:out>c:in1', 'x:out>s:in', 'c:out>cout:in']);
table('half-adder', 'Half adder S and C', half, ['a', 'b'], ['s', 'cout'], ['00:00', '01:10', '10:10', '11:01']);
analysis('half-adder-analysis', 'Two gates, depth 1', half, 2, 1, []);
const full = circuit('Full adder', [IN('a'), IN('b'), IN('cin'), G('x1', 'XOR'), G('x2', 'XOR'), G('a1', 'AND'), G('a2', 'AND'), G('o1', 'OR'),
    OUTN('s'), OUTN('cout')],
['a:out>x1:in0', 'b:out>x1:in1', 'x1:out>x2:in0', 'cin:out>x2:in1', 'a:out>a1:in0', 'b:out>a1:in1', 'x1:out>a2:in0', 'cin:out>a2:in1',
    'a1:out>o1:in0', 'a2:out>o1:in1', 'x2:out>s:in', 'o1:out>cout:in']);
table('full-adder', 'Full adder from gates, 8 rows', full, ['a', 'b', 'cin'], ['s', 'cout'],
    ['000:00', '001:10', '010:10', '011:01', '100:10', '101:01', '110:01', '111:11']);
analysis('full-adder-analysis', 'Five gates, depth 3', full, 5, 3, []);

table('three-input-gates', 'AND3 OR3 XOR3 NOR3', circuit('Three inputs', [IN('a'), IN('b'), IN('c'),
    G('g_and', 'AND', 3), G('g_or', 'OR', 3), G('g_xor', 'XOR', 3), G('g_nor', 'NOR', 3),
    OUTN('o_and'), OUTN('o_or'), OUTN('o_xor'), OUTN('o_nor')],
['and', 'or', 'xor', 'nor'].flatMap((n) => [`a:out>g_${n}:in0`, `b:out>g_${n}:in1`, `c:out>g_${n}:in2`, `g_${n}:out>o_${n}:in`])),
['a', 'b', 'c'], ['o_and', 'o_or', 'o_xor', 'o_nor'],
['000:0001', '001:0110', '010:0110', '011:0100', '100:0110', '101:0100', '110:0100', '111:1110']);

const floating = circuit('Floating pins', [IN('a'), G('g_and', 'AND'), G('g_or', 'OR'), G('g_xor', 'XOR'), G('g_not', 'NOT'),
    OUTN('o_and'), OUTN('o_or'), OUTN('o_xor'), OUTN('o_not'), OUTN('o_open')],
['a:out>g_and:in0', 'a:out>g_or:in0', 'a:out>g_xor:in0', 'g_and:out>o_and:in', 'g_or:out>o_or:in', 'g_xor:out>o_xor:in', 'g_not:out>o_not:in']);
table('floating-pins', 'Unconnected input reads X; 0 dominates AND, 1 dominates OR', floating, ['a'],
    ['o_and', 'o_or', 'o_xor', 'o_not', 'o_open'], ['0:0XXXX', '1:X1XXX']);
analysis('floating-pins-analysis', 'Floating pins are listed, sorted', floating, 4, 1,
    ['g_and:in1', 'g_not:in0', 'g_or:in1', 'g_xor:in1', 'o_open:in']);

const maj = circuit('Majority', [IN('a'), IN('b'), IN('c'), G('ab', 'AND'), G('bc', 'AND'), G('ac', 'AND'), G('m', 'OR', 3), OUTN('y')],
    ['a:out>ab:in0', 'b:out>ab:in1', 'b:out>bc:in0', 'c:out>bc:in1', 'a:out>ac:in0', 'c:out>ac:in1',
        'ab:out>m:in0', 'bc:out>m:in1', 'ac:out>m:in2', 'm:out>y:in']);
table('majority', '3-input majority voter', maj, ['a', 'b', 'c'], ['y'],
    ['000:0', '001:0', '010:0', '011:1', '100:0', '101:1', '110:1', '111:1']);
analysis('majority-analysis', 'Four gates, depth 2', maj, 4, 2, []);

const nx = circuit('NAND XOR', [IN('a'), IN('b'), G('n1', 'NAND'), G('n2', 'NAND'), G('n3', 'NAND'), G('n4', 'NAND'), OUTN('y')],
    ['a:out>n1:in0', 'b:out>n1:in1', 'a:out>n2:in0', 'n1:out>n2:in1', 'b:out>n3:in0', 'n1:out>n3:in1', 'n2:out>n4:in0', 'n3:out>n4:in1', 'n4:out>y:in']);
table('nand-xor', 'XOR from four NAND gates', nx, ['a', 'b'], ['y'], ['00:0', '01:1', '10:1', '11:0']);
analysis('nand-xor-analysis', 'Four gates, depth 3', nx, 4, 3, []);
table('de-morgan', 'NAND equals OR of inverted inputs', circuit('De Morgan', [IN('a'), IN('b'), G('n', 'NAND'), G('na', 'NOT'), G('nb', 'NOT'), G('o', 'OR'),
    OUTN('y1'), OUTN('y2')],
['a:out>n:in0', 'b:out>n:in1', 'n:out>y1:in', 'a:out>na:in0', 'b:out>nb:in0', 'na:out>o:in0', 'nb:out>o:in1', 'o:out>y2:in']),
['a', 'b'], ['y1', 'y2'], ['00:11', '01:11', '10:11', '11:00']);

table('constants', 'CONST_0 and CONST_1 as gate inputs', circuit('Constants', [IN('a'), {id: 'k0', type: 'CONST_0'}, {id: 'k1', type: 'CONST_1'},
    G('g1', 'AND'), G('g2', 'AND'), G('g3', 'OR'), G('g4', 'OR'), OUTN('o1'), OUTN('o2'), OUTN('o3'), OUTN('o4')],
['a:out>g1:in0', 'k1:out>g1:in1', 'a:out>g2:in0', 'k0:out>g2:in1', 'a:out>g3:in0', 'k0:out>g3:in1', 'a:out>g4:in0', 'k1:out>g4:in1',
    'g1:out>o1:in', 'g2:out>o2:in', 'g3:out>o3:in', 'g4:out>o4:in']),
['a'], ['o1', 'o2', 'o3', 'o4'], ['0:0001', '1:1011']);

table('self-not', 'Feedback from X stays X: no oscillation', circuit('Self NOT', [G('n', 'NOT'), OUTN('o')], ['n:out>n:in0', 'n:out>o:in']),
    [], ['o'], [':X']);
const chainNodes = [IN('a')];
const chainWires = [];
for (let i = 1; i <= 120; i++) {
    chainNodes.push(G('b' + i, 'BUFFER'));
    chainWires.push((i === 1 ? 'a:out' : `b${i - 1}:out`) + `>b${i}:in0`);
}
chainNodes.push(OUTN('o'));
chainWires.push('b120:out>o:in');
table('buffer-chain-120', 'Settles in 120 deltas: delta limit is max(100, nodes + 2), so no false oscillation',
    circuit('Chain', chainNodes, chainWires), ['a'], ['o'], ['0:0', '1:1']);

const nor = circuit('NOR latch', [IN('s'), IN('r'), G('n1', 'NOR'), G('n2', 'NOR'), OUTN('q'), OUTN('qn')],
    ['r:out>n1:in0', 'n2:out>n1:in1', 's:out>n2:in0', 'n1:out>n2:in1', 'n1:out>q:in', 'n2:out>qn:in']);
table('nor-latch-table', 'NOR latch evaluated from power-up per row', nor, ['s', 'r'], QQ, ['00:XX', '01:01', '10:10', '11:00']);
seq('nor-latch-sequence', 'Set, hold, reset, forbidden state, release causes oscillation', nor, null, QQ, [
    st({s: 0, r: 0}, null, QQ, 'XX'),
    st({s: 1}, null, QQ, '10'),
    st({s: 0}, null, QQ, '10'),
    st({r: 1}, null, QQ, '01'),
    st({r: 0}, null, QQ, '01'),
    st({s: 1, r: 1}, null, QQ, '00'),
    st({s: 0, r: 0}, null, QQ, 'XX', true),
    st({s: 1}, null, QQ, '10'),
]);
analysis('nor-latch-analysis', 'Combinational cycle: depth is null', nor, 2, null, []);

const nand = circuit('NAND latch', [IN('sn', 1), IN('rn', 1), G('n1', 'NAND'), G('n2', 'NAND'), OUTN('q'), OUTN('qn')],
    ['sn:out>n1:in0', 'n2:out>n1:in1', 'rn:out>n2:in0', 'n1:out>n2:in1', 'n1:out>q:in', 'n2:out>qn:in']);
seq('nand-latch-sequence', 'Active-low NAND latch, forbidden release oscillates', nand, null, QQ, [
    st({}, null, QQ, 'XX'),
    st({sn: 0}, null, QQ, '10'),
    st({sn: 1}, null, QQ, '10'),
    st({rn: 0}, null, QQ, '01'),
    st({rn: 1}, null, QQ, '01'),
    st({sn: 0, rn: 0}, null, QQ, '11'),
    st({sn: 1, rn: 1}, null, QQ, 'XX', true),
]);

seq('sr-latch-primitive', 'Primitive SR latch', circuit('SR', [IN('s'), IN('r'), {id: 'l', type: 'SR_LATCH', props: {}}, OUTN('q'), OUTN('qn')],
    ['s:out>l:S', 'r:out>l:R', 'l:Q>q:in', 'l:QN>qn:in']), null, QQ, [
    st({}, null, QQ, 'XX'),
    st({s: 1}, null, QQ, '10'),
    st({s: 0}, null, QQ, '10'),
    st({r: 1}, null, QQ, '01'),
    st({s: 1}, null, QQ, 'XX'),
    st({s: 0, r: 0}, null, QQ, 'XX'),
    st({s: 1}, null, QQ, '10'),
]);

const dff = circuit('D flip-flop', [IN('d'), IN('clk'), {id: 'ff', type: 'D_FF', props: {}}, OUTN('q'), OUTN('qn')],
    ['d:out>ff:D', 'clk:out>ff:CLK', 'ff:Q>q:in', 'ff:QN>qn:in']);
seq('d-ff-edge', 'Rising edge only; level and falling edge do nothing; Q starts as X', dff, 'clk', QQ, [
    st({d: 0}, null, QQ, 'XX'),
    st({d: 1}, 'pulse', QQ, '10'),
    st({d: 0}, null, QQ, '10'),
    st({}, 'rise', QQ, '01'),
    st({d: 1}, null, QQ, '01'),
    st({}, 'fall', QQ, '01'),
    st({}, 'rise', QQ, '10'),
]);
const dffa = circuit('D flip-flop SET RESET', [IN('d'), IN('clk'), IN('set'), IN('reset'), {id: 'ff', type: 'D_FF', props: {}}, OUTN('q'), OUTN('qn')],
    ['d:out>ff:D', 'clk:out>ff:CLK', 'set:out>ff:SET', 'reset:out>ff:RESET', 'ff:Q>q:in', 'ff:QN>qn:in']);
seq('d-ff-async', 'Asynchronous SET and RESET beat the clock; both active gives X', dffa, 'clk', QQ, [
    st({set: 1}, null, QQ, '10'),
    st({set: 0}, null, QQ, '10'),
    st({reset: 1}, null, QQ, '01'),
    st({d: 1}, 'pulse', QQ, '01'),
    st({reset: 0}, null, QQ, '01'),
    st({}, 'pulse', QQ, '10'),
    st({set: 1, reset: 1}, null, QQ, 'XX'),
    st({set: 0, reset: 0}, null, QQ, 'XX'),
]);
analysis('d-ff-async-analysis', 'Flip-flop counts as a gate; SET and RESET are optional pins', dffa, 1, 0, []);
const ffInit = (id) => ({id, type: 'D_FF', props: {init: 0}});
const shift = circuit('Shift register', [IN('in'), IN('clk'), ffInit('f0'), ffInit('f1'), OUTN('q0'), OUTN('q1')],
    ['in:out>f0:D', 'clk:out>f0:CLK', 'f0:Q>f1:D', 'clk:out>f1:CLK', 'f0:Q>q0:in', 'f1:Q>q1:in']);
seq('shift-register', 'All flip-flops sample the previous delta: one place per edge', shift, 'clk', ['q0', 'q1'], [
    st({in: 1}, 'pulse', ['q0', 'q1'], '10'),
    st({in: 0}, 'pulse', ['q0', 'q1'], '01'),
    st({}, 'pulse', ['q0', 'q1'], '00'),
    st({in: 1}, 'pulse', ['q0', 'q1'], '10'),
    st({}, 'pulse', ['q0', 'q1'], '11'),
]);
analysis('shift-register-analysis', 'Two flip-flops, no combinational gates', shift, 2, 0, []);
const ripple = circuit('Ripple counter', [{id: 'clk', type: 'CLOCK', label: 'CLK', props: {value: 0}}, ffInit('f0'), ffInit('f1'), OUTN('q1'), OUTN('q0')],
    ['f0:QN>f0:D', 'clk:out>f0:CLK', 'f1:QN>f1:D', 'f0:QN>f1:CLK', 'f1:Q>q1:in', 'f0:Q>q0:in']);
seq('ripple-counter', '2-bit ripple counter driven by a CLOCK node, second clock derived from QN of the first', ripple, 'clk', ['q1', 'q0'],
    ['01', '10', '11', '00', '01'].map((o) => st({}, 'pulse', ['q1', 'q0'], o)));

seq('t-ff', 'Toggle flip-flop', circuit('T', [IN('t'), IN('clk'), {id: 'ff', type: 'T_FF', props: {init: 0}}, OUTN('q')],
    ['t:out>ff:T', 'clk:out>ff:CLK', 'ff:Q>q:in']), 'clk', ['q'], [
    st({t: 1}, 'pulse', ['q'], '1'),
    st({}, 'pulse', ['q'], '0'),
    st({t: 0}, 'pulse', ['q'], '0'),
    st({t: 1}, 'pulse', ['q'], '1'),
    st({t: 0}, 'pulse', ['q'], '1'),
]);
seq('jk-ff', 'JK flip-flop: set, hold, reset, toggle', circuit('JK', [IN('j'), IN('k'), IN('clk'), {id: 'ff', type: 'JK_FF', props: {init: 0}}, OUTN('q')],
    ['j:out>ff:J', 'k:out>ff:K', 'clk:out>ff:CLK', 'ff:Q>q:in']), 'clk', ['q'], [
    st({j: 1, k: 0}, 'pulse', ['q'], '1'),
    st({j: 0, k: 0}, 'pulse', ['q'], '1'),
    st({j: 0, k: 1}, 'pulse', ['q'], '0'),
    st({j: 1, k: 1}, 'pulse', ['q'], '1'),
    st({}, 'pulse', ['q'], '0'),
]);
seq('ff-unknown-d', 'Unconnected D samples X', circuit('Open D', [IN('clk'), {id: 'ff', type: 'D_FF', props: {init: 0}}, OUTN('q')],
    ['clk:out>ff:CLK', 'ff:Q>q:in']), 'clk', ['q'], [st({}, 'pulse', ['q'], 'X')]);
seq('ff-unknown-clock', 'Unconnected CLK never triggers an edge', circuit('Open CLK', [IN('d'), {id: 'ff', type: 'D_FF', props: {init: 0}}, OUTN('q')],
    ['d:out>ff:D', 'ff:Q>q:in']), null, ['q'], [st({d: 1}, null, ['q'], '0')]);

expr('expr-xor-and', 'Two statements', 'S = A ^ B; C = A & B', ['A', 'B'], ['S', 'C'], ['00:00', '01:10', '10:10', '11:01']);
expr('expr-precedence-and-or', 'AND binds tighter than OR', 'Y = A | B & C', ['A', 'B', 'C'], ['Y'],
    ['000:0', '001:0', '010:0', '011:1', '100:1', '101:1', '110:1', '111:1']);
expr('expr-precedence-xor-or', 'XOR binds tighter than OR', 'Y = A | B ^ C', ['A', 'B', 'C'], ['Y'],
    ['000:0', '001:1', '010:1', '011:0', '100:1', '101:1', '110:1', '111:1']);
expr('expr-alternative-operators', '~ ! + * and parentheses', 'Y = ~(A + B) * !C', ['A', 'B', 'C'], ['Y'],
    ['000:1', '001:0', '010:0', '011:0', '100:0', '101:0', '110:0', '111:0']);
expr('expr-constants', 'Constants 0 and 1', 'Y = A & 1 | 0', ['A'], ['Y'], ['0:0', '1:1']);
expr('expr-double-negation', 'Nested NOT', 'Y = !!A', ['A'], ['Y'], ['0:0', '1:1']);
expr('expr-newline-statements', 'Statements on separate lines', 'P = A & B\nQ = A | B', ['A', 'B'], ['P', 'Q'],
    ['00:00', '01:01', '10:01', '11:11']);
exprError('expr-error-trailing-operator', 'Missing operand', 'Y = A &', ['A'], 'syntax');
exprError('expr-error-no-assignment', 'No equals sign', 'Y A', ['A'], 'syntax');
exprError('expr-error-empty', 'Empty text', '  ', ['A'], 'syntax');
exprError('expr-error-unknown-variable', 'Variable that is not a switch', 'Y = A & Z', ['A'], 'unknown_variable');
exprError('expr-error-duplicate', 'Same output twice', 'Y = A; Y = !A', ['A'], 'duplicate');
exprError('expr-error-unbalanced', 'Missing parenthesis', 'Y = (A & B', ['A', 'B'], 'syntax');

const seg = circuit('Seven-segment display', [IN('a'), G('n', 'NOT'), {id: 'd', type: 'SEVEN_SEG'}],
    ['a:out>d:a', 'a:out>n:in0', 'n:out>d:b', 'n:out>d:c']);
add('seven-seg-valid', 'A display is a valid node with seven input pins', seg, {type: 'validate'}, {valid: true});
analysis('seven-seg-analysis', 'The display is not a gate; its four unwired segments are floating', seg, 1, 1,
    ['d:d', 'd:e', 'd:f', 'd:g']);
invalid('invalid-seven-seg-pin', 'A segment pin that does not exist', circuit('x', [IN('a'), {id: 'd', type: 'SEVEN_SEG'}], ['a:out>d:h']), 'bad_pin');

const okc = circuit('Valid', [IN('a'), OUTN('y')], ['a:out>y:in']);
add('valid-ok', 'A valid circuit passes validation', okc, {type: 'validate'}, {valid: true});
invalid('invalid-schema', 'Wrong schema string', {...okc, schema: 'logiclab-v2'}, 'schema');
invalid('invalid-unknown-type', 'Unknown node type', circuit('x', [IN('a'), {id: 'g', type: 'FLUXCAP'}], []), 'unknown_type');
invalid('invalid-duplicate-id', 'Two nodes with one id', circuit('x', [IN('a'), IN('a')], []), 'duplicate_id');
invalid('invalid-bad-pin', 'Wire to a pin that does not exist', circuit('x', [IN('a'), G('g', 'AND'), OUTN('y')], ['a:out>g:in5']), 'bad_pin');
invalid('invalid-direction', 'Wire from an input pin', circuit('x', [IN('a'), OUTN('y'), OUTN('z')], ['y:in>z:in']), 'bad_pin');
invalid('invalid-multi-driver', 'Two wires into one input pin', circuit('x', [IN('a'), IN('b'), OUTN('y')], ['a:out>y:in', 'b:out>y:in']), 'multi_driver');
invalid('invalid-limit-nodes', '501 nodes', circuit('x', Array.from({length: 501}, (_, i) => IN('i' + i)), []), 'limit');

// Tri-state and junctions (Z). Rows are a ea b eb : y.
const bus = circuit('Tri-state bus', [IN('a'), IN('ea'), IN('b'), IN('eb'),
    {id: 't1', type: 'TRISTATE'}, {id: 't2', type: 'TRISTATE'}, {id: 'j', type: 'JUNCTION', props: {inputs: 2}}, OUTN('y')],
['a:out>t1:in', 'ea:out>t1:en', 'b:out>t2:in', 'eb:out>t2:en', 't1:out>j:in0', 't2:out>j:in1', 'j:out>y:in']);
table('tristate-bus', 'Two tri-state drivers on one net: none drive gives Z, equal drivers agree, different drivers give X',
    bus, ['a', 'ea', 'b', 'eb'], ['y'],
    ['0000:Z', '0001:0', '0010:Z', '0011:1', '0100:0', '0101:0', '0110:0', '0111:X',
        '1000:Z', '1001:0', '1010:Z', '1011:1', '1100:1', '1101:X', '1110:1', '1111:1']);
analysis('tristate-bus-analysis', 'A tri-state buffer is a gate, a junction is not and adds no depth', bus, 2, 1, []);
const zread = circuit('Z read by a gate', [IN('a'), IN('e'), {id: 't', type: 'TRISTATE'}, G('n', 'NOT'), OUTN('y'), OUTN('z')],
    ['a:out>t:in', 'e:out>t:en', 't:out>n:in0', 'n:out>y:in', 't:out>z:in']);
table('tristate-z-read', 'An OUTPUT shows Z, a gate that reads Z sees X', zread, ['a', 'e'], ['y', 'z'],
    ['00:XZ', '01:10', '10:XZ', '11:01']);
const zfloat = circuit('Tri-state without enable', [IN('a'), {id: 't', type: 'TRISTATE'}, OUTN('y')],
    ['a:out>t:in', 't:out>y:in']);
table('tristate-floating-enable', 'An unconnected enable pin reads X', zfloat, ['a'], ['y'], ['0:X', '1:X']);
analysis('tristate-floating-analysis', 'The unconnected enable is a floating pin', zfloat, 1, 1, ['t:en']);
const jun3 = circuit('Three-way junction', [IN('a'), IN('b'), IN('c'), {id: 'j', type: 'JUNCTION', props: {inputs: 3}}, OUTN('y')],
    ['a:out>j:in0', 'b:out>j:in1', 'c:out>j:in2', 'j:out>y:in']);
table('junction-three-drivers', 'Without any Z driver, equal values pass and different values give X', jun3, ['a', 'b', 'c'], ['y'],
    ['000:0', '001:X', '010:X', '011:X', '100:X', '101:X', '110:X', '111:1']);
invalid('invalid-junction-pin', 'A junction with two inputs has no in2', circuit('x', [IN('a'), {id: 'j', type: 'JUNCTION'}], ['a:out>j:in2']), 'bad_pin');

fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' files');
