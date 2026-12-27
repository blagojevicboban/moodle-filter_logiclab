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
 * Teaching analyzer: truth table of a combinational circuit and Boolean expressions (canonical SOP / POS and a
 * minimal SOP found with Quine-McCluskey).
 *
 * @module     filter_logiclab/engine/analyzer-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {SEQUENTIAL} from './gates-lazy';
import {validate, analyse} from './circuit-lazy';
import {runCase} from './runner-lazy';
import {flatten} from './flatten-lazy';

export const MAX_TABLE_INPUTS = 6;
export const MAX_KARNAUGH_INPUTS = 4;
const GRAY = [null, ['0', '1'], ['00', '01', '11', '10']];

/**
 * Label of a node for display.
 *
 * @param {object} node circuit node
 * @returns {string}
 */
function labelOf(node) {
    return node.label || node.id;
}

/**
 * Truth table of a combinational circuit, or null when none can be shown (sequential circuit, combinational loop,
 * invalid circuit, no inputs or outputs, more than MAX_TABLE_INPUTS inputs).
 *
 * @param {object} circuit logiclab-v1 circuit
 * @returns {{inputs: {id: string, label: string}[], outputs: {id: string, label: string}[],
 *     rows: {bits: number[], outs: (number|string)[]}[]}|null}
 */
export function buildTable(circuit) {
    if (validate(circuit) !== null || flatten(circuit).circuit.nodes.some((n) => SEQUENTIAL.includes(n.type))) {
        return null;
    }
    if (analyse(circuit).depth === null) {
        return null;
    }
    const inputs = circuit.nodes.filter((n) => n.type === 'INPUT');
    const outputs = circuit.nodes.filter((n) => n.type === 'OUTPUT');
    if (!inputs.length || !outputs.length || inputs.length > MAX_TABLE_INPUTS) {
        return null;
    }
    const result = runCase({
        circuit,
        run: {type: 'truth_table', inputs: inputs.map((n) => n.id), outputs: outputs.map((n) => n.id)},
    });
    return {
        inputs: inputs.map((n) => ({id: n.id, label: labelOf(n)})),
        outputs: outputs.map((n) => ({id: n.id, label: labelOf(n)})),
        rows: result.rows.map((row) => ({
            bits: inputs.map((n) => row.in[n.id]),
            outs: outputs.map((n) => row.out[n.id]),
        })),
    };
}

/**
 * Index of the table row that matches the current values of the inputs.
 *
 * @param {object} table result of buildTable
 * @param {number[]} bits current input values in table order
 * @returns {number}
 */
export function currentRow(table, bits) {
    return bits.reduce((acc, b) => acc * 2 + b, 0);
}

/**
 * Prime implicants by Quine-McCluskey. Implicants are strings over 0, 1 and - (variable eliminated).
 *
 * @param {number[]} onSet minterm indexes
 * @param {number[]} dontCare indexes that may be used for grouping
 * @param {number} n number of variables
 * @returns {string[]} prime implicants
 */
function primeImplicants(onSet, dontCare, n) {
    let current = new Set(onSet.concat(dontCare).map((m) => m.toString(2).padStart(n, '0')));
    const primes = [];
    while (current.size) {
        const next = new Set();
        const used = new Set();
        const list = [...current];
        for (let i = 0; i < list.length; i++) {
            for (let j = i + 1; j < list.length; j++) {
                const merged = mergeTerms(list[i], list[j]);
                if (merged) {
                    next.add(merged);
                    used.add(list[i]);
                    used.add(list[j]);
                }
            }
        }
        list.forEach((t) => {
            if (!used.has(t)) {
                primes.push(t);
            }
        });
        current = next;
    }
    return primes;
}

/**
 * Merge two implicants that differ in exactly one position.
 *
 * @param {string} a implicant
 * @param {string} b implicant
 * @returns {string|null} merged implicant or null
 */
function mergeTerms(a, b) {
    let diff = -1;
    for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i]) {
            if (a[i] === '-' || b[i] === '-' || diff !== -1) {
                return null;
            }
            diff = i;
        }
    }
    return diff === -1 ? null : a.slice(0, diff) + '-' + a.slice(diff + 1);
}

/**
 * Does an implicant cover a minterm?
 *
 * @param {string} implicant string over 0, 1, -
 * @param {number} minterm index
 * @param {number} n number of variables
 * @returns {boolean}
 */
function covers(implicant, minterm, n) {
    const bits = minterm.toString(2).padStart(n, '0');
    return [...implicant].every((c, i) => c === '-' || c === bits[i]);
}

/**
 * Minimal sum of products: essential prime implicants first, then greedy cover of the rest.
 *
 * @param {number[]} onSet minterm indexes
 * @param {number[]} dontCare don't-care indexes
 * @param {number} n number of variables
 * @returns {string[]} chosen implicants, sorted
 */
