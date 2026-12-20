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
 * Runs the golden corpus through the real JS engine (amd/src/engine) and, for parity, through the reference.
 *
 * @module     filter_logiclab/tests/golden/engine.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runCase} from '../../amd/src/engine/runner-lazy.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();

for (const file of files) {
    test('engine: ' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        assert.deepEqual(runCase(testCase), testCase.expected);
    });
}

test('engine: 256-row truth table of an 8-input, 100-gate circuit stays fast', () => {
    const nodes = [];
    const wires = [];
    for (let i = 0; i < 8; i++) {
        nodes.push({id: 'i' + i, type: 'INPUT', props: {value: 0}});
    }
    for (let g = 0; g < 100; g++) {
        nodes.push({id: 'g' + g, type: g % 2 ? 'XOR' : 'AND'});
        const a = g < 8 ? 'i' + g : 'g' + (g - 8);
        const b = g < 7 ? 'i' + (g + 1) : 'g' + (g - 7);
        wires.push({id: 'a' + g, from: a + ':out', to: 'g' + g + ':in0'}, {id: 'b' + g, from: b + ':out', to: 'g' + g + ':in1'});
    }
    nodes.push({id: 'o', type: 'OUTPUT'});
    wires.push({id: 'wo', from: 'g99:out', to: 'o:in'});
    const started = performance.now();
    const result = runCase({
        circuit: {schema: 'logiclab-v1', nodes, wires},
        run: {type: 'truth_table', inputs: Array.from({length: 8}, (_, i) => 'i' + i), outputs: ['o']},
    });
    const ms = performance.now() - started;
    assert.equal(result.rows.length, 256);
    assert.ok(ms < 1000, 'took ' + ms.toFixed(1) + ' ms');
});
