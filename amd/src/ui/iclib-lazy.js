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
 * Library of integrated circuits (custom ICs): ready-made ones built from the exercises, and the ones a user saved in
 * this browser.
 *
 * @module     filter_logiclab/ui/iclib-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {getPreset} from './presets-lazy';
import {toDefinition} from './icdef-lazy';

export {toDefinition};

/** Exercises that are offered as ready-made integrated circuits. */
export const BUILTIN = ['p07_half_adder', 'p08_full_adder', 'p12_mux_2to1', 'p13_mux_4to1', 'p14_decoder_2to4', 'p16_majority',
    'p17_sr_latch', 'p22_shift_register'];
const STORE = 'logiclab.ics';

/**
 * Ready-made IC definition of an exercise.
 *
 * @param {string} id exercise id
 * @returns {object|null}
 */
export function builtinDefinition(id) {
    const preset = getPreset(id);
    return preset ? toDefinition(preset) : null;
}

/**
 * ICs saved in this browser; empty when storage is not available.
 *
 * @returns {Object<string, object>} definitions by key
 */
export function loadUserIcs() {
    try {
        const stored = JSON.parse(window.localStorage.getItem(STORE) || '{}');
        return stored && typeof stored === 'object' ? stored : {};
    } catch (e) {
        return {};
    }
}

/**
 * Remember an IC in this browser.
 *
 * @param {string} key key of the IC
 * @param {object} def definition
 * @returns {boolean} false when the browser would not store it
 */
export function saveUserIc(key, def) {
    try {
        const all = loadUserIcs();
        all[key] = def;
        window.localStorage.setItem(STORE, JSON.stringify(all));
        return true;
    } catch (e) {
        return false;
    }
}

/**
 * Key for a user's IC name. Letters outside a-z (Cyrillic, accents) would be lost, so such names also get a hash:
 * two different names must never share a key.
 *
 * @param {string} name name typed by the user
 * @returns {string}
 */
export function keyOf(name) {
    const lower = name.toLowerCase();
    const key = 'u_' + (lower.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'ic');
    if (!/[^ -~]/.test(lower) && key !== 'u_ic') {
        return key;
    }
    let hash = 7;
    for (const char of lower) {
        hash = (hash * 31 + char.codePointAt(0)) % 4294967296;
    }
    return key + '_' + hash.toString(36);
}
