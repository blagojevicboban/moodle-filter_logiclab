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
 * Buses and integrated circuits in the simulator and the exercises.
 *
 * @module     filter_logiclab/tests/unit/hierarchy.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';
import {Simulator} from '../../amd/src/engine/simulator-lazy.js';
import {runCase} from '../../amd/src/engine/runner-lazy.js';
import {validate} from '../../amd/src/engine/circuit-lazy.js';
import {toVerilog} from '../../amd/src/engine/verilog-lazy.js';
import {toDefinition} from '../../amd/src/ui/icdef-lazy.js';

test('full adder from two half-adder ICs matches the full adder', () => {
    const rows = runCase({circuit: getPreset('p29_ic_full_adder'), run: {
        type: 'truth_table', inputs: ['a', 'b', 'cin'], outputs: ['s', 'cout'],
    }}).rows;
    rows.forEach((row) => {
        const sum = row.in.a + row.in.b + row.in.cin;
        assert.equal(row.out.s, sum % 2);
        assert.equal(row.out.cout, sum > 1 ? 1 : 0);
    });
});

test('bus pins show their value as a number and follow setInput', () => {
    const sim = new Simulator(getPreset('p30_bus_inverter'));
    assert.equal(sim.pin('bi:out'), 5);
    assert.equal(sim.pin('mg:out'), 10);
    sim.setInput('bi', 3);
    sim.settle();
    assert.equal(sim.pin('bi:out'), 3);
    assert.equal(sim.pin('mg:out'), 12);
    assert.equal(sim.pin('sp:b0'), 1);
});

test('a circuit saved as an IC definition is flat and can be used again', () => {
    const def = toDefinition(getPreset('p30_bus_inverter'));
    assert.ok(def.nodes.every((n) => !['BUS_INPUT', 'BUS_OUTPUT', 'SPLITTER', 'MERGER'].includes(n.type)));
    assert.ok(def.nodes.every((n) => n.x === undefined));
    const hier = getPreset('p29_ic_full_adder');
    assert.equal(validate(hier), null);
    assert.ok(toVerilog(hier).includes('module'));
    assert.equal(toDefinition(hier).nodes.some((n) => n.type === 'SUBCIRCUIT'), false);
});
