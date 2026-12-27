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
 * Unit tests for component rotation, manual wire waypoints and extracted inspector/analysis builders.
 *
 * @module     filter_logiclab/tests/unit/rotation_waypoints.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rotationOf, baseSizeOf, sizeOf, pinPositions, waypointPath} from '../../amd/src/ui/geometry-lazy.js';
import {buildInspectorContext} from '../../amd/src/ui/inspector-lazy.js';
import {buildAnalysisContext} from '../../amd/src/ui/analysis-lazy.js';
import {getPreset} from '../../amd/src/ui/presets-lazy.js';

test('rotationOf normalises angles to 0, 90, 180 or 270', () => {
    assert.equal(rotationOf({}), 0);
    assert.equal(rotationOf({rot: 90}), 90);
    assert.equal(rotationOf({rot: 180}), 180);
    assert.equal(rotationOf({rot: 270}), 270);
    assert.equal(rotationOf({rot: 360}), 0);
    assert.equal(rotationOf({rot: -90}), 270);
});

test('sizeOf and pinPositions rotate digital gates and DC parts cleanly', () => {
    const gate = {id: 'g1', type: 'AND', props: {inputs: 2}};
    assert.deepEqual(baseSizeOf(gate), {w: 60, h: 40});
    assert.deepEqual(sizeOf(gate), {w: 60, h: 40});
    assert.deepEqual(sizeOf({...gate, rot: 90}), {w: 40, h: 60});
    assert.deepEqual(sizeOf({...gate, rot: 180}), {w: 60, h: 40});
    assert.deepEqual(sizeOf({...gate, rot: 270}), {w: 40, h: 60});

    const p0 = pinPositions(gate);
    assert.deepEqual(p0.outputs.out, {x: 60, y: 20});
    const p90 = pinPositions({...gate, rot: 90});
    assert.deepEqual(p90.outputs.out, {x: 20, y: 60});
    const p180 = pinPositions({...gate, rot: 180});
    assert.deepEqual(p180.outputs.out, {x: 0, y: 20});
    const p270 = pinPositions({...gate, rot: 270});
    assert.deepEqual(p270.outputs.out, {x: 20, y: 0});

    const res90 = pinPositions({id: 'r1', type: 'DC_RESISTOR', rot: 90});
    assert.deepEqual(res90.dc.a, {x: 20, y: 0});
    assert.deepEqual(res90.dc.b, {x: 20, y: 80});
});

test('waypointPath generates an orthogonal SVG path through manual waypoints', () => {
    const res = waypointPath({x: 60, y: 20}, [{x: 100, y: 80}], {x: 160, y: 40});
    assert.ok(res.d.startsWith('M60,20 '));
    assert.ok(res.d.endsWith('L160,40'));
    for (let i = 1; i < res.points.length; i++) {
        const a = res.points[i - 1];
        const b = res.points[i];
        assert.ok(a.x === b.x || a.y === b.y, 'Every segment must be horizontal or vertical');
    }
});

test('buildInspectorContext exposes rotation and waypoint flags', () => {
    const circuit = getPreset('p01_basic_gates');
    const nodeCtx = buildInspectorContext({
        circuit, selection: {type: 'node', id: circuit.nodes[0].id}, editable: true, lockable: false,
    });
    assert.equal(nodeCtx.hasNode, true);
    assert.equal(nodeCtx.node.canRotate, true);

    const w0 = circuit.wires[0];
    w0.waypoints = [{x: 100, y: 100}];
    const wireCtx = buildInspectorContext({
        circuit, selection: {type: 'wire', id: w0.id}, editable: true, lockable: false,
    });
    assert.equal(wireCtx.hasWire, true);
    assert.equal(wireCtx.wireHasWaypoints, true);
});

test('buildAnalysisContext builds truth table for combinational preset', () => {
    const circuit = getPreset('p01_basic_gates');
    const ctx = buildAnalysisContext({circuit, dcResult: null, exprOutput: 0, statusText: ''});
    assert.equal(ctx.hasTable, true);
    assert.ok(ctx.rows.length > 0);
});
