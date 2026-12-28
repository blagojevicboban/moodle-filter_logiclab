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
 * @module     filter_logiclab/ui/strings-lazy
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
    type_SEVEN_SEG: 'Seven-segment display',
    type_AND: 'AND gate',
    type_OR: 'OR gate',
    type_NOT: 'NOT gate',
    type_NAND: 'NAND gate',
    type_NOR: 'NOR gate',
    type_XOR: 'XOR gate',
    type_XNOR: 'XNOR gate',
    type_BUFFER: 'Buffer',
    type_TRISTATE: 'Tri-state buffer',
    type_JUNCTION: 'Bus junction',
    type_BUS_INPUT: 'Bus input',
    type_BUS_OUTPUT: 'Bus output',
    type_SPLITTER: 'Bus splitter',
    type_MERGER: 'Bus merger',
    type_SUBCIRCUIT: 'Integrated circuit',
    type_ALU: 'ALU',
    type_RAM: 'RAM',
    type_ROM: 'ROM',
    group_blocks: 'Arithmetic and memory blocks',
    prop_addrwidth: 'Address bits',
    prop_datawidth: 'Data bits',
    prop_contents: 'Contents (decimal words, comma separated)',
    status_contents_invalid: 'The contents were not accepted: at most {$a} words, each a whole number from 0 to the largest value of the data bits.',
    group_bus: 'Buses',
    group_ic: 'Integrated circuits',
    prop_width: 'Bus width (bits)',
    prop_busvalue: 'Value (decimal)',
    save_ic: 'Save as IC',
    ic_name: 'IC name',
    status_ic_saved: 'Saved the integrated circuit {$a}.',
    status_ic_invalid: 'To save an IC, name it and give the circuit at least one input and one output without errors.',
    status_width_mismatch: 'These pins carry a different number of bits and cannot be connected.',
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
    preset_p28_tristate_bus_title: 'Shared bus with tri-state buffers',
    preset_p28_tristate_bus_desc: 'Two sources share one wire through tri-state buffers. Only one enable may be 1: a disabled buffer lets go of the wire (Z). Switch both enables on with different data and the bus becomes X.',
    preset_p29_ic_full_adder_title: 'Full adder from two half-adder ICs',
    preset_p29_ic_full_adder_desc: 'The half adder is an integrated circuit used twice. Click an IC and look at its pins: the circuit inside behaves exactly like the drawing of the half adder exercise.',
    preset_p30_bus_inverter_title: 'Inverting a four-bit bus',
    preset_p30_bus_inverter_desc: 'A bus carries four bits on one wire. The splitter separates them, four NOT gates invert them and the merger puts them back. Click the bus input D to count up.',
    preset_p31_alu_title: 'Four-bit ALU',
    preset_p31_alu_desc: 'One block that adds, subtracts, ANDs, ORs, XORs, inverts A, adds one to A or passes A, chosen by OP from 0 to 7. Click A, B and OP to count up and watch Y, the carry and the zero flag.',
    preset_p32_ram_title: 'Memory of four words',
    preset_p32_ram_desc: 'Set the address ADDR and the data DIN, turn WE on and press the clock: the word is stored. Read it back at DOUT, it is shown at once. All words start at 0.',
    preset_p33_rom_display_title: 'ROM that drives a seven-segment display',
    preset_p33_rom_display_desc: 'The ROM holds the segment pattern of each digit. Click D to count from 0 to 9 and the display shows the digit; the words are in the properties of the ROM.',
    preset_p09_adder_2bit_title: '2-bit adder',
    preset_p09_adder_2bit_desc: 'Adds the two-bit numbers A1A0 and B1B0. A half adder for the low bit and a full adder for the high bit.',
    preset_p10_adder_4bit_title: '4-bit ripple-carry adder',
    preset_p10_adder_4bit_desc: 'Four full adders in a chain: the carry ripples from the lowest bit to the highest. Set A, B and the carry in.',
    preset_p11_comparator_2bit_title: '2-bit comparator',
    preset_p11_comparator_2bit_desc: 'Compares A1A0 with B1B0: exactly one of the LEDs A greater, equal, A smaller is lit.',
    preset_p13_mux_4to1_title: 'Multiplexer 4:1',
    preset_p13_mux_4to1_desc: 'S1 and S0 choose which of D0 to D3 reaches Y. Change the data switches to realise any function of S1 and S0.',
    preset_p14_decoder_2to4_title: 'Decoder 2 to 4 with enable',
    preset_p14_decoder_2to4_desc: 'Exactly one of Y0 to Y3 is 1 for the address A1A0, but only while EN is 1.',
    preset_p15_bcd_7seg_title: 'BCD to seven-segment',
    preset_p15_bcd_7seg_desc: 'Set a BCD digit 0 to 9 with the four switches and the display shows it. The logic was minimised from the truth table; codes 10 to 15 are don\'t cares.',
    preset_p16_majority_title: 'Majority voter',
    preset_p16_majority_desc: 'The output is 1 when at least two of the three inputs are 1.',
    preset_p19_jk_flip_flop_title: 'JK flip-flop',
    preset_p19_jk_flip_flop_desc: 'J=1,K=0 sets, J=0,K=1 resets, J=K=0 holds and J=K=1 toggles on every clock pulse.',
    preset_p20_ripple_counter_2bit_title: '2-bit ripple counter',
    preset_p20_ripple_counter_2bit_desc: 'The second flip-flop is clocked by the inverted output of the first. Use Clock pulse and read Q1 Q0: 00, 01, 10, 11, 00.',
    preset_p21_sync_counter_3bit_title: '3-bit synchronous counter',
    preset_p21_sync_counter_3bit_desc: 'All flip-flops share one clock; gates in front of the D inputs make the counter count 000 to 111.',
    preset_p23_code_lock_title: 'Electronic lock',
    preset_p23_code_lock_desc: 'The lock opens only for the code 1010. Each switch is compared with a constant by an XNOR gate and an AND gate checks all four.',
    preset_p24_traffic_light_title: 'Traffic light',
    preset_p24_traffic_light_desc: 'A 2-bit counter steps through green, yellow, red, red and yellow with every clock pulse.',
    preset_p25_alarm_title: 'Alarm system',
    preset_p25_alarm_desc: 'The alarm triggers when the system is armed and the door or a window opens, and stays on until RESET. Press RESET once to start.',
    preset_p26_fix_full_adder_title: 'Find the fault: broken full adder',
    preset_p26_fix_full_adder_desc: 'This full adder gives wrong results for some inputs. Compare the truth table with 1+1+1 = 11 in binary and replace the faulty gates.',
    preset_p27_fix_counter_title: 'Find the fault: miswired counter',
    preset_p27_fix_counter_desc: 'The counter should count up 00, 01, 10, 11 but counts down. Find the wrong connection and fix it.',
    group_project: 'Practical projects',
    group_debug: 'Find the fault',
    toolbar: 'LogicLab toolbar',
    undo: 'Undo',
    redo: 'Redo',
    zoom_in: 'Zoom in',
    zoom_out: 'Zoom out',
    fit: 'Fit to view',
    fullscreen: 'Full screen',
    exitfullscreen: 'Exit full screen',
    toggletheme: 'Colour theme',
    theme_light: 'light',
    theme_dark: 'dark',
    theme_contrast: 'high contrast',
    tick: 'Clock pulse',
    auto_clock: 'Auto clock',
    reset: 'Reset circuit',
    rotate: 'Rotate 90\u00b0',
    step_mode: 'Step by step',
    step_next: 'Next step',
    status_step: 'Step {$a}: the signals moved one gate further.',
    status_stable: 'The circuit is stable after {$a} steps.',
    status_step_limit: 'The signals keep changing: the circuit oscillates.',
    'symbols_iec': 'IEC symbols',
    'export': 'Export JSON',
    'export_menu': 'Export / Import',
    'export_svg': 'Export SVG',
    'export_png': 'Export PNG',
    'export_verilog': 'Export Verilog',
    'import': 'Import JSON',
    preset: 'Exercise',
    palette: 'Components',
    palette_search: 'Filter components...',
    add_component: 'Add {$a}',
    inspector: 'Properties',
    nothing_selected: 'Select a component or a wire.',
    prop_label: 'Label',
    prop_locked: 'Locked (students cannot move, change or delete it)',
    wire_auto_route: 'Auto-route wire',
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
    kmap: 'Karnaugh map',
    timing: 'Timing diagram',
    timing_clear: 'Clear the diagram',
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
    circuit_bad_contents: 'the contents of a ROM are not valid',
    circuit_bad_ic: 'the definition of an integrated circuit is not valid',
    circuit_bad_pin: 'a wire leads to a pin that does not exist',
    circuit_bad_prop: 'a value of a component is outside the allowed range',
    circuit_bad_width: 'the width of a bus is not allowed',
    circuit_duplicate_id: 'two components or wires have the same id',
    circuit_json: 'it is not JSON text',
    circuit_limit: 'it has too many components or wires',
    circuit_multi_driver: 'two outputs are connected to the same input',
    circuit_recursion: 'an integrated circuit contains itself',
    circuit_schema: 'the format of the data is not known',
    circuit_unknown_ic: 'the definition of an integrated circuit is missing',
    circuit_unknown_type: 'it has a component of an unknown type',
    circuit_width: 'a wire connects a bus with a pin of another width',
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
    type_DC_SOURCE: 'DC voltage source',
    type_DC_GROUND: 'Ground (0 V)',
    type_DC_RESISTOR: 'Resistor',
    type_DC_SWITCH: 'Switch',
    type_DC_LED: 'LED',
    type_DC_VOLTMETER: 'Voltmeter',
    type_DC_AMMETER: 'Ammeter',
    group_dc: 'LogicLab DC mode',
    prop_voltage: 'Voltage (V)',
    prop_resistance: 'Resistance (Ω)',
    prop_closed: 'Switch state',
    switch_open: 'Open',
    switch_closed: 'Closed',
    prop_vf: 'Forward voltage Vf (V)',
    dc_table_caption: 'DC measurements',
    dc_col_component: 'Component',
    dc_col_voltage: 'Voltage',
    dc_col_current: 'Current',
    dc_col_state: 'State',
    dc_led_lit: 'Lit',
    dc_led_off: 'Off',
    dc_led_overcurrent: 'Overcurrent!',
    status_dc_no_ground: 'Add a Ground (0 V) component so the DC circuit has a reference node.',
    status_dc_short: 'Short circuit detected: check voltage sources and ammeters.',
    status_dc_overcurrent: 'LED overcurrent warning: add or increase a series resistor.',
    preset_p34_dc_ohms_law_title: 'DC: Ohm\'s law',
    preset_p34_dc_ohms_law_desc: 'A 5 V source drives a 1 kΩ resistor. Change the voltage or resistance and verify I = V / R on the ammeter and voltmeter.',
    preset_p35_dc_voltage_divider_title: 'DC: Voltage divider',
    preset_p35_dc_voltage_divider_desc: '10 V splits across 1 kΩ and 3 kΩ in series. The voltmeter reads 7.5 V across R2 (Kirchhoff\'s voltage law).',
    preset_p36_dc_parallel_kcl_title: 'DC: Parallel branches (Kirchhoff\'s current law)',
    preset_p36_dc_parallel_kcl_desc: '12 V drives 600 Ω (20 mA) and 300 Ω (40 mA) in parallel. The total ammeter reads 60 mA = I1 + I2.',
    preset_p37_dc_led_switch_title: 'DC: LED with switch and resistor',
    preset_p37_dc_led_switch_desc: 'Click the switch to turn the LED on or off. Lower R1 below 100 Ω to see the overcurrent warning.',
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
