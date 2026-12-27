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
 * Test runs: truth tables and clocked sequences (docs/SEMANTICS.md section 6).
 *
 * @module     filter_logiclab/engine/runner-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {validate, analyse} from './circuit-lazy';
import {Simulator} from './simulator-lazy';
import {expressionTable} from './expression-lazy';

/**
 * Evaluate every combination of the listed inputs, each from power-up.
 *
 * @param {Simulator} sim
 * @param {{inputs: string[], outputs: string[]}} run
 * @returns {{rows: object[]}}
 */
function truthTable(sim, run) {
    const rows = [];
    const n = run.inputs.length;
    for (let i = 0; i < Math.pow(2, n); i++) {
        sim.powerUp();
        const row = {'in': {}, out: {}, osc: false};
        run.inputs.forEach((id, idx) => {
            const v = Math.floor(i / Math.pow(2, n - 1 - idx)) % 2;
            row.in[id] = v;
            sim.setInput(id, v);
        });
        row.osc = sim.settle();
        run.outputs.forEach((id) => {
            row.out[id] = sim.output(id);
        });
        rows.push(row);
    }
    return {rows};
}

/**
 * One continuous clocked run from power-up.
 *
 * @param {Simulator} sim
 * @param {{clock: (string|null), outputs: string[], steps: object[]}} run
 * @returns {{steps: object[]}}
 */
function sequence(sim, run) {
    sim.powerUp();
    const steps = [];
    for (const step of run.steps) {
        let osc = false;
        for (const [id, v] of Object.entries(step.set || {})) {
            sim.setInput(id, v);
        }
        osc = sim.settle() || osc;
        if (step.clock === 'pulse' || step.clock === 'rise') {
            sim.setInput(run.clock, 1);
            osc = sim.settle() || osc;
        }
        if (step.clock === 'pulse' || step.clock === 'fall') {
            sim.setInput(run.clock, 0);
            osc = sim.settle() || osc;
        }
        const out = {};
        run.outputs.forEach((id) => {
            out[id] = sim.output(id);
        });
        steps.push({out, osc});
    }
    return {steps};
}

/**
 * Run one golden-style case: validate, then validate/analysis/truth_table/sequence.
 *
 * @param {{circuit: object, run: object}} testCase
 * @returns {object} result in the shape of the corpus `expected`
 */
export function runCase(testCase) {
    if (testCase.run.type === 'expr') {
        return expressionTable(testCase.run.text, testCase.run.vars);
    }
    const error = validate(testCase.circuit);
    if (error) {
        return {valid: false, error};
    }
    const run = testCase.run;
    if (run.type === 'validate') {
        return {valid: true};
    }
    if (run.type === 'analysis') {
        return analyse(testCase.circuit);
    }
    const sim = new Simulator(testCase.circuit);
    return run.type === 'truth_table' ? truthTable(sim, run) : sequence(sim, run);
}
