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
 * Unit tests of the analyzer: truth tables and Boolean expressions.
 *
 * @module     filter_logiclab/tests/unit/analyzer.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildTable, expressions, minimize, currentRow, karnaugh} from '../../amd/src/engine/analyzer-lazy.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'golden');
const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')).circuit;
const find = (part) => load(fs.readdirSync(dir).find((f) => f.includes(part) && !f.includes('analysis')));

test('half adder: table, sum is xor, carry is and', () => {
    const t = buildTable(find('half-adder'));
    assert.deepEqual(t.inputs.map((i) => i.label), ['A', 'B']);
    assert.deepEqual(t.outputs.map((o) => o.label), ['S', 'COUT']);
    assert.deepEqual(t.rows.map((r) => r.outs), [[0, 0], [1, 0], [1, 0], [0, 1]]);
    assert.equal(expressions(t, 0).minimal, "A'·B + A·B'");
    assert.equal(expressions(t, 1).minimal, 'A·B');
    assert.equal(expressions(t, 0).sop, "A'·B + A·B'");
    assert.equal(expressions(t, 0).pos, "(A + B)·(A' + B')");
});

test('majority minimises to three pairs', () => {
    const t = buildTable(find('majority'));
    assert.equal(expressions(t, 0).minimal, 'A·B + A·C + B·C');
});

test('constants and implicants', () => {
    assert.deepEqual(minimize([], [], 2), []);
    assert.deepEqual(minimize([0, 1, 2, 3], [], 2), ['--']);
    assert.deepEqual(minimize([1, 3, 5, 7], [], 3), ['--1']);
    assert.deepEqual(minimize([1], [3], 2), ['-1']);
});

test('no table for sequential circuits, loops, or too many inputs', () => {
    assert.equal(buildTable(find('d-ff-edge')), null);
    assert.equal(buildTable(find('nor-latch-table')), null);
    const wide = {schema: 'logiclab-v1', nodes: [], wires: []};
    for (let i = 0; i < 7; i++) {
        wide.nodes.push({id: 'i' + i, type: 'INPUT'});
    }
    wide.nodes.push({id: 'o', type: 'OUTPUT'});
    assert.equal(buildTable(wide), null);
});

test('current row index follows the input bits', () => {
    assert.equal(currentRow(null, [1, 0, 1]), 5);
});

test('constant outputs', () => {
    const c = {schema: 'logiclab-v1', nodes: [{id: 'a', type: 'INPUT'}, {id: 'one', type: 'CONST_1'}, {id: 'o', type: 'OUTPUT'}],
        wires: [{id: 'w', from: 'one:out', to: 'o:in'}]};
    const t = buildTable(c);
    assert.equal(expressions(t, 0).minimal, '1');
    assert.equal(expressions(t, 0).pos, '1');
});

test('Karnaugh map: Gray code layout and groups of the minimal expression', () => {
    const k = karnaugh(buildTable(find('majority')), 0);
    assert.equal(k.rows.length, 2);
    assert.deepEqual(k.colCodes, ['00', '01', '11', '10']);
    assert.equal(k.rowVars, 'A');
    assert.equal(k.colVars, 'BC');
    assert.equal(k.terms.length, 3);
    // Row A=1: cells BC=00,01,11,10 are 0,1,1,1.
    assert.deepEqual(k.rows[1].cells.map((c) => c.v), [0, 1, 1, 1]);
    // The cell A=1,B=1,C=1 is covered by all three groups.
    assert.equal(k.rows[1].cells[2].groups.length, 3);
    // The cell A=0,B=0,C=0 is covered by none.
    assert.equal(k.rows[0].cells[0].groups.length, 0);
});

test('Karnaugh map of two variables and the limits', () => {
    const k = karnaugh(buildTable(find('half-adder')), 0);
    assert.deepEqual(k.rows.map((r) => r.cells.map((c) => c.v)), [[0, 1], [1, 0]]);
    assert.equal(k.terms.length, 2);
    const one = {schema: 'logiclab-v1', nodes: [{id: 'a', type: 'INPUT', label: 'A'}, {id: 'y', type: 'OUTPUT'}],
        wires: [{id: 'w', from: 'a:out', to: 'y:in'}]};
    assert.equal(karnaugh(buildTable(one), 0), null);
});

test('Karnaugh map of four variables has 4x4 Gray-coded cells', () => {
    const c = {schema: 'logiclab-v1', nodes: [...'abcd'].map((id) => ({id, type: 'INPUT', label: id.toUpperCase()}))
        .concat([{id: 'g', type: 'AND', props: {inputs: 4}}, {id: 'y', type: 'OUTPUT', label: 'Y'}]),
    wires: [...'abcd'].map((id, i) => ({id: 'w' + i, from: id + ':out', to: 'g:in' + i})).concat([{id: 'wy', from: 'g:out', to: 'y:in'}])};
    const k = karnaugh(buildTable(c), 0);
    assert.equal(k.rows.length, 4);
    assert.deepEqual(k.rows.map((r) => r.code), ['00', '01', '11', '10']);
    assert.equal(k.terms.length, 1);
    assert.equal(k.terms[0].text, 'A·B·C·D');
    // Only the cell 1111 holds a one: row 10 (AB=11 is the third row), column CD=11 (third column).
    assert.equal(k.rows[2].cells[2].v, 1);
});
