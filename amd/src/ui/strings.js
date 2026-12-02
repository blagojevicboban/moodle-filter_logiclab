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
 * Texts used by JavaScript. Only the English fallback lives here (for Node tests and as a safety net); Moodle
 * strings come from lang/en/filter_logiclab.php and replace these in langload.js. Templates use {{#str}} directly.
 *
 * @module     filter_logiclab/ui/strings
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable camelcase, max-len */
export const STR = {
    type_INPUT: 'Input switch',
    type_CLOCK: 'Clock',
    type_CONST_0: 'Constant 0',
    type_CONST_1: 'Constant 1',
    type_OUTPUT: 'Output LED',
    type_AND: 'AND gate',
    type_OR: 'OR gate',
    type_NOT: 'NOT gate',
    type_NAND: 'NAND gate',
    type_NOR: 'NOR gate',
    type_XOR: 'XOR gate',
    type_XNOR: 'XNOR gate',
    type_BUFFER: 'Buffer',
    type_SR_LATCH: 'SR latch',
    type_D_FF: 'D flip-flop',
    type_T_FF: 'T flip-flop',
    type_JK_FF: 'JK flip-flop',
    type_NOTE: 'Note',
    group_inputs: 'Inputs',
    group_outputs: 'Outputs',
    group_gates: 'Gates',
    group_memory: 'Flip-flops and latches',
    group_other: 'Other',
    group_basic: 'Basic gates and Boolean algebra',
    group_arith: 'Arithmetic circuits',
    group_msi: 'Combinational blocks',
    group_seq: 'Sequential circuits',
    toolbar: 'LogicLab toolbar',
    undo: 'Undo',
    redo: 'Redo',
    zoom_in: 'Zoom in',
    zoom_out: 'Zoom out',
    fit: 'Fit to view',
    tick: 'Clock pulse',
    auto_clock: 'Auto clock',
    reset: 'Reset circuit',
    'export': 'Export JSON',
    'import': 'Import JSON',
    preset: 'Exercise',
    palette: 'Components',
    add_component: 'Add {$a}',
    inspector: 'Properties',
    nothing_selected: 'Select a component or a wire.',
    prop_label: 'Label',
    prop_locked: 'Locked (students cannot move, change or delete it)',
    wire_lock: 'Lock or unlock this wire',
    wire_locked_note: 'This wire is locked.',
    prop_inputs: 'Number of inputs',
    prop_init: 'Power-up value',
    prop_value: 'Value',
    init_unknown: 'Unknown (X)',
    connect_pin: 'Input {$a} is connected to',
    unconnected: '(not connected)',
    'delete': 'Delete',
    locked: 'This component is locked.',
    wire_selected: 'Wire from {$a->from} to {$a->to}',
    analysis: 'Analysis',
    truth_table: 'Truth table',
    output: 'Output',
    expr_sop: 'Sum of products (canonical)',
    expr_pos: 'Product of sums (canonical)',
    expr_min: 'Minimal sum of products',
    no_table_sequential: 'A truth table is available for combinational circuits only.',
    no_table_inputs: 'A truth table needs one to six input switches and at least one output LED.',
    current_row: 'current row',
    canvas_label: 'Circuit drawing area. Select a component, then use the properties panel to connect its pins with the keyboard.',
    node_aria: '{$a->type} {$a->label}, value {$a->value}',
    wire_aria: 'Wire from {$a->from} to {$a->to}, value {$a->value}',
    status_oscillation: 'The circuit oscillates: the changing signals are shown as unknown (X).',
    status_imported: 'Circuit imported.',
    status_import_error: 'This file is not a valid LogicLab circuit ({$a}).',
    status_reset: 'Circuit reset to its power-up state.',
    preset_p01_basic_gates_title: 'Basic gates',
    preset_p01_basic_gates_desc: 'Switch A and B and watch AND, OR and NOT. Open the truth table to see all rows.',
    preset_p02_xor_xnor_title: 'XOR and XNOR',
    preset_p02_xor_xnor_desc: 'XOR is 1 when the inputs differ; XNOR is 1 when they are equal. Useful as parity checks.',
    preset_p03_de_morgan_title: 'De Morgan laws',
    preset_p03_de_morgan_desc: 'NAND equals NOT A OR NOT B, and NOR equals NOT A AND NOT B. Compare the LEDs in pairs.',
    preset_p04_nand_universal_title: 'NAND is universal',
    preset_p04_nand_universal_desc: 'NOT, AND and OR built from NAND gates only.',
    preset_p05_nor_universal_title: 'NOR is universal',
    preset_p05_nor_universal_desc: 'NOT, OR and AND built from NOR gates only.',
    preset_p06_minimisation_title: 'Minimisation',
    preset_p06_minimisation_desc: 'Four product terms reduce to the single variable C. Check the minimal expression in the analysis.',
    preset_p07_half_adder_title: 'Half adder',
    preset_p07_half_adder_desc: 'Adds two bits: S is the sum (XOR) and C is the carry (AND).',
    preset_p08_full_adder_title: 'Full adder',
    preset_p08_full_adder_desc: 'Adds A, B and a carry in. Two half adders and an OR gate.',
    preset_p12_mux_2to1_title: 'Multiplexer 2:1',
    preset_p12_mux_2to1_desc: 'S selects which input reaches Y: A when S is 0, B when S is 1.',
    preset_p17_sr_latch_title: 'SR latch',
    preset_p17_sr_latch_desc: 'Top: NOR latch (active high S and R). Bottom: NAND latch (active low). Try S and R both active, then release.',
    preset_p18_d_flip_flop_title: 'D flip-flop',
    preset_p18_d_flip_flop_desc: 'Q copies D on the rising edge of CLK (use Clock pulse). Q is unknown until the first edge.',
    preset_p22_shift_register_title: 'Shift register',
    preset_p22_shift_register_desc: 'Four D flip-flops: every clock pulse moves the bit one place to the right.',
};
/* eslint-enable camelcase, max-len */

let current = Object.assign({}, STR);

/**
 * Replace the English fallback with the strings loaded from Moodle.
 *
 * @param {object} map key to text
 */
export function setStrings(map) {
    current = Object.assign({}, STR, map);
}

/**
 * Text of a key, with {$a} / {$a->name} placeholders filled.
 *
 * @param {string} key string key
 * @param {(string|object)} [a] placeholder value or object
 * @returns {string}
 */
export function t(key, a) {
    let text = current[key] === undefined ? key : current[key];
    if (a !== undefined) {
        if (typeof a === 'object') {
            Object.keys(a).forEach((name) => {
                text = text.split('{$a->' + name + '}').join(String(a[name]));
            });
        } else {
            text = text.split('{$a}').join(String(a));
        }
    }
    return text;
}