export function minimize(onSet, dontCare, n) {
    if (!onSet.length) {
        return [];
    }
    const primes = primeImplicants(onSet, dontCare, n);
    const chosen = new Set();
    let left = onSet.slice();
    for (const m of onSet) {
        const cover = primes.filter((p) => covers(p, m, n));
        if (cover.length === 1) {
            chosen.add(cover[0]);
        }
    }
    left = left.filter((m) => ![...chosen].some((p) => covers(p, m, n)));
    while (left.length) {
        let best = null;
        let bestCount = -1;
        for (const p of primes) {
            const count = left.filter((m) => covers(p, m, n)).length;
            if (count > bestCount) {
                best = p;
                bestCount = count;
            }
        }
        chosen.add(best);
        left = left.filter((m) => !covers(best, m, n));
    }
    return [...chosen].sort((a, b) => a.replace(/-/g, '2').localeCompare(b.replace(/-/g, '2')));
}

/**
 * Product term of an implicant: A'·B.
 *
 * @param {string} implicant string over 0, 1, -
 * @param {string[]} labels variable labels
 * @returns {string}
 */
function productTerm(implicant, labels) {
    const literals = [];
    [...implicant].forEach((c, i) => {
        if (c !== '-') {
            literals.push(labels[i] + (c === '0' ? "'" : ''));
        }
    });
    return literals.length ? literals.join('·') : '1';
}

/**
 * Sum term of a maxterm index: (A + B').
 *
 * @param {number} index row index
 * @param {string[]} labels variable labels
 * @returns {string}
 */
function sumTerm(index, labels) {
    const bits = index.toString(2).padStart(labels.length, '0');
    return '(' + labels.map((l, i) => l + (bits[i] === '1' ? "'" : '')).join(' + ') + ')';
}

/**
 * Boolean expressions of one output column of a table. Rows with X are treated as don't-care for the minimal form
 * and are left out of the canonical forms.
 *
 * @param {object} table result of buildTable
 * @param {number} column index of the output
 * @returns {{sop: string, pos: string, minimal: string}}
 */
export function expressions(table, column) {
    const labels = table.inputs.map((i) => i.label);
    const n = labels.length;
    const ones = [];
    const zeros = [];
    const unknown = [];
    table.rows.forEach((row, index) => {
        const v = row.outs[column];
        if (v === 1) {
            ones.push(index);
        } else if (v === 0) {
            zeros.push(index);
        } else {
            unknown.push(index);
        }
    });
    const sop = ones.length ? ones.map((m) => productTerm(m.toString(2).padStart(n, '0'), labels)).join(' + ') : '0';
    const pos = zeros.length ? zeros.map((m) => sumTerm(m, labels)).join('·') : '1';
    let minimal;
    if (!ones.length) {
        minimal = '0';
    } else if (ones.length + unknown.length === table.rows.length) {
        minimal = '1';
    } else {
        minimal = minimize(ones, unknown, n).map((p) => productTerm(p, labels)).join(' + ');
    }
    return {sop, pos, minimal};
}

/**
 * Karnaugh map of one output with the groups of the minimal sum of products (2 to 4 variables).
 *
 * @param {object} table result of buildTable
 * @param {number} column index of the output
 * @returns {{rowVars: string, colVars: string, colCodes: string[], rows: object[], terms: object[]}|null} null when the
 *     table has fewer than 2 or more than 4 inputs
 */
export function karnaugh(table, column) {
    const labels = table.inputs.map((i) => i.label);
    const n = labels.length;
    if (n < 2 || n > MAX_KARNAUGH_INPUTS) {
        return null;
    }
    const rowBits = Math.floor(n / 2);
    const colBits = n - rowBits;
    const rowCodes = GRAY[rowBits];
    const colCodes = GRAY[colBits];
    const ones = [];
    const unknown = [];
    table.rows.forEach((row, index) => {
        if (row.outs[column] === 1) {
            ones.push(index);
        } else if (row.outs[column] !== 0) {
            unknown.push(index);
        }
    });
    const everything = ones.length > 0 && ones.length + unknown.length === table.rows.length;
    const implicants = everything ? ['-'.repeat(n)] : minimize(ones, unknown, n);
    const terms = implicants.map((p, index) => ({index, cls: 'g' + (index % 6), text: productTerm(p, labels)}));
    const rows = rowCodes.map((rowCode) => ({
        code: rowCode,
        cells: colCodes.map((colCode) => {
            const index = parseInt(rowCode + colCode, 2);
            const groups = [];
            implicants.forEach((p, k) => {
                if (covers(p, index, n)) {
                    groups.push({cls: 'g' + (k % 6)});
                }
            });
            return {v: table.rows[index].outs[column], groups, first: groups.length ? groups[0].cls : ''};
        }),
    }));
    return {
        rowVars: labels.slice(0, rowBits).join(''),
        colVars: labels.slice(rowBits).join(''),
        colCodes,
        rows,
        terms,
    };
}
