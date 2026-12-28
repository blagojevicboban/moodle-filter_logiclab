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
 * Keys of the integrated circuits a user saves.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {keyOf} from '../../amd/src/ui/iclib-lazy.js';

test('plain names keep the key they always had', () => {
    assert.equal(keyOf('Half Adder 2'), 'u_half_adder_2');
});

test('names in other alphabets get different keys', () => {
    const names = ['Сабирач', 'Бројач', 'Šema 1', 'Čema 1', '!', '?', 'ic'];
    const keys = names.map(keyOf);
    assert.equal(new Set(keys).size, names.length);
    keys.forEach((key) => assert.match(key, /^u_[a-z0-9_]+$/));
    assert.equal(keyOf('САБИРАЧ'), keyOf('Сабирач'));
});
