<?php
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
 * Strings for component 'filter_logiclab', language 'en'.
 *
 * @package    filter_logiclab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['add_component'] = 'Add {$a}';
$string['analysis'] = 'Analysis';
$string['auto_clock'] = 'Auto clock';
$string['canvas_label'] = 'Circuit drawing area. Select a component, then use the properties panel to connect its pins with the keyboard.';
$string['connect_pin'] = 'Input {$a} is connected to';
$string['current_row'] = 'current row';
$string['delete'] = 'Delete';
$string['export'] = 'Export JSON';
$string['expr_min'] = 'Minimal sum of products';
$string['expr_pos'] = 'Product of sums (canonical)';
$string['expr_sop'] = 'Sum of products (canonical)';
$string['filtername'] = 'LogicLab Digital Logic Simulator';
$string['fit'] = 'Fit to view';
$string['group_arith'] = 'Arithmetic circuits';
$string['group_basic'] = 'Basic gates and Boolean algebra';
$string['group_gates'] = 'Gates';
$string['group_inputs'] = 'Inputs';
$string['group_memory'] = 'Flip-flops and latches';
$string['group_msi'] = 'Combinational blocks';
$string['group_other'] = 'Other';
$string['group_outputs'] = 'Outputs';
$string['group_seq'] = 'Sequential circuits';
$string['import'] = 'Import JSON';
$string['init_unknown'] = 'Unknown (X)';
$string['inspector'] = 'Properties';
$string['locked'] = 'This component is locked.';
$string['no_table_inputs'] = 'A truth table needs one to six input switches and at least one output LED.';
$string['no_table_sequential'] = 'A truth table is available for combinational circuits only.';
$string['node_aria'] = '{$a->type} {$a->label}, value {$a->value}';
$string['nothing_selected'] = 'Select a component or a wire.';
$string['output'] = 'Output';
$string['palette'] = 'Components';
$string['pluginname'] = 'LogicLab Digital Logic Simulator';
$string['preset'] = 'Exercise';
$string['preset_p01_basic_gates_desc'] = 'Switch A and B and watch AND, OR and NOT. Open the truth table to see all rows.';
$string['preset_p01_basic_gates_title'] = 'Basic gates';
$string['preset_p02_xor_xnor_desc'] = 'XOR is 1 when the inputs differ; XNOR is 1 when they are equal. Useful as parity checks.';
$string['preset_p02_xor_xnor_title'] = 'XOR and XNOR';
$string['preset_p03_de_morgan_desc'] = 'NAND equals NOT A OR NOT B, and NOR equals NOT A AND NOT B. Compare the LEDs in pairs.';
$string['preset_p03_de_morgan_title'] = 'De Morgan laws';
$string['preset_p04_nand_universal_desc'] = 'NOT, AND and OR built from NAND gates only.';
$string['preset_p04_nand_universal_title'] = 'NAND is universal';
$string['preset_p05_nor_universal_desc'] = 'NOT, OR and AND built from NOR gates only.';
$string['preset_p05_nor_universal_title'] = 'NOR is universal';
$string['preset_p06_minimisation_desc'] = 'Four product terms reduce to the single variable C. Check the minimal expression in the analysis.';
$string['preset_p06_minimisation_title'] = 'Minimisation';
$string['preset_p07_half_adder_desc'] = 'Adds two bits: S is the sum (XOR) and C is the carry (AND).';
$string['preset_p07_half_adder_title'] = 'Half adder';
$string['preset_p08_full_adder_desc'] = 'Adds A, B and a carry in. Two half adders and an OR gate.';
$string['preset_p08_full_adder_title'] = 'Full adder';
$string['preset_p12_mux_2to1_desc'] = 'S selects which input reaches Y: A when S is 0, B when S is 1.';
$string['preset_p12_mux_2to1_title'] = 'Multiplexer 2:1';
$string['preset_p17_sr_latch_desc'] = 'Top: NOR latch (active high S and R). Bottom: NAND latch (active low). Try S and R both active, then release.';
$string['preset_p17_sr_latch_title'] = 'SR latch';
$string['preset_p18_d_flip_flop_desc'] = 'Q copies D on the rising edge of CLK (use Clock pulse). Q is unknown until the first edge.';
$string['preset_p18_d_flip_flop_title'] = 'D flip-flop';
$string['preset_p22_shift_register_desc'] = 'Four D flip-flops: every clock pulse moves the bit one place to the right.';
$string['preset_p22_shift_register_title'] = 'Shift register';
$string['privacy:metadata'] = 'The LogicLab Digital Logic Simulator filter does not store any personal data.';
$string['prop_init'] = 'Power-up value';
$string['prop_inputs'] = 'Number of inputs';
$string['prop_label'] = 'Label';
$string['prop_locked'] = 'Locked (students cannot move, change or delete it)';
$string['prop_value'] = 'Value';
$string['redo'] = 'Redo';
$string['reset'] = 'Reset circuit';
$string['status_import_error'] = 'This file is not a valid LogicLab circuit ({$a}).';
$string['status_imported'] = 'Circuit imported.';
$string['status_oscillation'] = 'The circuit oscillates: the changing signals are shown as unknown (X).';
$string['status_reset'] = 'Circuit reset to its power-up state.';
$string['tick'] = 'Clock pulse';
$string['toolbar'] = 'LogicLab toolbar';
$string['truth_table'] = 'Truth table';
$string['type_AND'] = 'AND gate';
$string['type_BUFFER'] = 'Buffer';
$string['type_CLOCK'] = 'Clock';
$string['type_CONST_0'] = 'Constant 0';
$string['type_CONST_1'] = 'Constant 1';
$string['type_D_FF'] = 'D flip-flop';
$string['type_INPUT'] = 'Input switch';
$string['type_JK_FF'] = 'JK flip-flop';
$string['type_NAND'] = 'NAND gate';
$string['type_NOR'] = 'NOR gate';
$string['type_NOT'] = 'NOT gate';
$string['type_NOTE'] = 'Note';
$string['type_OR'] = 'OR gate';
$string['type_OUTPUT'] = 'Output LED';
$string['type_SR_LATCH'] = 'SR latch';
$string['type_T_FF'] = 'T flip-flop';
$string['type_XNOR'] = 'XNOR gate';
$string['type_XOR'] = 'XOR gate';
$string['unconnected'] = '(not connected)';
$string['undo'] = 'Undo';
$string['wire_aria'] = 'Wire from {$a->from} to {$a->to}, value {$a->value}';
$string['wire_lock'] = 'Lock or unlock this wire';
$string['wire_locked_note'] = 'This wire is locked.';
$string['wire_selected'] = 'Wire from {$a->from} to {$a->to}';
$string['zoom_in'] = 'Zoom in';
$string['zoom_out'] = 'Zoom out';
