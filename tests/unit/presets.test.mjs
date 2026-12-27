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
 * Every preset is a valid circuit and behaves as its title says.
 *
 * @module     filter_logiclab/tests/unit/presets.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PRESETS, getPreset} from '../../amd/src/ui/presets-lazy.js';
import {validate} from '../../amd/src/engine/circuit-lazy.js';
import {isDcCircuit, validateDc} from '../../amd/src/engine/dc-lazy.js';
import {runCase} from '../../amd/src/engine/runner-lazy.js';
import {buildTable} from '../../amd/src/engine/analyzer-lazy.js';

const rowsOf = (id) => buildTable(getPreset(id));

test('all presets validate and have positions', () => {
    assert.equal(PRESETS.length, 37);
    for (const {id} of PRESETS) {
        const c = getPreset(id);
        assert.equal(isDcCircuit(c) ? validateDc(c) : validate(c), null, id);
        assert.ok(c.nodes.every((n) => Number.isInteger(n.x) && Number.isInteger(n.y)), id + ' positions');
        assert.equal(new Set(c.nodes.map((n) => n.x + ',' + n.y)).size, c.nodes.length, id + ' overlapping nodes');
    }
});

test('combinational presets behave as specified', () => {
    const outs = (id) => rowsOf(id).rows.map((r) => r.outs.join(''));
    assert.deepEqual(outs('p01_basic_gates'), ['001', '011', '010', '110']);
    assert.deepEqual(outs('p02_xor_xnor'), ['01', '10', '10', '01']);
    assert.deepEqual(outs('p07_half_adder'), ['00', '10', '10', '01']);
    assert.deepEqual(outs('p08_full_adder'), ['00', '10', '10', '01', '10', '01', '01', '11']);
    // Rows are A B S: Y is B when S = 1, else A.
    assert.deepEqual(outs('p12_mux_2to1'), ['0', '0', '0', '1', '1', '0', '1', '1']);
});

test('de Morgan, universality and minimisation outputs agree', () => {
    for (const row of rowsOf('p03_de_morgan').rows) {
        assert.equal(row.outs[0], row.outs[1]);
        assert.equal(row.outs[2], row.outs[3]);
    }
    for (const row of rowsOf('p04_nand_universal').rows) {
        const [a, b] = row.bits;
        assert.deepEqual(row.outs, [1 - a, a & b, a | b]);
    }
    for (const row of rowsOf('p05_nor_universal').rows) {
        const [a, b] = row.bits;
        assert.deepEqual(row.outs, [1 - a, a | b, a & b]);
    }
    for (const row of rowsOf('p06_minimisation').rows) {
        assert.equal(row.outs[0], row.outs[1]);
    }
});

test('sequential presets', () => {
    const shift = getPreset('p22_shift_register');
    const result = runCase({circuit: shift, run: {
        type: 'sequence', clock: 'clk', outputs: ['q0', 'q1', 'q2', 'q3'],
        steps: [{set: {sin: 1}, clock: 'pulse'}, {set: {sin: 0}, clock: 'pulse'}, {clock: 'pulse'}, {clock: 'pulse'}],
    }});
    assert.deepEqual(result.steps.map((s) => Object.values(s.out).join('')), ['1000', '0100', '0010', '0001']);
    const dff = runCase({circuit: getPreset('p18_d_flip_flop'), run: {
        type: 'sequence', clock: 'clk', outputs: ['q', 'qn'], steps: [{set: {d: 1}, clock: 'pulse'}],
    }});
    assert.deepEqual(dff.steps[0].out, {q: 1, qn: 0});
    const latch = runCase({circuit: getPreset('p17_sr_latch'), run: {
        type: 'sequence', clock: null, outputs: ['q', 'qn', 'q2', 'qn2'],
        steps: [{set: {s: 1}}, {set: {s: 0}}, {set: {sn: 0}}, {set: {sn: 1}}],
    }});
    assert.deepEqual(latch.steps.map((s) => Object.values(s.out).join('')), ['10XX', '10XX', '1010', '1010']);
});

test('tri-state bus preset: one driver wins, none gives Z, two different give X', () => {
    const run = (set) => runCase({circuit: getPreset('p28_tristate_bus'), run: {
        type: 'sequence', clock: null, outputs: ['y'], steps: [{set}],
    }}).steps[0].out.y;
    assert.equal(run({a: 1, ea: 1, b: 0, eb: 0}), 1);
    assert.equal(run({a: 1, ea: 0, b: 0, eb: 1}), 0);
    assert.equal(run({a: 1, ea: 0, b: 0, eb: 0}), 'Z');
    assert.equal(run({a: 1, ea: 1, b: 0, eb: 1}), 'X');
});
