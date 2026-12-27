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
 * Runs every case of the DC golden corpus through the JS DC engine (amd/src/engine/dc.js).
 *
 * @module     filter_logiclab/tests/golden/dc.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runDcCase} from '../../amd/src/engine/dc-lazy.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden-dc');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();

test('DC corpus is not empty and has unique names', () => {
    assert.ok(files.length >= 15, 'expected at least 15 DC cases, got ' + files.length);
    const names = files.map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).name);
    assert.equal(new Set(names).size, names.length);
});

for (const file of files) {
    test('dc:' + file, () => {
        const testCase = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
        assert.deepEqual(runDcCase(testCase), testCase.expected);
    });
}
