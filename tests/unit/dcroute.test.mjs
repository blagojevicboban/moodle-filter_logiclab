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
 * LogicLab DC mode wire routing: wires leave each pin on its side and never run through a component body.
 *
 * @module     filter_logiclab/tests/unit/dcroute.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';
import {sizeOf, pinPositions} from '../../amd/src/ui/geometry-lazy.js';
import {routeDc, pinDirection, dcNets} from '../../amd/src/ui/dcroute-lazy.js';

const points = (d) => d.slice(1).split(' L').map((p) => {
    const [x, y] = p.split(',').map(Number);
    return {x, y};
});

/**
 * Route every wire of a preset as the canvas does.
 *
 * @param {object} c circuit
 * @returns {{wire: object, pts: object[], a: object, b: object}[]}
 */
function routeAll(c) {
    const by = new Map(c.nodes.map((n) => [n.id, n]));
    const nets = dcNets(c.wires);
    const obstacles = c.nodes.map((n) => {
        const {w, h} = sizeOf(n);
        const text = n.type === 'DC_GROUND' ? 0 : 16;
        return {id: n.id, x1: n.x, y1: n.y - text, x2: n.x + w, y2: n.y + h + text};
    });
    const taken = [];
    return c.wires.map((wire) => {
        const [fi, fp] = wire.from.split(':');
        const [ti, tp] = wire.to.split(':');
        const f = by.get(fi);
        const t = by.get(ti);
        const pf = pinPositions(f).dc[fp];
        const pt = pinPositions(t).dc[tp];
        const a = {x: f.x + pf.x, y: f.y + pf.y, ...pinDirection(pf, sizeOf(f))};
        const b = {x: t.x + pt.x, y: t.y + pt.y, ...pinDirection(pt, sizeOf(t))};
        return {wire, a, b, pts: points(routeDc(a, b, obstacles, taken, nets.get(wire.from), [fi, ti]))};
    });
}

test('pin directions: left and right pins leave sideways, the ground pin leaves upwards', () => {
    assert.deepEqual(pinDirection({x: 0, y: 20}, {w: 80, h: 40}), {dx: -1, dy: 0});
    assert.deepEqual(pinDirection({x: 80, y: 20}, {w: 80, h: 40}), {dx: 1, dy: 0});
    assert.deepEqual(pinDirection({x: 20, y: 0}, {w: 40, h: 40}), {dx: 0, dy: -1});
});

test('wires of the same net share a net id', () => {
    const nets = dcNets([{from: 'a:p', to: 'b:a'}, {from: 'b:a', to: 'c:p'}, {from: 'x:n', to: 'y:n'}]);
    assert.equal(nets.get('a:p'), nets.get('c:p'));
    assert.notEqual(nets.get('a:p'), nets.get('x:n'));
});

for (const id of ['p34_dc_ohms_law', 'p35_dc_voltage_divider', 'p36_dc_parallel_kcl', 'p37_dc_led_switch']) {
    test(`${id}: orthogonal wires from pin to pin that leave on the pin side and miss every body`, () => {
        const c = getPreset(id);
        routeAll(c).forEach(({wire, a, b, pts}) => {
            assert.deepEqual(pts[0], {x: a.x, y: a.y}, wire.from);
            assert.deepEqual(pts[pts.length - 1], {x: b.x, y: b.y}, wire.to);
            assert.ok(Math.sign(pts[1].x - a.x) === a.dx && Math.sign(pts[1].y - a.y) === a.dy, wire.from + ' exit side');
            for (let i = 1; i < pts.length; i++) {
                const p = pts[i - 1];
                const q = pts[i];
                assert.ok(p.x === q.x || p.y === q.y, `${wire.from} segment ${i} is orthogonal`);
                c.nodes.forEach((n) => {
                    const {w, h} = sizeOf(n);
                    const x1 = Math.min(p.x, q.x);
                    const x2 = Math.max(p.x, q.x);
                    const y1 = Math.min(p.y, q.y);
                    const y2 = Math.max(p.y, q.y);
                    const hits = x2 > n.x && x1 < n.x + w && y2 > n.y && y1 < n.y + h;
                    assert.ok(!hits, `${wire.from}>${wire.to} runs through ${n.id}`);
                });
            }
        });
    });
}
