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
 * Analysis panel template context builder for filter_logiclab (truth table, Karnaugh map,
 * Boolean expressions and DC measurements table; extracted from workspace-lazy).
 *
 * @module     filter_logiclab/ui/analysis-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {t} from './strings-lazy';
import {SEQUENTIAL} from '../engine/gates-lazy';
import {buildTable, expressions, currentRow, karnaugh} from '../engine/analyzer-lazy';
import {isDcCircuit, DC_TYPES, dcProps} from '../engine/dc-lazy';

/**
 * Build the complete Mustache template context for filter_logiclab/analysis.
 *
 * @param {object} state workspace state {circuit, dcResult, exprOutput, statusText}
 * @returns {object}
 */
export function buildAnalysisContext(state) {
    const {circuit, dcResult, exprOutput, statusText} = state;
    if (isDcCircuit(circuit)) {
        if (!dcResult || dcResult.status !== 'ok') {
            return {hasTable: false, hasDcTable: false, message: statusText};
        }
        const fmtI = (a) => (Math.abs(a) < 1 && Math.abs(a) >= 0.0001
            ? Number((a * 1000).toFixed(2)) + ' mA' : Number(a.toFixed(3)) + ' A');
        const dcRows = circuit.nodes.filter((n) => DC_TYPES.includes(n.type) && n.type !== 'DC_GROUND').map((n) => {
            const v = dcResult.voltages[n.id] || 0;
            const cur = dcResult.currents[n.id] || 0;
            let stateText = '';
            let warn = false;
            if (n.type === 'DC_LED' && dcResult.leds[n.id]) {
                const info = dcResult.leds[n.id];
                warn = info.overcurrent;
                stateText = info.overcurrent ? t('dc_led_overcurrent') : t(info.lit ? 'dc_led_lit' : 'dc_led_off');
            } else if (n.type === 'DC_SWITCH') {
                stateText = t(dcProps(n).closed === 1 ? 'switch_closed' : 'switch_open');
            }
            return {
                label: n.label || n.id,
                voltage: Number(v.toFixed(3)) + ' V',
                current: fmtI(cur),
                state: stateText,
                warn,
            };
        });
        return {hasTable: false, hasDcTable: dcRows.length > 0, dcRows, message: ''};
    }
    const table = buildTable(circuit);
    if (!table) {
        const sequential = circuit.nodes.some((n) => SEQUENTIAL.includes(n.type));
        return {hasTable: false, hasDcTable: false, message: t(sequential ? 'no_table_sequential' : 'no_table_inputs')};
    }
    const findNode = (id) => circuit.nodes.find((n) => n.id === id);
    const bits = table.inputs.map((i) => (findNode(i.id).props && findNode(i.id).props.value ? 1 : 0));
    const current = currentRow(table, bits);
    const column = Math.min(exprOutput, table.outputs.length - 1);
    const expr = expressions(table, column);
    return {
        hasTable: true,
        inputs: table.inputs,
        outputs: table.outputs,
        rows: table.rows.map((row, i) => ({
            current: i === current,
            bits: row.bits.map((v) => ({v})),
            outs: row.outs.map((v) => ({v})),
        })),
        outputOptions: table.outputs.map((o, i) => ({value: i, label: o.label, selected: i === column})),
        sop: expr.sop,
        pos: expr.pos,
        minimal: expr.minimal,
        kmap: karnaugh(table, column),
    };
}
