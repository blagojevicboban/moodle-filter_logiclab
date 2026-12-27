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
 * Presets 9 to 33 behave as their descriptions say.
 *
 * @module     filter_logiclab/tests/unit/presets2.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PRESETS, getPreset} from '../../amd/src/ui/presets-lazy.js';
import {validate, analyse} from '../../amd/src/engine/circuit-lazy.js';
import {isDcCircuit, validateDc, solveDc} from '../../amd/src/engine/dc-lazy.js';
import {runCase} from '../../amd/src/engine/runner-lazy.js';
import {buildTable} from '../../amd/src/engine/analyzer-lazy.js';
import {Simulator} from '../../amd/src/engine/simulator-lazy.js';
import {STR} from '../../amd/src/ui/strings-lazy.js';

const bits = (n, width) => [...n.toString(2).padStart(width, '0')].map(Number);
const num = (list) => list.reduce((a, b) => a * 2 + b, 0);
const sequence = (id, clock, outputs, steps) => runCase({circuit: getPreset(id), run: {type: 'sequence', clock, outputs, steps}})
    .steps.map((s) => outputs.map((o) => s.out[o]).join(''));
const pulses = (n) => Array.from({length: n}, () => ({clock: 'pulse'}));

test('there are 37 presets, all valid, laid out without overlap, with titles and descriptions', () => {
    assert.equal(PRESETS.length, 37);
    assert.deepEqual(PRESETS.map((p) => p.id.slice(1, 3)), Array.from({length: 37}, (_, i) => String(i + 1).padStart(2, '0')));
    for (const {id, group} of PRESETS) {
        const c = getPreset(id);
        assert.equal(isDcCircuit(c) ? validateDc(c) : validate(c), null, id);
        assert.equal(new Set(c.nodes.map((n) => n.x + ',' + n.y)).size, c.nodes.length, id + ' overlap');
        assert.ok(STR['preset_' + id + '_title'] && STR['preset_' + id + '_desc'], id + ' strings');
        assert.ok(STR['group_' + group], group);
        if (isDcCircuit(c)) {
            assert.equal(solveDc(c).status, 'ok', id);
        } else {
            assert.ok(analyse(c).gates >= 1, id);
        }
    }
});

test('DC presets satisfy Ohm and Kirchhoff laws', () => {
    const ohm = solveDc(getPreset('p34_dc_ohms_law'));
    assert.equal(ohm.voltages.vm1, 5);
    assert.equal(ohm.currents.am1, 0.005);
    const div = solveDc(getPreset('p35_dc_voltage_divider'));
    assert.equal(div.voltages.vm1, 7.5);
    const kcl = solveDc(getPreset('p36_dc_parallel_kcl'));
    assert.equal(kcl.currents.am1, 0.02);
    assert.equal(kcl.currents.am2, 0.04);
    assert.equal(kcl.currents.am0, 0.06);
    const led = solveDc(getPreset('p37_dc_led_switch'));
    assert.equal(led.leds.d1.lit, true);
    assert.equal(led.leds.d1.overcurrent, false);
});

test('2-bit adder adds all 16 combinations', () => {
    const t = buildTable(getPreset('p09_adder_2bit'));
    assert.deepEqual(t.outputs.map((o) => o.label), ['Cout', 'S1', 'S0']);
    for (const row of t.rows) {
        assert.equal(num(row.outs), num(row.bits.slice(0, 2)) + num(row.bits.slice(2)));
    }
});

test('4-bit adder adds all 512 combinations', () => {
    const c = getPreset('p10_adder_4bit');
    const inputs = ['a3', 'a2', 'a1', 'a0', 'b3', 'b2', 'b1', 'b0', 'cin'];
    const result = runCase({circuit: c, run: {type: 'truth_table', inputs, outputs: ['cout', 'o3', 'o2', 'o1', 'o0']}});
    assert.equal(result.rows.length, 512);
    for (const row of result.rows) {
        const v = inputs.map((id) => row.in[id]);
        const sum = num(v.slice(0, 4)) + num(v.slice(4, 8)) + v[8];
        assert.equal(num(['cout', 'o3', 'o2', 'o1', 'o0'].map((id) => row.out[id])), sum);
        assert.equal(row.osc, false);
    }
});

test('comparator lights exactly one LED, the right one', () => {
    for (const row of buildTable(getPreset('p11_comparator_2bit')).rows) {
        const a = num(row.bits.slice(0, 2));
        const b = num(row.bits.slice(2));
        assert.deepEqual(row.outs, [a > b ? 1 : 0, a === b ? 1 : 0, a < b ? 1 : 0]);
    }
});

