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
 * Waveform history and the lane paths of the timing diagram.
 *
 * @module     filter_logiclab/tests/unit/waveform.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Waveform} from '../../amd/src/engine/waveform-lazy.js';
import {Simulator} from '../../amd/src/engine/simulator-lazy.js';
import {lanePaths} from '../../amd/src/ui/timing-lazy.js';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';

test('samples follow the switches, the clock and the LEDs', () => {
    const circuit = getPreset('p18_d_flip_flop');
    const sim = new Simulator(circuit);
    const wave = new Waveform();
    wave.record(sim, circuit);
    sim.setInput('d', 1);
    sim.settle();
    wave.record(sim, circuit);
    sim.setInput('clk', 1);
    sim.settle();
    wave.record(sim, circuit);
    sim.setInput('clk', 0);
    sim.settle();
    wave.record(sim, circuit);
    assert.deepEqual(wave.series('d'), [0, 1, 1, 1]);
    assert.deepEqual(wave.series('clk'), [0, 0, 1, 0]);
    assert.deepEqual(wave.series('q'), ['X', 'X', 1, 1]);
    assert.deepEqual(Waveform.traces(circuit).map((x) => x.id), ['d', 'clk', 'q', 'qn']);
});

test('old samples are dropped and unknown ids read as X', () => {
    const wave = new Waveform(3);
    const sim = {pin: () => 1, output: () => 0};
    const circuit = {nodes: [{id: 'a', type: 'INPUT'}]};
    for (let i = 0; i < 5; i++) {
        wave.record(sim, circuit);
    }
    assert.equal(wave.samples.length, 3);
    assert.deepEqual(wave.series('zz'), ['X', 'X', 'X']);
});

test('lane paths join levels with vertical edges and keep unknown parts apart', () => {
    const p = lanePaths([0, 1, 'X', 1]);
    assert.equal(p.known, 'M70,24 L96,24 L96,8 L122,8 M148,8 L174,8');
    assert.equal(p.unknown, 'M122,16 L148,16');
    assert.deepEqual(lanePaths([]), {known: '', unknown: ''});
});
