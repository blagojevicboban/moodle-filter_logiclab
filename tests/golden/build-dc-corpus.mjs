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
 * Regenerates tests/fixtures/golden-dc/*.json:
 *   node tests/golden/build-dc-corpus.mjs tests/fixtures/golden-dc
 * Hand-calculated expected values for LogicLab DC mode. Copy the directory to
 * moodle-qtype_logiclab/tests/fixtures/golden-dc/ after changes.
 *
 * @module     filter_logiclab/tests/golden/build-dc-corpus
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import fs from 'node:fs';

const OUT = process.argv[2];
let counter = 0;
const files = [];

const V = (id, voltage = 5) => ({id, type: 'DC_SOURCE', label: id.toUpperCase(), props: {voltage}});
const GND = (id = 'gnd') => ({id, type: 'DC_GROUND'});
const R = (id, resistance = 1000) => ({id, type: 'DC_RESISTOR', label: id.toUpperCase(), props: {resistance}});
const SW = (id, closed = 1) => ({id, type: 'DC_SWITCH', label: id.toUpperCase(), props: {closed}});
const LED = (id, props = {}) => ({id, type: 'DC_LED', label: id.toUpperCase(), props});
const VM = (id) => ({id, type: 'DC_VOLTMETER', label: id.toUpperCase()});
const AM = (id) => ({id, type: 'DC_AMMETER', label: id.toUpperCase()});

const dc = (title, nodes, wires) => ({
    schema: 'logiclab-v1',
    meta: {title, mode: 'dc'},
    nodes,
    wires: wires.map((s, i) => {
        const [from, to] = s.split('>');
        return {id: 'w' + (i + 1), from, to};
    }),
});

const solve = (name, description, circuit, expected) => {
    counter++;
    const fname = String(counter).padStart(2, '0') + '-' + name + '.json';
    files.push([fname, {name, description, circuit, run: {type: 'solve'}, expected}]);
};

const invalid = (name, description, circuit, error) => {
    counter++;
    const fname = String(counter).padStart(2, '0') + '-' + name + '.json';
    files.push([fname, {name, description, circuit, run: {type: 'validate'}, expected: {valid: false, error}}]);
};

// 01: Ohm's law: 5 V across 1000 Ohm -> 0.005 A.
solve('ohms-law', '5 V source across 1 kOhm resistor gives 5 mA',
    dc('Ohm', [V('v1', 5), R('r1', 1000), GND()], ['v1:p>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok', voltages: {v1: 5, r1: 5}, currents: {v1: 0.005, r1: 0.005}, leds: {}});

// 02: Voltage divider: 10 V across 1 kOhm + 3 kOhm -> 2.5 V, 7.5 V, 2.5 mA.
solve('voltage-divider', '10 V across 1 kOhm and 3 kOhm gives 2.5 V and 7.5 V at 2.5 mA',
    dc('Divider', [V('v1', 10), R('r1', 1000), R('r2', 3000), VM('vm'), GND()],
        ['v1:p>r1:a', 'r1:b>r2:a', 'r2:b>v1:n', 'v1:n>gnd:gnd', 'r2:a>vm:p', 'r2:b>vm:n']),
    {status: 'ok', voltages: {v1: 10, r1: 2.5, r2: 7.5, vm: 7.5}, currents: {v1: 0.0025, r1: 0.0025, r2: 0.0025, vm: 0}, leds: {}});

// 03: Parallel resistors (KCL): 12 V across 600 Ohm || 300 Ohm -> 20 mA + 40 mA = 60 mA.
solve('parallel-kcl', '12 V across 600 Ohm and 300 Ohm in parallel: 20 mA + 40 mA = 60 mA',
    dc('Parallel', [V('v1', 12), R('r1', 600), R('r2', 300), AM('am'), GND()],
        ['v1:p>am:p', 'am:n>r1:a', 'am:n>r2:a', 'r1:b>v1:n', 'r2:b>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok', voltages: {v1: 12, r1: 12, r2: 12, am: 0}, currents: {v1: 0.06, r1: 0.02, r2: 0.04, am: 0.06}, leds: {}});

// 04: Balanced Wheatstone bridge: 10 V, R1=R2=R3=R4=1000 Ohm, bridge resistor R5=500 Ohm -> 0 V, 0 A across R5.
solve('wheatstone-balanced', 'Balanced Wheatstone bridge has 0 V and 0 A across the middle resistor',
    dc('Bridge', [V('v1', 10), R('r1', 1000), R('r2', 1000), R('r3', 1000), R('r4', 1000), R('r5', 500), VM('vm'), GND()],
        ['v1:p>r1:a', 'v1:p>r2:a', 'r1:b>r3:a', 'r2:b>r4:a', 'r1:b>r5:a', 'r2:b>r5:b',
            'r3:b>v1:n', 'r4:b>v1:n', 'v1:n>gnd:gnd', 'r5:a>vm:p', 'r5:b>vm:n']),
    {status: 'ok',
        voltages: {v1: 10, r1: 5, r2: 5, r3: 5, r4: 5, r5: 0, vm: 0},
        currents: {v1: 0.01, r1: 0.005, r2: 0.005, r3: 0.005, r4: 0.005, r5: 0, vm: 0}, leds: {}});

// 05: Switch open: 5 V, open switch, 1 kOhm -> 0 A, all 5 V across switch.
solve('switch-open', 'Open switch blocks current; full 5 V drops across the switch',
    dc('SwOpen', [V('v1', 5), SW('s1', 0), R('r1', 1000), GND()],
        ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok', voltages: {v1: 5, s1: 5, r1: 0}, currents: {v1: 0, s1: 0, r1: 0}, leds: {}});

// 06: Switch closed: 5 V, closed switch (0.001 Ohm), 1 kOhm -> I = 5/1000.001 = 0.005000 A (rounded to 6 dec).
solve('switch-closed', 'Closed switch conducts 5 mA through 1 kOhm',
    dc('SwClosed', [V('v1', 5), SW('s1', 1), R('r1', 1000), GND()],
        ['v1:p>s1:a', 's1:b>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok', voltages: {v1: 5, s1: 0.000005, r1: 4.999995}, currents: {v1: 0.005, s1: 0.005, r1: 0.005}, leds: {}});

// 07: Parallel closed switches (OR): no matrix singularity, current splits equally (2.5 mA each).
solve('parallel-switches', 'Two parallel closed switches split current equally without singularity',
    dc('ParSw', [V('v1', 5), SW('s1', 1), SW('s2', 1), R('r1', 1000), GND()],
        ['v1:p>s1:a', 'v1:p>s2:a', 's1:b>r1:a', 's2:b>r1:a', 'r1:b>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 5, s1: 0.000002, s2: 0.000002, r1: 4.999998},
        currents: {v1: 0.005, s1: 0.0025, s2: 0.0025, r1: 0.005}, leds: {}});

// 08: LED forward biased with 150 Ohm resistor: I = (5-2)/(150+20) = 3/170 = 0.017647 A, Vled = 2 + 20*3/170 = 2.352941 V.
solve('led-forward', '5 V with 150 Ohm resistor lights LED at 17.647 mA (safe)',
    dc('LedOn', [V('v1', 5), R('r1', 150), LED('d1'), GND()],
        ['v1:p>r1:a', 'r1:b>d1:a', 'd1:k>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 5, r1: 2.647059, d1: 2.352941},
        currents: {v1: 0.017647, r1: 0.017647, d1: 0.017647},
        leds: {d1: {on: true, lit: true, overcurrent: false}}});

// 09: LED reverse biased: 0 A, lit = false.
solve('led-reverse', 'Reverse-biased LED blocks current',
    dc('LedRev', [V('v1', 5), R('r1', 150), LED('d1'), GND()],
        ['v1:p>r1:a', 'r1:b>d1:k', 'd1:a>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 5, r1: 0, d1: -5},
        currents: {v1: 0, r1: 0, d1: 0},
        leds: {d1: {on: false, lit: false, overcurrent: false}}});

// 10: LED below forward threshold (1.5 V < 2.0 V): 0 A, lit = false.
solve('led-below-vf', 'Source below Vf does not turn LED on',
    dc('LedLow', [V('v1', 1.5), R('r1', 150), LED('d1'), GND()],
        ['v1:p>r1:a', 'r1:b>d1:a', 'd1:k>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 1.5, r1: 0, d1: 1.5},
        currents: {v1: 0, r1: 0, d1: 0},
        leds: {d1: {on: false, lit: false, overcurrent: false}}});

// 11: LED overcurrent (no resistor): I = (5-2)/20 = 0.15 A > 0.03 A.
solve('led-overcurrent', 'LED directly across 5 V draws 150 mA and flags overcurrent',
    dc('LedOver', [V('v1', 5), LED('d1'), GND()],
        ['v1:p>d1:a', 'd1:k>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 5, d1: 5},
        currents: {v1: 0.15, d1: 0.15},
        leds: {d1: {on: true, lit: true, overcurrent: true}}});

// 12: Two LEDs in series: 5 V, 100 Ohm, 2 x (Vf=2, rOn=20) -> I = (5-4)/(100+40) = 1/140 = 0.007143 A.
solve('led-series', 'Two LEDs in series with 100 Ohm draw 7.143 mA',
    dc('Led2', [V('v1', 5), R('r1', 100), LED('d1'), LED('d2'), GND()],
        ['v1:p>r1:a', 'r1:b>d1:a', 'd1:k>d2:a', 'd2:k>v1:n', 'v1:n>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 5, r1: 0.714286, d1: 2.142857, d2: 2.142857},
        currents: {v1: 0.007143, r1: 0.007143, d1: 0.007143, d2: 0.007143},
        leds: {
            d1: {on: true, lit: true, overcurrent: false},
            d2: {on: true, lit: true, overcurrent: false},
        }});

// 13: Two voltage sources in series (KVL): 3 V + 6 V = 9 V across 900 Ohm -> 10 mA.
solve('series-sources-kvl', 'Two sources in series (3 V + 6 V) drive 10 mA through 900 Ohm',
    dc('Kvl', [V('v1', 3), V('v2', 6), R('r1', 900), GND()],
        ['v1:n>gnd:gnd', 'v1:p>v2:n', 'v2:p>r1:a', 'r1:b>gnd:gnd']),
    {status: 'ok',
        voltages: {v1: 3, v2: 6, r1: 9},
        currents: {v1: 0.01, v2: 0.01, r1: 0.01}, leds: {}});

// 14: No ground node -> status no_ground.
solve('no-ground', 'Circuit without DC_GROUND returns status no_ground',
    dc('NoGnd', [V('v1', 5), R('r1', 1000)], ['v1:p>r1:a', 'r1:b>v1:n']),
    {status: 'no_ground', voltages: {}, currents: {}, leds: {}});

// 15: Short circuit (ammeter directly across voltage source) -> status short_circuit.
solve('short-circuit', 'Ammeter directly across voltage source is detected as short_circuit',
    dc('Short', [V('v1', 5), AM('am'), GND()], ['v1:p>am:p', 'am:n>v1:n', 'v1:n>gnd:gnd']),
    {status: 'short_circuit', voltages: {}, currents: {}, leds: {}});

// 16: Validation: digital gate inside DC circuit -> unknown_type.
invalid('invalid-digital-in-dc', 'Digital gate is rejected in a DC circuit',
    dc('BadType', [{id: 'g1', type: 'AND'}], []), 'unknown_type');

// 17: Validation: negative resistance -> bad_prop.
invalid('invalid-resistance', 'Zero or negative resistance is rejected with bad_prop',
    dc('BadR', [R('r1', 0), GND()], []), 'bad_prop');

// 18: Validation: self-wire -> bad_pin.
invalid('invalid-self-wire', 'Wire connecting a pin to itself is rejected with bad_pin',
    dc('SelfWire', [R('r1', 1000), GND()], ['r1:a>r1:a']), 'bad_pin');

fs.mkdirSync(OUT, {recursive: true});
for (const old of fs.readdirSync(OUT).filter((f) => f.endsWith('.json'))) {
    fs.unlinkSync(OUT + '/' + old);
}
for (const [f, data] of files) {
    fs.writeFileSync(OUT + '/' + f, JSON.stringify(data, null, 2) + '\n');
}
console.log(files.length + ' DC golden files');
