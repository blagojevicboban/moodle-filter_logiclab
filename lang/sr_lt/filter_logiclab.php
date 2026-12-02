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
 * Strings for component 'filter_logiclab', language 'sr_lt'.
 *
 * @package    filter_logiclab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['add_component'] = 'Dodaj {$a}';
$string['analysis'] = 'Analiza';
$string['auto_clock'] = 'Automatski takt';
$string['canvas_label'] = 'Površina za crtanje kola. Izaberite komponentu, pa u panelu svojstava povežite njene pinove tastaturom.';
$string['connect_pin'] = 'Ulaz {$a} je povezan sa';
$string['current_row'] = 'trenutni red';
$string['delete'] = 'Obriši';
$string['export'] = 'Izvezi JSON';
$string['expr_min'] = 'Minimalna suma proizvoda';
$string['expr_pos'] = 'Proizvod suma (kanonski)';
$string['expr_sop'] = 'Suma proizvoda (kanonska)';
$string['filtername'] = 'LogicLab simulator digitalne logike';
$string['fit'] = 'Prilagodi prikazu';
$string['group_arith'] = 'Aritmetička kola';
$string['group_basic'] = 'Osnovne kapije i Bulova algebra';
$string['group_gates'] = 'Kapije';
$string['group_inputs'] = 'Ulazi';
$string['group_memory'] = 'Flip-flopovi i latch-evi';
$string['group_msi'] = 'Kombinacioni blokovi';
$string['group_other'] = 'Ostalo';
$string['group_outputs'] = 'Izlazi';
$string['group_seq'] = 'Sekvencijalna kola';
$string['import'] = 'Uvezi JSON';
$string['init_unknown'] = 'Nepoznata (X)';
$string['inspector'] = 'Svojstva';
$string['locked'] = 'Ova komponenta je zaključana.';
$string['no_table_inputs'] = 'Tablica istinitosti zahteva jedan do šest ulaznih prekidača i bar jednu izlaznu LED.';
$string['no_table_sequential'] = 'Tablica istinitosti postoji samo za kombinaciona kola.';
$string['node_aria'] = '{$a->type} {$a->label}, vrednost {$a->value}';
$string['nothing_selected'] = 'Izaberite komponentu ili žicu.';
$string['output'] = 'Izlaz';
$string['palette'] = 'Komponente';
$string['pluginname'] = 'LogicLab simulator digitalne logike';
$string['preset'] = 'Vežba';
$string['preset_p01_basic_gates_desc'] = 'Menjajte prekidače A i B i posmatrajte AND, OR i NOT. Otvorite tablicu istinitosti da vidite sve redove.';
$string['preset_p01_basic_gates_title'] = 'Osnovne kapije';
$string['preset_p02_xor_xnor_desc'] = 'XOR je 1 kada se ulazi razlikuju, a XNOR kada su jednaki. Koriste se za proveru parnosti.';
$string['preset_p02_xor_xnor_title'] = 'XOR i XNOR';
$string['preset_p03_de_morgan_desc'] = 'NAND je jednako NOT A OR NOT B, a NOR je jednako NOT A AND NOT B. Uporedite LED diode u parovima.';
$string['preset_p03_de_morgan_title'] = 'De Morganovi zakoni';
$string['preset_p04_nand_universal_desc'] = 'NOT, AND i OR napravljeni samo od NAND kapija.';
$string['preset_p04_nand_universal_title'] = 'NAND je univerzalan';
$string['preset_p05_nor_universal_desc'] = 'NOT, OR i AND napravljeni samo od NOR kapija.';
$string['preset_p05_nor_universal_title'] = 'NOR je univerzalan';
$string['preset_p06_minimisation_desc'] = 'Četiri člana proizvoda svode se na jednu promenljivu C. Proverite minimalni izraz u analizi.';
$string['preset_p06_minimisation_title'] = 'Minimizacija';
$string['preset_p07_half_adder_desc'] = 'Sabira dva bita: S je zbir (XOR), a C prenos (AND).';
$string['preset_p07_half_adder_title'] = 'Polusabirač';
$string['preset_p08_full_adder_desc'] = 'Sabira A, B i ulazni prenos. Dva polusabirača i jedna OR kapija.';
$string['preset_p08_full_adder_title'] = 'Puni sabirač';
$string['preset_p12_mux_2to1_desc'] = 'S bira koji ulaz stiže na Y: A kada je S jednako 0, B kada je S jednako 1.';
$string['preset_p12_mux_2to1_title'] = 'Multiplekser 2:1';
$string['preset_p17_sr_latch_desc'] = 'Gore: NOR latch (aktivan visok nivo S i R). Dole: NAND latch (aktivan nizak nivo). Probajte da aktivirate S i R zajedno, pa ih pustite.';
$string['preset_p17_sr_latch_title'] = 'SR latch';
$string['preset_p18_d_flip_flop_desc'] = 'Q preuzima D na rastućoj ivici CLK (koristite Impuls takta). Q je nepoznat do prve ivice.';
$string['preset_p18_d_flip_flop_title'] = 'D flip-flop';
$string['preset_p22_shift_register_desc'] = 'Četiri D flip-flopa: svaki impuls takta pomera bit za jedno mesto udesno.';
$string['preset_p22_shift_register_title'] = 'Pomerački registar';
$string['privacy:metadata'] = 'Filter LogicLab simulator digitalne logike ne čuva nikakve lične podatke.';
$string['prop_init'] = 'Vrednost pri uključenju';
$string['prop_inputs'] = 'Broj ulaza';
$string['prop_label'] = 'Oznaka';
$string['prop_locked'] = 'Zaključano (studenti ne mogu da ga pomere, izmene ni obrišu)';
$string['prop_value'] = 'Vrednost';
$string['redo'] = 'Ponovi';
$string['reset'] = 'Resetuj kolo';
$string['status_import_error'] = 'Ovaj fajl nije ispravno LogicLab kolo ({$a}).';
$string['status_imported'] = 'Kolo je uvezeno.';
$string['status_oscillation'] = 'Kolo osciluje: signali koji se menjaju prikazani su kao nepoznati (X).';
$string['status_reset'] = 'Kolo je vraćeno u početno stanje.';
$string['tick'] = 'Impuls takta';
$string['toolbar'] = 'LogicLab alatna traka';
$string['truth_table'] = 'Tablica istinitosti';
$string['type_AND'] = 'AND kapija';
$string['type_BUFFER'] = 'Bafer';
$string['type_CLOCK'] = 'Takt';
$string['type_CONST_0'] = 'Konstanta 0';
$string['type_CONST_1'] = 'Konstanta 1';
$string['type_D_FF'] = 'D flip-flop';
$string['type_INPUT'] = 'Ulazni prekidač';
$string['type_JK_FF'] = 'JK flip-flop';
$string['type_NAND'] = 'NAND kapija';
$string['type_NOR'] = 'NOR kapija';
$string['type_NOT'] = 'NOT kapija';
$string['type_NOTE'] = 'Beleška';
$string['type_OR'] = 'OR kapija';
$string['type_OUTPUT'] = 'Izlazna LED';
$string['type_SR_LATCH'] = 'SR latch';
$string['type_T_FF'] = 'T flip-flop';
$string['type_XNOR'] = 'XNOR kapija';
$string['type_XOR'] = 'XOR kapija';
$string['unconnected'] = '(nije povezano)';
$string['undo'] = 'Poništi';
$string['wire_aria'] = 'Žica od {$a->from} do {$a->to}, vrednost {$a->value}';
$string['wire_lock'] = 'Zaključaj ili otključaj ovu žicu';
$string['wire_locked_note'] = 'Ova žica je zaključana.';
$string['wire_selected'] = 'Žica od {$a->from} do {$a->to}';
$string['zoom_in'] = 'Uvećaj';
$string['zoom_out'] = 'Umanji';
