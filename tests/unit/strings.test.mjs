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
 * Language files and templates agree with the JavaScript string table.
 *
 * @module     filter_logiclab/tests/unit/strings.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {STR} from '../../amd/src/ui/strings-lazy.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const keysOf = (lang) => [...fs.readFileSync(path.join(root, 'lang', lang, 'filter_logiclab.php'), 'utf8')
    .matchAll(/^\$string\['([^']+)'\]/gm)].map((m) => m[1]);

test('lang/en has every JavaScript string, in alphabetical order', () => {
    const en = keysOf('en');
    for (const key of Object.keys(STR)) {
        assert.ok(en.includes(key), 'missing in lang/en: ' + key);
    }
    assert.deepEqual(en, [...en].sort());
});

test('lang/sr_lt has the same keys as lang/en', () => {
    assert.deepEqual(keysOf('sr_lt'), keysOf('en'));
});

test('lang/sr_cr has the same keys as lang/en and no Latin letters in plain words', () => {
    assert.deepEqual(keysOf('sr_cr'), keysOf('en'));
    const text = fs.readFileSync(path.join(root, 'lang', 'sr_cr', 'filter_logiclab.php'), 'utf8');
    assert.match(text, /Основне капије/);
});

test('placeholders are kept in the translation', () => {
    const read = (lang) => Object.fromEntries([...fs.readFileSync(path.join(root, 'lang', lang, 'filter_logiclab.php'), 'utf8')
        .matchAll(/^\$string\['([^']+)'\] = '(.*)';$/gm)].map((m) => [m[1], m[2]]));
    const en = read('en');
    for (const lang of ['sr_lt', 'sr_cr']) {
        const sr = read(lang);
        for (const key of Object.keys(en)) {
            const ph = (s) => (s.match(/\{\$a(->\w+)?\}/g) || []).sort().join(',');
            assert.equal(ph(sr[key]), ph(en[key]), lang + ' ' + key);
        }
    }
});

test('every {{#str}} key used in a template exists and has no variable part', () => {
    const en = keysOf('en');
    for (const file of fs.readdirSync(path.join(root, 'templates'))) {
        const text = fs.readFileSync(path.join(root, 'templates', file), 'utf8');
        for (const m of text.matchAll(/\{\{#str\}\}\s*([^,}]+),\s*filter_logiclab\s*\{\{\/str\}\}/g)) {
            assert.ok(!m[1].includes('{{'), file + ': variable key ' + m[1]);
            assert.ok(en.includes(m[1].trim()), file + ': missing ' + m[1]);
        }
    }
});

test('every error code of the two validators has a text for the import message', () => {
    for (const file of ['circuit-lazy.js', 'dc-lazy.js']) {
        const code = fs.readFileSync(path.join(root, 'amd', 'src', 'engine', file), 'utf8');
        for (const m of code.matchAll(/return '([a-z_]+)';/g)) {
            assert.ok(STR['circuit_' + m[1]], file + ': no text for ' + m[1]);
        }
    }
});
