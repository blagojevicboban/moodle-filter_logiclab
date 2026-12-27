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
 * ALU, RAM and ROM blocks.
 *
 * @module     filter_logiclab/tests/unit/macros.test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Simulator} from '../../amd/src/engine/simulator-lazy.js';
import {validate, analyse} from '../../amd/src/engine/circuit-lazy.js';
import {icPins} from '../../amd/src/engine/flatten-lazy.js';
import {macroPins, macroDef} from '../../amd/src/engine/macros-lazy.js';

const bus = (id, width, value = 0) => ({id, type: 'BUS_INPUT', label: id, props: {width, value}});
const busOut = (id, width) => ({id, type: 'BUS_OUTPUT', label: id, props: {width}});
const wires = (list) => list.map((s, i) => {
    const [from, to] = s.split('>');
    return {id: 'w' + (i + 1), from, to};
});

test('analytic pins equal the pins of the generated definition', () => {
    for (const node of [{type: 'ALU'}, {type: 'ALU', props: {width: 6}}, {type: 'RAM', props: {addrWidth: 2, dataWidth: 3}},
        {type: 'ROM', props: {addrWidth: 4, dataWidth: 7, contents: [1, 2]}}, {type: 'ROM'}]) {
        const pins = macroPins(node);
        const real = icPins(macroDef(node));
        assert.deepEqual(pins.inputs, real.inputs);
        assert.deepEqual(pins.outputs, real.outputs);
        assert.deepEqual(pins.widths, real.widths);
    }
});

test('ALU computes the eight operations on four bits', () => {
    const circuit = {schema: 'logiclab-v1', nodes: [bus('a', 4), bus('b', 4), bus('op', 3), {id: 'u', type: 'ALU'}, busOut('y', 4),
        {id: 'c', type: 'OUTPUT'}, {id: 'z', type: 'OUTPUT'}],
    wires: wires(['a:out>u:a', 'b:out>u:b', 'op:out>u:op', 'u:y>y:in', 'u:cout>c:in', 'u:z>z:in'])};
    assert.equal(validate(circuit), null);
    const sim = new Simulator(circuit);
    const run = (a, b, op) => {
        sim.setInput('a', a);
        sim.setInput('b', b);
        sim.setInput('op', op);
        sim.settle();
        return [sim.pin('u:y'), sim.output('c'), sim.output('z')];
    };
    assert.deepEqual(run(5, 3, 0), [8, 0, 0]);
    assert.deepEqual(run(9, 9, 0), [2, 1, 0]);
    assert.deepEqual(run(5, 3, 1), [2, 1, 0]);
    assert.deepEqual(run(3, 5, 1), [14, 0, 0]);
    assert.deepEqual(run(7, 7, 1), [0, 1, 1]);
    assert.deepEqual(run(12, 10, 2), [8, 0, 0]);
    assert.deepEqual(run(12, 3, 3), [15, 0, 0]);
    assert.deepEqual(run(12, 10, 4), [6, 0, 0]);
    assert.deepEqual(run(5, 0, 5), [10, 0, 0]);
    assert.deepEqual(run(15, 0, 6), [0, 1, 1]);
    assert.deepEqual(run(6, 9, 7), [6, 0, 0]);
    assert.ok(analyse(circuit).gates > 60);
});

test('RAM stores a word on the clock edge and reads it back', () => {
    const circuit = {schema: 'logiclab-v1', nodes: [bus('addr', 2), bus('din', 4), {id: 'we', type: 'INPUT', props: {value: 0}},
        {id: 'clk', type: 'CLOCK', props: {value: 0}}, {id: 'u', type: 'RAM', props: {addrWidth: 2, dataWidth: 4}}, busOut('q', 4)],
    wires: wires(['addr:out>u:addr', 'din:out>u:din', 'we:out>u:we', 'clk:out>u:clk', 'u:dout>q:in'])};
    assert.equal(validate(circuit), null);
    const sim = new Simulator(circuit);
    const tick = () => {
        sim.setInput('clk', 1);
        sim.settle();
        sim.setInput('clk', 0);
        sim.settle();
    };
    const set = (addr, din, we) => {
        sim.setInput('addr', addr);
        sim.setInput('din', din);
        sim.setInput('we', we);
        sim.settle();
    };
    assert.equal(sim.pin('u:dout'), 0);
    set(2, 11, 1);
    assert.equal(sim.pin('u:dout'), 0, 'nothing is written before the edge');
    tick();
    assert.equal(sim.pin('u:dout'), 11);
    set(1, 5, 0);
    tick();
    assert.equal(sim.pin('u:dout'), 0, 'write disabled');
    set(1, 5, 1);
    tick();
    set(2, 0, 0);
    assert.equal(sim.pin('u:dout'), 11);
    set(1, 0, 0);
    assert.equal(sim.pin('u:dout'), 5);
});

test('ROM returns its contents and rejects bad ones', () => {
    const node = {id: 'u', type: 'ROM', props: {addrWidth: 2, dataWidth: 4, contents: [3, 12, 7]}};
    const circuit = {schema: 'logiclab-v1', nodes: [bus('addr', 2), node, busOut('q', 4)], wires: wires(['addr:out>u:addr', 'u:dout>q:in'])};
    assert.equal(validate(circuit), null);
    const sim = new Simulator(circuit);
    [3, 12, 7, 0].forEach((word, address) => {
        sim.setInput('addr', address);
        sim.settle();
        assert.equal(sim.pin('u:dout'), word);
    });
    node.props.contents = [16];
    assert.equal(validate(circuit), 'bad_contents');
    node.props = {addrWidth: 5};
    assert.equal(validate(circuit), 'bad_width');
});
