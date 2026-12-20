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
 * Wire routing: orthogonal paths, lanes for different sources, feedback below the bodies.
 *
 * @module     filter_logiclab/tests/unit/routing.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {routeWire, lane} from '../../amd/src/ui/geometry-lazy.js';

const vertical = (d) => [...d.matchAll(/V(-?[\d.]+)/g)].map((m) => Number(m[1]));
const horizontal = (d) => [...d.matchAll(/H(-?[\d.]+)/g)].map((m) => Number(m[1]));

test('a forward wire has one vertical segment between the pins, shifted by its lane', () => {
    const a = {x: 100, y: 50};
    const b = {x: 300, y: 150};
    for (let laneNo = 0; laneNo < 5; laneNo++) {
        const d = routeWire(a, b, laneNo, 200);
        assert.ok(d.startsWith('M100,50') && d.endsWith('H300'));
        assert.equal(vertical(d).length, 1);
        assert.equal(vertical(d)[0], 150);
        const x = horizontal(d)[0];
        assert.ok(x > 100 && x < 300);
        assert.equal(x, 200 + (laneNo - 2) * 4);
    }
});

test('a feedback wire runs below both components and enters from the left', () => {
    const d = routeWire({x: 300, y: 40}, {x: 100, y: 60}, 0, 120);
    const ys = vertical(d);
    assert.ok(ys[0] > 120, 'channel below the bodies');
    assert.equal(ys[ys.length - 1], 60);
    const xs = horizontal(d);
    assert.ok(xs[0] > 300 && xs[1] < 100, 'out to the right, back in from the left');
    assert.ok(d.endsWith('H100'));
});

test('lanes are stable, differ between sources and stay in range', () => {
    assert.equal(lane('a:out'), lane('a:out'));
    const lanes = new Set(['a:out', 'b:out', 'g1:out', 'g2:out', 'ff:Q', 'ff:QN'].map(lane));
    assert.ok(lanes.size > 1);
    assert.ok([...lanes].every((n) => n >= 0 && n <= 4));
});
