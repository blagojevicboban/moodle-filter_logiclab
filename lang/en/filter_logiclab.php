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
$string['dc_col_component'] = 'Component';
$string['dc_col_current'] = 'Current';
$string['dc_col_state'] = 'State';
$string['dc_col_voltage'] = 'Voltage';
$string['dc_led_lit'] = 'Lit';
$string['dc_led_off'] = 'Off';
$string['dc_led_overcurrent'] = 'Overcurrent!';
$string['dc_table_caption'] = 'DC measurements';
$string['delete'] = 'Delete';
$string['exitfullscreen'] = 'Exit full screen';
$string['export'] = 'Export JSON';
$string['export_png'] = 'Export PNG';
$string['export_svg'] = 'Export SVG';
$string['export_verilog'] = 'Export Verilog';
$string['expr_min'] = 'Minimal sum of products';
$string['expr_pos'] = 'Product of sums (canonical)';
$string['expr_sop'] = 'Sum of products (canonical)';
$string['filtername'] = 'LogicLab Viewer';
$string['fit'] = 'Fit to view';
$string['fullscreen'] = 'Full screen';
$string['group_arith'] = 'Arithmetic circuits';
$string['group_basic'] = 'Basic gates and Boolean algebra';
$string['group_blocks'] = 'Arithmetic and memory blocks';
$string['group_bus'] = 'Buses';
$string['group_dc'] = 'LogicLab DC mode';
$string['group_debug'] = 'Find the fault';
$string['group_gates'] = 'Gates';
$string['group_ic'] = 'Integrated circuits';
$string['group_inputs'] = 'Inputs';
$string['group_memory'] = 'Flip-flops and latches';
$string['group_msi'] = 'Combinational blocks';
$string['group_other'] = 'Other';
$string['group_outputs'] = 'Outputs';
$string['group_project'] = 'Practical projects';
$string['group_seq'] = 'Sequential circuits';
$string['ic_name'] = 'IC name';
$string['import'] = 'Import JSON';
$string['init_unknown'] = 'Unknown (X)';
$string['inspector'] = 'Properties';
$string['kmap'] = 'Karnaugh map';
$string['locked'] = 'This component is locked.';
$string['no_table_inputs'] = 'A truth table needs one to six input switches and at least one output LED.';
$string['no_table_sequential'] = 'A truth table is available for combinational circuits only.';
$string['node_aria'] = '{$a->type} {$a->label}, value {$a->value}';
$string['nothing_selected'] = 'Select a component or a wire.';
$string['output'] = 'Output';
$string['palette'] = 'Components';
$string['pluginname'] = 'LogicLab Viewer';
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
$string['preset_p09_adder_2bit_desc'] = 'Adds the two-bit numbers A1A0 and B1B0. A half adder for the low bit and a full adder for the high bit.';
$string['preset_p09_adder_2bit_title'] = '2-bit adder';
$string['preset_p10_adder_4bit_desc'] = 'Four full adders in a chain: the carry ripples from the lowest bit to the highest. Set A, B and the carry in.';
$string['preset_p10_adder_4bit_title'] = '4-bit ripple-carry adder';
$string['preset_p11_comparator_2bit_desc'] = 'Compares A1A0 with B1B0: exactly one of the LEDs A greater, equal, A smaller is lit.';
$string['preset_p11_comparator_2bit_title'] = '2-bit comparator';
$string['preset_p12_mux_2to1_desc'] = 'S selects which input reaches Y: A when S is 0, B when S is 1.';
$string['preset_p12_mux_2to1_title'] = 'Multiplexer 2:1';
$string['preset_p13_mux_4to1_desc'] = 'S1 and S0 choose which of D0 to D3 reaches Y. Change the data switches to realise any function of S1 and S0.';
$string['preset_p13_mux_4to1_title'] = 'Multiplexer 4:1';
$string['preset_p14_decoder_2to4_desc'] = 'Exactly one of Y0 to Y3 is 1 for the address A1A0, but only while EN is 1.';
$string['preset_p14_decoder_2to4_title'] = 'Decoder 2 to 4 with enable';
$string['preset_p15_bcd_7seg_desc'] = 'Set a BCD digit 0 to 9 with the four switches and the display shows it. The logic was minimised from the truth table; codes 10 to 15 are don\'t cares.';
$string['preset_p15_bcd_7seg_title'] = 'BCD to seven-segment';
$string['preset_p16_majority_desc'] = 'The output is 1 when at least two of the three inputs are 1.';
$string['preset_p16_majority_title'] = 'Majority voter';
$string['preset_p17_sr_latch_desc'] = 'Top: NOR latch (active high S and R). Bottom: NAND latch (active low). Try S and R both active, then release.';
$string['preset_p17_sr_latch_title'] = 'SR latch';
$string['preset_p18_d_flip_flop_desc'] = 'Q copies D on the rising edge of CLK (use Clock pulse). Q is unknown until the first edge.';
$string['preset_p18_d_flip_flop_title'] = 'D flip-flop';
$string['preset_p19_jk_flip_flop_desc'] = 'J=1,K=0 sets, J=0,K=1 resets, J=K=0 holds and J=K=1 toggles on every clock pulse.';
$string['preset_p19_jk_flip_flop_title'] = 'JK flip-flop';
$string['preset_p20_ripple_counter_2bit_desc'] = 'The second flip-flop is clocked by the inverted output of the first. Use Clock pulse and read Q1 Q0: 00, 01, 10, 11, 00.';
$string['preset_p20_ripple_counter_2bit_title'] = '2-bit ripple counter';
$string['preset_p21_sync_counter_3bit_desc'] = 'All flip-flops share one clock; gates in front of the D inputs make the counter count 000 to 111.';
$string['preset_p21_sync_counter_3bit_title'] = '3-bit synchronous counter';
$string['preset_p22_shift_register_desc'] = 'Four D flip-flops: every clock pulse moves the bit one place to the right.';
$string['preset_p22_shift_register_title'] = 'Shift register';
$string['preset_p23_code_lock_desc'] = 'The lock opens only for the code 1010. Each switch is compared with a constant by an XNOR gate and an AND gate checks all four.';
$string['preset_p23_code_lock_title'] = 'Electronic lock';
$string['preset_p24_traffic_light_desc'] = 'A 2-bit counter steps through green, yellow, red, red and yellow with every clock pulse.';
$string['preset_p24_traffic_light_title'] = 'Traffic light';
$string['preset_p25_alarm_desc'] = 'The alarm triggers when the system is armed and the door or a window opens, and stays on until RESET. Press RESET once to start.';
$string['preset_p25_alarm_title'] = 'Alarm system';
$string['preset_p26_fix_full_adder_desc'] = 'This full adder gives wrong results for some inputs. Compare the truth table with 1+1+1 = 11 in binary and replace the faulty gates.';
$string['preset_p26_fix_full_adder_title'] = 'Find the fault: broken full adder';
$string['preset_p27_fix_counter_desc'] = 'The counter should count up 00, 01, 10, 11 but counts down. Find the wrong connection and fix it.';
$string['preset_p27_fix_counter_title'] = 'Find the fault: miswired counter';
$string['preset_p28_tristate_bus_desc'] = 'Two sources share one wire through tri-state buffers. Only one enable may be 1: a disabled buffer lets go of the wire (Z). Switch both enables on with different data and the bus becomes X.';
$string['preset_p28_tristate_bus_title'] = 'Shared bus with tri-state buffers';
$string['preset_p29_ic_full_adder_desc'] = 'The half adder is an integrated circuit used twice. Click an IC and look at its pins: the circuit inside behaves exactly like the drawing of the half adder exercise.';
$string['preset_p29_ic_full_adder_title'] = 'Full adder from two half-adder ICs';
$string['preset_p30_bus_inverter_desc'] = 'A bus carries four bits on one wire. The splitter separates them, four NOT gates invert them and the merger puts them back. Click the bus input D to count up.';
$string['preset_p30_bus_inverter_title'] = 'Inverting a four-bit bus';
$string['preset_p31_alu_desc'] = 'One block that adds, subtracts, ANDs, ORs, XORs, inverts A, adds one to A or passes A, chosen by OP from 0 to 7. Click A, B and OP to count up and watch Y, the carry and the zero flag.';
$string['preset_p31_alu_title'] = 'Four-bit ALU';
$string['preset_p32_ram_desc'] = 'Set the address ADDR and the data DIN, turn WE on and press the clock: the word is stored. Read it back at DOUT, it is shown at once. All words start at 0.';
$string['preset_p32_ram_title'] = 'Memory of four words';
$string['preset_p33_rom_display_desc'] = 'The ROM holds the segment pattern of each digit. Click D to count from 0 to 9 and the display shows the digit; the words are in the properties of the ROM.';
$string['preset_p33_rom_display_title'] = 'ROM that drives a seven-segment display';
$string['preset_p34_dc_ohms_law_desc'] = 'A 5 V source drives a 1 kΩ resistor. Change the voltage or resistance and verify I = V / R on the ammeter and voltmeter.';
$string['preset_p34_dc_ohms_law_title'] = 'DC: Ohm\'s law';
$string['preset_p35_dc_voltage_divider_desc'] = '10 V splits across 1 kΩ and 3 kΩ in series. The voltmeter reads 7.5 V across R2 (Kirchhoff\'s voltage law).';
$string['preset_p35_dc_voltage_divider_title'] = 'DC: Voltage divider';
$string['preset_p36_dc_parallel_kcl_desc'] = '12 V drives 600 Ω (20 mA) and 300 Ω (40 mA) in parallel. The total ammeter reads 60 mA = I1 + I2.';
$string['preset_p36_dc_parallel_kcl_title'] = 'DC: Parallel branches (Kirchhoff\'s current law)';
$string['preset_p37_dc_led_switch_desc'] = 'Click the switch to turn the LED on or off. Lower R1 below 100 Ω to see the overcurrent warning.';
$string['preset_p37_dc_led_switch_title'] = 'DC: LED with switch and resistor';
$string['privacy:metadata'] = 'The LogicLab Viewer filter does not store any personal data.';
$string['prop_addrwidth'] = 'Address bits';
$string['prop_busvalue'] = 'Value (decimal)';
$string['prop_closed'] = 'Switch state';
$string['prop_contents'] = 'Contents (decimal words, comma separated)';
$string['prop_datawidth'] = 'Data bits';
$string['prop_init'] = 'Power-up value';
$string['prop_inputs'] = 'Number of inputs';
$string['prop_label'] = 'Label';
$string['prop_locked'] = 'Locked (students cannot move, change or delete it)';
$string['prop_resistance'] = 'Resistance (Ω)';
$string['prop_value'] = 'Value';
$string['prop_vf'] = 'Forward voltage Vf (V)';
$string['prop_voltage'] = 'Voltage (V)';
$string['prop_width'] = 'Bus width (bits)';
$string['redo'] = 'Redo';
$string['reset'] = 'Reset circuit';
$string['save_ic'] = 'Save as IC';
$string['status_contents_invalid'] = 'The contents were not accepted: at most {$a} words, each a whole number from 0 to the largest value of the data bits.';
$string['status_dc_no_ground'] = 'Add a Ground (0 V) component so the DC circuit has a reference node.';
$string['status_dc_overcurrent'] = 'LED overcurrent warning: add or increase a series resistor.';
$string['status_dc_short'] = 'Short circuit detected: check voltage sources and ammeters.';
$string['status_ic_invalid'] = 'To save an IC, name it and give the circuit at least one input and one output without errors.';
$string['status_ic_saved'] = 'Saved the integrated circuit {$a}.';
$string['status_import_error'] = 'This file is not a valid LogicLab circuit ({$a}).';
$string['status_imported'] = 'Circuit imported.';
$string['status_oscillation'] = 'The circuit oscillates: the changing signals are shown as unknown (X).';
$string['status_reset'] = 'Circuit reset to its power-up state.';
$string['status_stable'] = 'The circuit is stable after {$a} steps.';
$string['status_step'] = 'Step {$a}: the signals moved one gate further.';
$string['status_step_limit'] = 'The signals keep changing: the circuit oscillates.';
$string['status_width_mismatch'] = 'These pins carry a different number of bits and cannot be connected.';
$string['step_mode'] = 'Step by step';
$string['step_next'] = 'Next step';
$string['switch_closed'] = 'Closed';
$string['switch_open'] = 'Open';
$string['symbols_iec'] = 'IEC symbols';
$string['theme_contrast'] = 'high contrast';
$string['theme_dark'] = 'dark';
$string['theme_light'] = 'light';
$string['tick'] = 'Clock pulse';
$string['timing'] = 'Timing diagram';
$string['timing_clear'] = 'Clear the diagram';
$string['toggletheme'] = 'Colour theme';
$string['toolbar'] = 'LogicLab toolbar';
$string['truth_table'] = 'Truth table';
$string['type_ALU'] = 'ALU';
$string['type_AND'] = 'AND gate';
$string['type_BUFFER'] = 'Buffer';
$string['type_BUS_INPUT'] = 'Bus input';
$string['type_BUS_OUTPUT'] = 'Bus output';
$string['type_CLOCK'] = 'Clock';
$string['type_CONST_0'] = 'Constant 0';
$string['type_CONST_1'] = 'Constant 1';
$string['type_DC_AMMETER'] = 'Ammeter';
$string['type_DC_GROUND'] = 'Ground (0 V)';
$string['type_DC_LED'] = 'LED';
$string['type_DC_RESISTOR'] = 'Resistor';
$string['type_DC_SOURCE'] = 'DC voltage source';
$string['type_DC_SWITCH'] = 'Switch';
$string['type_DC_VOLTMETER'] = 'Voltmeter';
$string['type_D_FF'] = 'D flip-flop';
$string['type_INPUT'] = 'Input switch';
$string['type_JK_FF'] = 'JK flip-flop';
$string['type_JUNCTION'] = 'Bus junction';
$string['type_MERGER'] = 'Bus merger';
$string['type_NAND'] = 'NAND gate';
$string['type_NOR'] = 'NOR gate';
$string['type_NOT'] = 'NOT gate';
$string['type_NOTE'] = 'Note';
$string['type_OR'] = 'OR gate';
$string['type_OUTPUT'] = 'Output LED';
$string['type_RAM'] = 'RAM';
$string['type_ROM'] = 'ROM';
$string['type_SEVEN_SEG'] = 'Seven-segment display';
$string['type_SPLITTER'] = 'Bus splitter';
$string['type_SR_LATCH'] = 'SR latch';
$string['type_SUBCIRCUIT'] = 'Integrated circuit';
$string['type_TRISTATE'] = 'Tri-state buffer';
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