test('4:1 multiplexer selects D[S1S0]', () => {
    const c = getPreset('p13_mux_4to1');
    const inputs = ['d0', 'd1', 'd2', 'd3', 's1', 's0'];
    for (const row of runCase({circuit: c, run: {type: 'truth_table', inputs, outputs: ['oy']}}).rows) {
        const d = inputs.slice(0, 4).map((id) => row.in[id]);
        assert.equal(row.out.oy, d[row.in.s1 * 2 + row.in.s0]);
    }
});

test('decoder 2 to 4 with enable', () => {
    for (const row of buildTable(getPreset('p14_decoder_2to4')).rows) {
        const [a1, a0, en] = row.bits;
        const expected = [0, 1, 2, 3].map((k) => (en === 1 && a1 * 2 + a0 === k ? 1 : 0));
        assert.deepEqual(row.outs, expected);
    }
});

test('BCD to seven-segment shows the digits 0 to 9 and is small', () => {
    const c = getPreset('p15_bcd_7seg');
    const digits = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];
    const sim = new Simulator(c);
    for (let digit = 0; digit < 10; digit++) {
        ['d3', 'd2', 'd1', 'd0'].forEach((id, i) => sim.setInput(id, bits(digit, 4)[i]));
        sim.settle();
        const shown = [...'abcdefg'].map((s) => sim.inputPin('seg', s)).join('');
        assert.equal(shown, digits[digit], 'digit ' + digit);
    }
    assert.ok(analyse(c).gates < 45, 'gates ' + analyse(c).gates);
});

test('majority voter', () => {
    for (const row of buildTable(getPreset('p16_majority')).rows) {
        assert.equal(row.outs[0], row.bits.reduce((a, b) => a + b, 0) >= 2 ? 1 : 0);
    }
});

test('JK flip-flop: set, hold, reset, toggle', () => {
    const steps = [{set: {j: 1, k: 0}, clock: 'pulse'}, {set: {j: 0, k: 0}, clock: 'pulse'}, {set: {j: 0, k: 1}, clock: 'pulse'},
        {set: {j: 1, k: 1}, clock: 'pulse'}, {clock: 'pulse'}];
    assert.deepEqual(sequence('p19_jk_flip_flop', 'clk', ['q', 'qn'], steps), ['10', '10', '01', '10', '01']);
});

test('2-bit ripple counter counts up, the miswired one counts down', () => {
    assert.deepEqual(sequence('p20_ripple_counter_2bit', 'clk', ['q1', 'q0'], pulses(5)), ['01', '10', '11', '00', '01']);
    assert.deepEqual(sequence('p27_fix_counter', 'clk', ['q1', 'q0'], pulses(5)), ['11', '10', '01', '00', '11']);
});

test('3-bit synchronous counter counts 000 to 111 and wraps', () => {
    const got = sequence('p21_sync_counter_3bit', 'clk', ['q2', 'q1', 'q0'], pulses(9));
    assert.deepEqual(got, ['001', '010', '011', '100', '101', '110', '111', '000', '001']);
});

test('electronic lock opens only for 1010', () => {
    const result = runCase({circuit: getPreset('p23_code_lock'),
        run: {type: 'truth_table', inputs: ['b3', 'b2', 'b1', 'b0'], outputs: ['open']}});
    result.rows.forEach((row, i) => assert.equal(row.out.open, i === 10 ? 1 : 0, 'code ' + i));
});

test('traffic light steps green, yellow, red, red and yellow', () => {
    const got = sequence('p24_traffic_light', 'clk', ['r', 'y', 'green'], [{}, ...pulses(4)]);
    assert.deepEqual(got, ['001', '010', '100', '110', '001']);
});

test('alarm stays on until RESET', () => {
    const got = sequence('p25_alarm', null, ['alarm'], [{}, {set: {reset: 0}}, {set: {door: 1}}, {set: {door: 0}},
        {set: {arm: 0}}, {set: {reset: 1}}, {set: {reset: 0, arm: 1}}, {set: {window: 1}}]);
    assert.deepEqual(got, ['0', '0', '1', '1', '1', '0', '0', '1']);
});

test('the broken full adder differs from a real one in some rows, and the fix is possible', () => {
    const broken = buildTable(getPreset('p26_fix_full_adder'));
    const good = buildTable(getPreset('p08_full_adder'));
    const differing = broken.rows.filter((row, i) => row.outs.join() !== good.rows[i].outs.join()).length;
    assert.ok(differing >= 2 && differing < 8, 'differing rows ' + differing);
});
