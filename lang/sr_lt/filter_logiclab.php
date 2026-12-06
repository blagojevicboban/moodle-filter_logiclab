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
$string['dc_col_component'] = 'Komponenta';
$string['dc_col_current'] = 'Struja';
$string['dc_col_state'] = 'Stanje';
$string['dc_col_voltage'] = 'Napon';
$string['dc_led_lit'] = 'Svetli';
$string['dc_led_off'] = 'Ugašena';
$string['dc_led_overcurrent'] = 'Prevelika struja!';
$string['dc_table_caption'] = 'DC merenja';
$string['delete'] = 'Obriši';
$string['exitfullscreen'] = 'Izađi iz celog ekrana';
$string['export'] = 'Izvezi JSON';
$string['export_png'] = 'Izvezi PNG';
$string['export_svg'] = 'Izvezi SVG';
$string['export_verilog'] = 'Izvezi Verilog';
$string['expr_min'] = 'Minimalna suma proizvoda';
$string['expr_pos'] = 'Proizvod suma (kanonski)';
$string['expr_sop'] = 'Suma proizvoda (kanonska)';
$string['filtername'] = 'LogicLab simulator digitalne logike';
$string['fit'] = 'Prilagodi prikazu';
$string['fullscreen'] = 'Ceo ekran';
$string['group_arith'] = 'Aritmetička kola';
$string['group_basic'] = 'Osnovne kapije i Bulova algebra';
$string['group_blocks'] = 'Aritmetički i memorijski blokovi';
$string['group_bus'] = 'Magistrale';
$string['group_dc'] = 'LogicLab DC mod';
$string['group_debug'] = 'Dijagnostika grešaka';
$string['group_gates'] = 'Kapije';
$string['group_ic'] = 'Integrisana kola';
$string['group_inputs'] = 'Ulazi';
$string['group_memory'] = 'Flip-flopovi i latch-evi';
$string['group_msi'] = 'Kombinacioni blokovi';
$string['group_other'] = 'Ostalo';
$string['group_outputs'] = 'Izlazi';
$string['group_project'] = 'Praktični projekti';
$string['group_seq'] = 'Sekvencijalna kola';
$string['ic_name'] = 'Naziv IC-a';
$string['import'] = 'Uvezi JSON';
$string['init_unknown'] = 'Nepoznata (X)';
$string['inspector'] = 'Svojstva';
$string['kmap'] = 'Karnoova mapa';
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
$string['preset_p09_adder_2bit_desc'] = 'Sabira dvobitne brojeve A1A0 i B1B0. Polusabirač za niži bit i puni sabirač za viši bit.';
$string['preset_p09_adder_2bit_title'] = '2-bitni sabirač';
$string['preset_p10_adder_4bit_desc'] = 'Četiri puna sabirača u lancu: prenos putuje od najnižeg do najvišeg bita. Podesite A, B i ulazni prenos.';
$string['preset_p10_adder_4bit_title'] = '4-bitni sabirač sa prenosom';
$string['preset_p11_comparator_2bit_desc'] = 'Poredi A1A0 sa B1B0: svetli tačno jedna od LED dioda A veće, jednako, A manje.';
$string['preset_p11_comparator_2bit_title'] = '2-bitni komparator';
$string['preset_p12_mux_2to1_desc'] = 'S bira koji ulaz stiže na Y: A kada je S jednako 0, B kada je S jednako 1.';
$string['preset_p12_mux_2to1_title'] = 'Multiplekser 2:1';
$string['preset_p13_mux_4to1_desc'] = 'S1 i S0 biraju koji od D0 do D3 stiže na Y. Menjajte podatke da biste realizovali bilo koju funkciju od S1 i S0.';
$string['preset_p13_mux_4to1_title'] = 'Multiplekser 4:1';
$string['preset_p14_decoder_2to4_desc'] = 'Tačno jedan od Y0 do Y3 je 1 za adresu A1A0, ali samo dok je EN jednako 1.';
$string['preset_p14_decoder_2to4_title'] = 'Dekoder 2 u 4 sa dozvolom';
$string['preset_p15_bcd_7seg_desc'] = 'Podesite BCD cifru 0 do 9 sa četiri prekidača i displej je prikazuje. Logika je minimizovana iz tablice istinitosti; kodovi 10 do 15 su nebitni.';
$string['preset_p15_bcd_7seg_title'] = 'BCD u sedmosegmentni displej';
$string['preset_p16_majority_desc'] = 'Izlaz je 1 kada su bar dva od tri ulaza jednaka 1.';
$string['preset_p16_majority_title'] = 'Većinski glasač';
$string['preset_p17_sr_latch_desc'] = 'Gore: NOR latch (aktivan visok nivo S i R). Dole: NAND latch (aktivan nizak nivo). Probajte da aktivirate S i R zajedno, pa ih pustite.';
$string['preset_p17_sr_latch_title'] = 'SR latch';
$string['preset_p18_d_flip_flop_desc'] = 'Q preuzima D na rastućoj ivici CLK (koristite Impuls takta). Q je nepoznat do prve ivice.';
$string['preset_p18_d_flip_flop_title'] = 'D flip-flop';
$string['preset_p19_jk_flip_flop_desc'] = 'J=1,K=0 postavlja, J=0,K=1 briše, J=K=0 drži, a J=K=1 menja stanje na svaki impuls takta.';
$string['preset_p19_jk_flip_flop_title'] = 'JK flip-flop';
$string['preset_p20_ripple_counter_2bit_desc'] = 'Drugi flip-flop taktuje invertovani izlaz prvog. Koristite Impuls takta i čitajte Q1 Q0: 00, 01, 10, 11, 00.';
$string['preset_p20_ripple_counter_2bit_title'] = '2-bitni asinhroni brojač';
$string['preset_p21_sync_counter_3bit_desc'] = 'Svi flip-flopovi dele isti takt; kapije ispred D ulaza teraju brojač da broji od 000 do 111.';
$string['preset_p21_sync_counter_3bit_title'] = '3-bitni sinhroni brojač';
$string['preset_p22_shift_register_desc'] = 'Četiri D flip-flopa: svaki impuls takta pomera bit za jedno mesto udesno.';
$string['preset_p22_shift_register_title'] = 'Pomerački registar';
$string['preset_p23_code_lock_desc'] = 'Brava se otvara samo za šifru 1010. Svaki prekidač se poredi sa konstantom XNOR kapijom, a AND kapija proverava sva četiri.';
$string['preset_p23_code_lock_title'] = 'Elektronska brava';
$string['preset_p24_traffic_light_desc'] = 'Dvobitni brojač sa svakim impulsom takta prolazi kroz zeleno, žuto, crveno, crveno i žuto.';
$string['preset_p24_traffic_light_title'] = 'Semafor';
$string['preset_p25_alarm_desc'] = 'Alarm se aktivira kada je sistem uključen i otvore se vrata ili prozor, i ostaje uključen do RESET-a. Pritisnite RESET jednom za početak.';
$string['preset_p25_alarm_title'] = 'Alarmni sistem';
$string['preset_p26_fix_full_adder_desc'] = 'Ovaj puni sabirač daje pogrešne rezultate za neke ulaze. Uporedite tablicu istinitosti sa 1+1+1 = 11 binarno i zamenite neispravne kapije.';
$string['preset_p26_fix_full_adder_title'] = 'Pronađi grešku: pokvaren puni sabirač';
$string['preset_p27_fix_counter_desc'] = 'Brojač treba da broji naviše 00, 01, 10, 11, ali broji naniže. Pronađite pogrešnu vezu i popravite je.';
$string['preset_p27_fix_counter_title'] = 'Pronađi grešku: pogrešno povezan brojač';
$string['preset_p28_tristate_bus_desc'] = 'Dva izvora dele jedan provodnik preko tri-state bafera. Samo jedna dozvola sme biti 1: isključen bafer pušta provodnik (Z). Uključite obe dozvole sa različitim podacima i magistrala postaje X.';
$string['preset_p28_tristate_bus_title'] = 'Zajednička magistrala sa tri-state baferima';
$string['preset_p29_ic_full_adder_desc'] = 'Polusabirač je integrisano kolo koje se koristi dvaput. Kliknite na IC i pogledajte njegove pinove: kolo unutra se ponaša tačno kao crtež iz vežbe o polusabiraču.';
$string['preset_p29_ic_full_adder_title'] = 'Puni sabirač od dva IC-a polusabirača';
$string['preset_p30_bus_inverter_desc'] = 'Magistrala nosi četiri bita na jednom provodniku. Razdelnik ih razdvaja, četiri NOT kapije ih invertuju, a spajanje ih vraća u magistralu. Klikom na ulaz magistrale D brojite naviše.';
$string['preset_p30_bus_inverter_title'] = 'Invertovanje četvorobitne magistrale';
$string['preset_p31_alu_desc'] = 'Jedan blok koji sabira, oduzima, radi AND, OR, XOR, invertuje A, dodaje jedan na A ili propušta A, prema OP od 0 do 7. Klikom na A, B i OP brojite naviše i pratite Y, prenos i nulu.';
$string['preset_p31_alu_title'] = 'Četvorobitna ALU';
$string['preset_p32_ram_desc'] = 'Podesite adresu ADDR i podatak DIN, uključite WE i pritisnite takt: reč se upisuje. Pročitajte je na DOUT, vidi se odmah. Sve reči počinju od 0.';
$string['preset_p32_ram_title'] = 'Memorija od četiri reči';
$string['preset_p33_rom_display_desc'] = 'ROM čuva uzorak segmenata za svaku cifru. Klikom na D brojite od 0 do 9 i displej prikazuje cifru; reči su u svojstvima ROM-a.';
$string['preset_p33_rom_display_title'] = 'ROM koji pokreće sedmosegmentni displej';
$string['preset_p34_dc_ohms_law_desc'] = 'Izvor od 5 V napaja otpornik od 1 kΩ. Menjajte napon ili otpornost i proverite I = U / R na ampermetru i voltmetru.';
$string['preset_p34_dc_ohms_law_title'] = 'DC: Omov zakon';
$string['preset_p35_dc_voltage_divider_desc'] = 'Napon od 10 V se deli na 1 kΩ i 3 kΩ u rednoj vezi. Voltmetar meri 7,5 V na R2 (Drugi Kirhofov zakon).';
$string['preset_p35_dc_voltage_divider_title'] = 'DC: Razdelnik napona';
$string['preset_p36_dc_parallel_kcl_desc'] = 'Izvor od 12 V napaja paralelno 600 Ω (20 mA) i 300 Ω (40 mA). Ukupni ampermetar meri 60 mA = I1 + I2.';
$string['preset_p36_dc_parallel_kcl_title'] = 'DC: Paralelne grane (Prvi Kirhofov zakon)';
$string['preset_p37_dc_led_switch_desc'] = 'Kliknite na prekidač da uključite ili isključite LED. Smanjite R1 ispod 100 Ω da vidite upozorenje na preveliku struju.';
$string['preset_p37_dc_led_switch_title'] = 'DC: LED sa prekidačem i otpornikom';
$string['privacy:metadata'] = 'Filter LogicLab simulator digitalne logike ne čuva nikakve lične podatke.';
$string['prop_addrwidth'] = 'Adresni bitovi';
$string['prop_busvalue'] = 'Vrednost (decimalno)';
$string['prop_closed'] = 'Stanje prekidača';
$string['prop_contents'] = 'Sadržaj (decimalne reči, razdvojene zarezom)';
$string['prop_datawidth'] = 'Bitovi podataka';
$string['prop_init'] = 'Vrednost pri uključenju';
$string['prop_inputs'] = 'Broj ulaza';
$string['prop_label'] = 'Oznaka';
$string['prop_locked'] = 'Zaključano (studenti ne mogu da ga pomere, izmene ni obrišu)';
$string['prop_resistance'] = 'Otpornost (Ω)';
$string['prop_value'] = 'Vrednost';
$string['prop_vf'] = 'Napon praga Vf (V)';
$string['prop_voltage'] = 'Napon (V)';
$string['prop_width'] = 'Širina magistrale (bita)';
$string['redo'] = 'Ponovi';
$string['reset'] = 'Resetuj kolo';
$string['save_ic'] = 'Sačuvaj kao IC';
$string['status_contents_invalid'] = 'Sadržaj nije prihvaćen: najviše {$a} reči, svaka ceo broj od 0 do najveće vrednosti bitova podataka.';
$string['status_dc_no_ground'] = 'Dodajte masu (0 V) kako bi jednosmerno kolo imalo referentni čvor.';
$string['status_dc_overcurrent'] = 'Upozorenje na preveliku struju kroz LED: dodajte ili povećajte redni otpornik.';
$string['status_dc_short'] = 'Detektovan kratak spoj: proverite naponske izvore i ampermetre.';
$string['status_ic_invalid'] = 'Da biste sačuvali IC, dajte mu ime i kolo sa bar jednim ulazom i jednim izlazom bez grešaka.';
$string['status_ic_saved'] = 'Integrisano kolo {$a} je sačuvano.';
$string['status_import_error'] = 'Ovaj fajl nije ispravno LogicLab kolo ({$a}).';
$string['status_imported'] = 'Kolo je uvezeno.';
$string['status_oscillation'] = 'Kolo osciluje: signali koji se menjaju prikazani su kao nepoznati (X).';
$string['status_reset'] = 'Kolo je vraćeno u početno stanje.';
$string['status_stable'] = 'Kolo je stabilno posle {$a} koraka.';
$string['status_step'] = 'Korak {$a}: signali su se pomerili za jednu kapiju.';
$string['status_step_limit'] = 'Signali se stalno menjaju: kolo osciluje.';
$string['status_width_mismatch'] = 'Ovi pinovi nose različit broj bita i ne mogu se povezati.';
$string['step_mode'] = 'Korak po korak';
$string['step_next'] = 'Sledeći korak';
$string['switch_closed'] = 'Zatvoren';
$string['switch_open'] = 'Otvoren';
$string['symbols_iec'] = 'IEC simboli';
$string['theme_contrast'] = 'visoki kontrast';
$string['theme_dark'] = 'tamna';
$string['theme_light'] = 'svetla';
$string['tick'] = 'Impuls takta';
$string['timing'] = 'Vremenski dijagram';
$string['timing_clear'] = 'Obriši dijagram';
$string['toggletheme'] = 'Tema boja';
$string['toolbar'] = 'LogicLab alatna traka';
$string['truth_table'] = 'Tablica istinitosti';
$string['type_ALU'] = 'ALU';
$string['type_AND'] = 'AND kapija';
$string['type_BUFFER'] = 'Bafer';
$string['type_BUS_INPUT'] = 'Ulaz magistrale';
$string['type_BUS_OUTPUT'] = 'Izlaz magistrale';
$string['type_CLOCK'] = 'Takt';
$string['type_CONST_0'] = 'Konstanta 0';
$string['type_CONST_1'] = 'Konstanta 1';
$string['type_DC_AMMETER'] = 'Ampermetar';
$string['type_DC_GROUND'] = 'Masa (0 V)';
$string['type_DC_LED'] = 'LED dioda';
$string['type_DC_RESISTOR'] = 'Otpornik';
$string['type_DC_SOURCE'] = 'DC naponski izvor';
$string['type_DC_SWITCH'] = 'Prekidač';
$string['type_DC_VOLTMETER'] = 'Voltmetar';
$string['type_D_FF'] = 'D flip-flop';
$string['type_INPUT'] = 'Ulazni prekidač';
$string['type_JK_FF'] = 'JK flip-flop';
$string['type_JUNCTION'] = 'Magistralni spoj';
$string['type_MERGER'] = 'Spajanje magistrale';
$string['type_NAND'] = 'NAND kapija';
$string['type_NOR'] = 'NOR kapija';
$string['type_NOT'] = 'NOT kapija';
$string['type_NOTE'] = 'Beleška';
$string['type_OR'] = 'OR kapija';
$string['type_OUTPUT'] = 'Izlazna LED';
$string['type_RAM'] = 'RAM';
$string['type_ROM'] = 'ROM';
$string['type_SEVEN_SEG'] = 'Sedmosegmentni displej';
$string['type_SPLITTER'] = 'Razdelnik magistrale';
$string['type_SR_LATCH'] = 'SR latch';
$string['type_SUBCIRCUIT'] = 'Integrisano kolo';
$string['type_TRISTATE'] = 'Tri-state bafer';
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
