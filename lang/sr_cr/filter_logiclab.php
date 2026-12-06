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
 * Strings for component 'filter_logiclab', language 'sr_cr'.
 *
 * @package    filter_logiclab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['add_component'] = 'Додај {$a}';
$string['analysis'] = 'Анализа';
$string['auto_clock'] = 'Аутоматски такт';
$string['canvas_label'] = 'Површина за цртање кола. Изаберите компоненту, па у панелу својстава повежите њене пинове тастатуром.';
$string['connect_pin'] = 'Улаз {$a} је повезан са';
$string['current_row'] = 'тренутни ред';
$string['dc_col_component'] = 'Компонента';
$string['dc_col_current'] = 'Струја';
$string['dc_col_state'] = 'Стање';
$string['dc_col_voltage'] = 'Напон';
$string['dc_led_lit'] = 'Светли';
$string['dc_led_off'] = 'Угашена';
$string['dc_led_overcurrent'] = 'Превелика струја!';
$string['dc_table_caption'] = 'DC мерења';
$string['delete'] = 'Обриши';
$string['exitfullscreen'] = 'Изађи из целог екрана';
$string['export'] = 'Извези JSON';
$string['export_png'] = 'Извези PNG';
$string['export_svg'] = 'Извези SVG';
$string['export_verilog'] = 'Извези Верилог';
$string['expr_min'] = 'Минимална сума производа';
$string['expr_pos'] = 'Производ сума (канонски)';
$string['expr_sop'] = 'Сума производа (канонска)';
$string['filtername'] = 'LogicLab симулатор дигиталне логике';
$string['fit'] = 'Прилагоди приказу';
$string['fullscreen'] = 'Цео екран';
$string['group_arith'] = 'Аритметичка кола';
$string['group_basic'] = 'Основне капије и Булова алгебра';
$string['group_blocks'] = 'Аритметички и меморијски блокови';
$string['group_bus'] = 'Магистрале';
$string['group_dc'] = 'LogicLab DC мод';
$string['group_debug'] = 'Дијагностика грешака';
$string['group_gates'] = 'Капије';
$string['group_ic'] = 'Интегрисана кола';
$string['group_inputs'] = 'Улази';
$string['group_memory'] = 'Флип-флопови и латч-еви';
$string['group_msi'] = 'Комбинациони блокови';
$string['group_other'] = 'Остало';
$string['group_outputs'] = 'Излази';
$string['group_project'] = 'Практични пројекти';
$string['group_seq'] = 'Секвенцијална кола';
$string['ic_name'] = 'Назив IC-а';
$string['import'] = 'Увези JSON';
$string['init_unknown'] = 'Непозната (X)';
$string['inspector'] = 'Својства';
$string['kmap'] = 'Карноова мапа';
$string['locked'] = 'Ова компонента је закључана.';
$string['no_table_inputs'] = 'Таблица истинитости захтева један до шест улазних прекидача и бар једну излазну LED.';
$string['no_table_sequential'] = 'Таблица истинитости постоји само за комбинациона кола.';
$string['node_aria'] = '{$a->type} {$a->label}, вредност {$a->value}';
$string['nothing_selected'] = 'Изаберите компоненту или жицу.';
$string['output'] = 'Излаз';
$string['palette'] = 'Компоненте';
$string['pluginname'] = 'LogicLab симулатор дигиталне логике';
$string['preset'] = 'Вежба';
$string['preset_p01_basic_gates_desc'] = 'Мењајте прекидаче A и B и посматрајте AND, OR и NOT. Отворите таблицу истинитости да видите све редове.';
$string['preset_p01_basic_gates_title'] = 'Основне капије';
$string['preset_p02_xor_xnor_desc'] = 'XOR је 1 када се улази разликују, а XNOR када су једнаки. Користе се за проверу парности.';
$string['preset_p02_xor_xnor_title'] = 'XOR и XNOR';
$string['preset_p03_de_morgan_desc'] = 'NAND је једнако NOT A OR NOT B, а NOR је једнако NOT A AND NOT B. Упоредите LED диоде у паровима.';
$string['preset_p03_de_morgan_title'] = 'Де Морганови закони';
$string['preset_p04_nand_universal_desc'] = 'NOT, AND и OR направљени само од NAND капија.';
$string['preset_p04_nand_universal_title'] = 'NAND је универзалан';
$string['preset_p05_nor_universal_desc'] = 'NOT, OR и AND направљени само од NOR капија.';
$string['preset_p05_nor_universal_title'] = 'NOR је универзалан';
$string['preset_p06_minimisation_desc'] = 'Четири члана производа своде се на једну променљиву C. Проверите минимални израз у анализи.';
$string['preset_p06_minimisation_title'] = 'Минимизација';
$string['preset_p07_half_adder_desc'] = 'Сабира два бита: S је збир (XOR), а C пренос (AND).';
$string['preset_p07_half_adder_title'] = 'Полусабирач';
$string['preset_p08_full_adder_desc'] = 'Сабира A, B и улазни пренос. Два полусабирача и једна OR капија.';
$string['preset_p08_full_adder_title'] = 'Пуни сабирач';
$string['preset_p09_adder_2bit_desc'] = 'Сабира двобитне бројеве A1A0 и B1B0. Полусабирач за нижи бит и пуни сабирач за виши бит.';
$string['preset_p09_adder_2bit_title'] = '2-битни сабирач';
$string['preset_p10_adder_4bit_desc'] = 'Четири пуна сабирача у ланцу: пренос путује од најнижег до највишег бита. Подесите A, B и улазни пренос.';
$string['preset_p10_adder_4bit_title'] = '4-битни сабирач са преносом';
$string['preset_p11_comparator_2bit_desc'] = 'Пореди A1A0 са B1B0: светли тачно једна од LED диода A веће, једнако, A мање.';
$string['preset_p11_comparator_2bit_title'] = '2-битни компаратор';
$string['preset_p12_mux_2to1_desc'] = 'S бира који улаз стиже на Y: A када је S једнако 0, B када је S једнако 1.';
$string['preset_p12_mux_2to1_title'] = 'Мултиплексер 2:1';
$string['preset_p13_mux_4to1_desc'] = 'S1 и S0 бирају који од D0 до D3 стиже на Y. Мењајте податке да бисте реализовали било коју функцију од S1 и S0.';
$string['preset_p13_mux_4to1_title'] = 'Мултиплексер 4:1';
$string['preset_p14_decoder_2to4_desc'] = 'Тачно један од Y0 до Y3 је 1 за адресу A1A0, али само док је EN једнако 1.';
$string['preset_p14_decoder_2to4_title'] = 'Декодер 2 у 4 са дозволом';
$string['preset_p15_bcd_7seg_desc'] = 'Подесите BCD цифру 0 до 9 са четири прекидача и дисплеј је приказује. Логика је минимизована из таблице истинитости; кодови 10 до 15 су небитни.';
$string['preset_p15_bcd_7seg_title'] = 'BCD у седмосегментни дисплеј';
$string['preset_p16_majority_desc'] = 'Излаз је 1 када су бар два од три улаза једнака 1.';
$string['preset_p16_majority_title'] = 'Већински гласач';
$string['preset_p17_sr_latch_desc'] = 'Горе: NOR латч (активан висок ниво S и R). Доле: NAND латч (активан низак ниво). Пробајте да активирате S и R заједно, па их пустите.';
$string['preset_p17_sr_latch_title'] = 'SR латч';
$string['preset_p18_d_flip_flop_desc'] = 'Q преузима D на растућој ивици CLK (користите Импулс такта). Q је непознат до прве ивице.';
$string['preset_p18_d_flip_flop_title'] = 'D флип-флоп';
$string['preset_p19_jk_flip_flop_desc'] = 'J=1,K=0 поставља, J=0,K=1 брише, J=K=0 држи, а J=K=1 мења стање на сваки импулс такта.';
$string['preset_p19_jk_flip_flop_title'] = 'JK флип-флоп';
$string['preset_p20_ripple_counter_2bit_desc'] = 'Други флип-флоп тактује инвертовани излаз првог. Користите Импулс такта и читајте Q1 Q0: 00, 01, 10, 11, 00.';
$string['preset_p20_ripple_counter_2bit_title'] = '2-битни асинхрони бројач';
$string['preset_p21_sync_counter_3bit_desc'] = 'Сви флип-флопови деле исти такт; капије испред D улаза терају бројач да броји од 000 до 111.';
$string['preset_p21_sync_counter_3bit_title'] = '3-битни синхрони бројач';
$string['preset_p22_shift_register_desc'] = 'Четири D флип-флопа: сваки импулс такта помера бит за једно место удесно.';
$string['preset_p22_shift_register_title'] = 'Померачки регистар';
$string['preset_p23_code_lock_desc'] = 'Брава се отвара само за шифру 1010. Сваки прекидач се пореди са константом XNOR капијом, а AND капија проверава сва четири.';
$string['preset_p23_code_lock_title'] = 'Електронска брава';
$string['preset_p24_traffic_light_desc'] = 'Двобитни бројач са сваким импулсом такта пролази кроз зелено, жуто, црвено, црвено и жуто.';
$string['preset_p24_traffic_light_title'] = 'Семафор';
$string['preset_p25_alarm_desc'] = 'Аларм се активира када је систем укључен и отворе се врата или прозор, и остаје укључен до RESET-а. Притисните RESET једном за почетак.';
$string['preset_p25_alarm_title'] = 'Алармни систем';
$string['preset_p26_fix_full_adder_desc'] = 'Овај пуни сабирач даје погрешне резултате за неке улазе. Упоредите таблицу истинитости са 1+1+1 = 11 бинарно и замените неисправне капије.';
$string['preset_p26_fix_full_adder_title'] = 'Пронађи грешку: покварен пуни сабирач';
$string['preset_p27_fix_counter_desc'] = 'Бројач треба да броји навише 00, 01, 10, 11, али броји наниже. Пронађите погрешну везу и поправите је.';
$string['preset_p27_fix_counter_title'] = 'Пронађи грешку: погрешно повезан бројач';
$string['preset_p28_tristate_bus_desc'] = 'Два извора деле један проводник преко три-стате бафера. Само једна дозвола сме бити 1: искључен бафер пушта проводник (Z). Укључите обе дозволе са различитим подацима и магистрала постаје X.';
$string['preset_p28_tristate_bus_title'] = 'Заједничка магистрала са три-стате баферима';
$string['preset_p29_ic_full_adder_desc'] = 'Полусабирач је интегрисано коло које се користи двапут. Кликните на IC и погледајте његове пинове: коло унутра се понаша тачно као цртеж из вежбе о полусабирачу.';
$string['preset_p29_ic_full_adder_title'] = 'Пуни сабирач од два IC-а полусабирача';
$string['preset_p30_bus_inverter_desc'] = 'Магистрала носи четири бита на једном проводнику. Разделник их раздваја, четири NOT капије их инвертују, а спајање их враћа у магистралу. Кликом на улаз магистрале D бројите навише.';
$string['preset_p30_bus_inverter_title'] = 'Инвертовање четворобитне магистрале';
$string['preset_p31_alu_desc'] = 'Један блок који сабира, одузима, ради AND, OR, XOR, инвертује A, додаје један на A или пропушта A, према OP од 0 до 7. Кликом на A, B и OP бројите навише и пратите Y, пренос и нулу.';
$string['preset_p31_alu_title'] = 'Четворобитна ALU';
$string['preset_p32_ram_desc'] = 'Подесите адресу ADDR и податак DIN, укључите WE и притисните такт: реч се уписује. Прочитајте је на DOUT, види се одмах. Све речи почињу од 0.';
$string['preset_p32_ram_title'] = 'Меморија од четири речи';
$string['preset_p33_rom_display_desc'] = 'ROM чува узорак сегмената за сваку цифру. Кликом на D бројите од 0 до 9 и дисплеј приказује цифру; речи су у својствима ROM-а.';
$string['preset_p33_rom_display_title'] = 'ROM који покреће седмосегментни дисплеј';
$string['preset_p34_dc_ohms_law_desc'] = 'Извор од 5 V напаја отпорник од 1 кΩ. Мењајте напон или отпорност и проверите I = U / R на амперметру и волтметру.';
$string['preset_p34_dc_ohms_law_title'] = 'DC: Омов закон';
$string['preset_p35_dc_voltage_divider_desc'] = 'Напон од 10 V се дели на 1 кΩ и 3 кΩ у редној вези. Волтметар мери 7,5 V на R2 (Други Кирхофов закон).';
$string['preset_p35_dc_voltage_divider_title'] = 'DC: Разделник напона';
$string['preset_p36_dc_parallel_kcl_desc'] = 'Извор од 12 V напаја паралелно 600 Ω (20 мА) и 300 Ω (40 мА). Укупни амперметар мери 60 мА = I1 + I2.';
$string['preset_p36_dc_parallel_kcl_title'] = 'DC: Паралелне гране (Први Кирхофов закон)';
$string['preset_p37_dc_led_switch_desc'] = 'Кликните на прекидач да укључите или искључите LED. Смањите R1 испод 100 Ω да видите упозорење на превелику струју.';
$string['preset_p37_dc_led_switch_title'] = 'DC: LED са прекидачем и отпорником';
$string['privacy:metadata'] = 'Филтер LogicLab симулатор дигиталне логике не чува никакве личне податке.';
$string['prop_addrwidth'] = 'Адресни битови';
$string['prop_busvalue'] = 'Вредност (децимално)';
$string['prop_closed'] = 'Стање прекидача';
$string['prop_contents'] = 'Садржај (децималне речи, раздвојене зарезом)';
$string['prop_datawidth'] = 'Битови података';
$string['prop_init'] = 'Вредност при укључењу';
$string['prop_inputs'] = 'Број улаза';
$string['prop_label'] = 'Ознака';
$string['prop_locked'] = 'Закључано (студенти не могу да га помере, измене ни обришу)';
$string['prop_resistance'] = 'Отпорност (Ω)';
$string['prop_value'] = 'Вредност';
$string['prop_vf'] = 'Напон прага Вф (V)';
$string['prop_voltage'] = 'Напон (V)';
$string['prop_width'] = 'Ширина магистрале (бита)';
$string['redo'] = 'Понови';
$string['reset'] = 'Ресетуј коло';
$string['save_ic'] = 'Сачувај као IC';
$string['status_contents_invalid'] = 'Садржај није прихваћен: највише {$a} речи, свака цео број од 0 до највеће вредности битова података.';
$string['status_dc_no_ground'] = 'Додајте масу (0 V) како би једносмерно коло имало референтни чвор.';
$string['status_dc_overcurrent'] = 'Упозорење на превелику струју кроз LED: додајте или повећајте редни отпорник.';
$string['status_dc_short'] = 'Детектован кратак спој: проверите напонске изворе и амперметре.';
$string['status_ic_invalid'] = 'Да бисте сачували IC, дајте му име и коло са бар једним улазом и једним излазом без грешака.';
$string['status_ic_saved'] = 'Интегрисано коло {$a} је сачувано.';
$string['status_import_error'] = 'Овај фајл није исправно LogicLab коло ({$a}).';
$string['status_imported'] = 'Коло је увезено.';
$string['status_oscillation'] = 'Коло осцилује: сигнали који се мењају приказани су као непознати (X).';
$string['status_reset'] = 'Коло је враћено у почетно стање.';
$string['status_stable'] = 'Коло је стабилно после {$a} корака.';
$string['status_step'] = 'Корак {$a}: сигнали су се померили за једну капију.';
$string['status_step_limit'] = 'Сигнали се стално мењају: коло осцилује.';
$string['status_width_mismatch'] = 'Ови пинови носе различит број бита и не могу се повезати.';
$string['step_mode'] = 'Корак по корак';
$string['step_next'] = 'Следећи корак';
$string['switch_closed'] = 'Затворен';
$string['switch_open'] = 'Отворен';
$string['symbols_iec'] = 'IEC симболи';
$string['theme_contrast'] = 'високи контраст';
$string['theme_dark'] = 'тамна';
$string['theme_light'] = 'светла';
$string['tick'] = 'Импулс такта';
$string['timing'] = 'Временски дијаграм';
$string['timing_clear'] = 'Обриши дијаграм';
$string['toggletheme'] = 'Тема боја';
$string['toolbar'] = 'LogicLab алатна трака';
$string['truth_table'] = 'Таблица истинитости';
$string['type_ALU'] = 'ALU';
$string['type_AND'] = 'AND капија';
$string['type_BUFFER'] = 'Бафер';
$string['type_BUS_INPUT'] = 'Улаз магистрале';
$string['type_BUS_OUTPUT'] = 'Излаз магистрале';
$string['type_CLOCK'] = 'Такт';
$string['type_CONST_0'] = 'Константа 0';
$string['type_CONST_1'] = 'Константа 1';
$string['type_DC_AMMETER'] = 'Амперметар';
$string['type_DC_GROUND'] = 'Маса (0 V)';
$string['type_DC_LED'] = 'LED диода';
$string['type_DC_RESISTOR'] = 'Отпорник';
$string['type_DC_SOURCE'] = 'DC напонски извор';
$string['type_DC_SWITCH'] = 'Прекидач';
$string['type_DC_VOLTMETER'] = 'Волтметар';
$string['type_D_FF'] = 'D флип-флоп';
$string['type_INPUT'] = 'Улазни прекидач';
$string['type_JK_FF'] = 'JK флип-флоп';
$string['type_JUNCTION'] = 'Магистрални спој';
$string['type_MERGER'] = 'Спајање магистрале';
$string['type_NAND'] = 'NAND капија';
$string['type_NOR'] = 'NOR капија';
$string['type_NOT'] = 'NOT капија';
$string['type_NOTE'] = 'Белешка';
$string['type_OR'] = 'OR капија';
$string['type_OUTPUT'] = 'Излазна LED';
$string['type_RAM'] = 'RAM';
$string['type_ROM'] = 'ROM';
$string['type_SEVEN_SEG'] = 'Седмосегментни дисплеј';
$string['type_SPLITTER'] = 'Разделник магистрале';
$string['type_SR_LATCH'] = 'SR латч';
$string['type_SUBCIRCUIT'] = 'Интегрисано коло';
$string['type_TRISTATE'] = 'Три-стате бафер';
$string['type_T_FF'] = 'T флип-флоп';
$string['type_XNOR'] = 'XNOR капија';
$string['type_XOR'] = 'XOR капија';
$string['unconnected'] = '(није повезано)';
$string['undo'] = 'Поништи';
$string['wire_aria'] = 'Жица од {$a->from} до {$a->to}, вредност {$a->value}';
$string['wire_lock'] = 'Закључај или откључај ову жицу';
$string['wire_locked_note'] = 'Ова жица је закључана.';
$string['wire_selected'] = 'Жица од {$a->from} до {$a->to}';
$string['zoom_in'] = 'Увећај';
$string['zoom_out'] = 'Умањи';
