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
 * Regression test: DC circuits must be routed through validateDc rather than digital validate.
 *
 * @module     filter_logiclab/tests/unit/dc_embed.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';
import {validate} from '../../amd/src/engine/circuit-lazy.js';
import {isDcCircuit, validateDc} from '../../amd/src/engine/dc-lazy.js';

test('DC preset fails digital validate() but passes isDcCircuit() + validateDc()', () => {
    const dc = getPreset('p34_dc_ohms_law');
    assert.equal(isDcCircuit(dc), true);
    assert.equal(validate(dc), 'unknown_type');
    assert.equal(validateDc(dc), null);
});
