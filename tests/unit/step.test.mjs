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
 * Step-by-step mode: stepping one delta at a time ends in the same state as settle().
 *
 * @module     filter_logiclab/tests/unit/step.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Simulator} from '../../amd/src/engine/simulator-lazy.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden');
const cases = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))
    .filter((c) => c.run.type === 'truth_table' && c.circuit);

test('stepping reaches the settled state of every truth table row, or oscillates', () => {
    for (const c of cases) {
        const n = c.run.inputs.length;
        for (let i = 0; i < Math.pow(2, n); i++) {
            const settled = new Simulator(c.circuit);
            const stepped = new Simulator(c.circuit);
            c.run.inputs.forEach((id, idx) => {
                const v = Math.floor(i / Math.pow(2, n - 1 - idx)) % 2;
                settled.setInput(id, v);
                stepped.setInput(id, v);
            });
            const osc = settled.settle();
            let steps = 0;
            while (stepped.step() && steps <= stepped.limit) {
                steps++;
            }
            if (!osc) {
                assert.ok(steps <= stepped.limit, c.name + ' did not settle');
                for (const id of c.run.outputs) {
                    assert.equal(stepped.output(id), settled.output(id), c.name + ' row ' + i + ' output ' + id);
                }
            }
        }
    }
    assert.ok(cases.length > 8);
});

test('one step moves a signal exactly one gate', () => {
    const chain = {schema: 'logiclab-v1', nodes: [{id: 'a', type: 'INPUT', props: {value: 0}}, {id: 'b1', type: 'BUFFER'},
        {id: 'b2', type: 'BUFFER'}, {id: 'y', type: 'OUTPUT'}], wires: [
        {id: 'w1', from: 'a:out', to: 'b1:in0'}, {id: 'w2', from: 'b1:out', to: 'b2:in0'}, {id: 'w3', from: 'b2:out', to: 'y:in'}]};
    const sim = new Simulator(chain);
    sim.setInput('a', 1);
    assert.equal(sim.output('y'), 0);
    assert.equal(sim.step(), true);
    assert.equal(sim.pin('b1:out'), 1);
    assert.equal(sim.output('y'), 0);
    assert.equal(sim.step(), true);
    assert.equal(sim.output('y'), 1);
    assert.equal(sim.step(), false);
});
