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
 * LogicLab DC mode: validation and Modified Nodal Analysis (MNA) solver (docs/DC_SEMANTICS.md).
 *
 * @module     filter_logiclab/engine/dc-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const SCHEMA = 'logiclab-v1';
const LIMITS = {nodes: 500, wires: 1000};
const GMIN = 1e-12;
const R_SWITCH_CLOSED = 0.001;
const PIVOT_EPS = 1e-12;
const LED_EPS = 1e-9;

export const DC_TYPES = [
    'DC_SOURCE', 'DC_GROUND', 'DC_RESISTOR', 'DC_SWITCH', 'DC_LED', 'DC_VOLTMETER', 'DC_AMMETER',
];

const DC_PINS = {
    DC_SOURCE: ['p', 'n'],
    DC_GROUND: ['gnd'],
    DC_RESISTOR: ['a', 'b'],
    DC_SWITCH: ['a', 'b'],
    DC_LED: ['a', 'k'],
    DC_VOLTMETER: ['p', 'n'],
    DC_AMMETER: ['p', 'n'],
};

/**
 * True when a circuit is a LogicLab DC mode circuit.
 *
 * @param {object} circuit parsed circuit
 * @returns {boolean}
 */
export function isDcCircuit(circuit) {
    return Boolean(circuit && circuit.meta && circuit.meta.mode === 'dc');
}

/**
 * Pins of a DC component, or null if not a DC component with pins.
 *
 * @param {object} node circuit node
 * @returns {string[]|null}
 */
export function dcPinsOf(node) {
    return (node && DC_PINS[node.type]) ? DC_PINS[node.type] : null;
}

/**
 * Default property values for a DC node.
 *
 * @param {object} node circuit node
 * @returns {object}
 */
export function dcProps(node) {
    const p = (node && node.props) || {};
    if (node.type === 'DC_SOURCE') {
        return {voltage: p.voltage === undefined ? 5 : p.voltage};
    }
    if (node.type === 'DC_RESISTOR') {
        return {resistance: p.resistance === undefined ? 1000 : p.resistance};
    }
    if (node.type === 'DC_SWITCH') {
        return {closed: p.closed === undefined ? 1 : p.closed};
    }
    if (node.type === 'DC_LED') {
        return {
            vf: p.vf === undefined ? 2 : p.vf,
            rOn: p.rOn === undefined ? 20 : p.rOn,
            maxCurrent: p.maxCurrent === undefined ? 0.03 : p.maxCurrent,
        };
    }
    return {};
}

/**
 * Check a finite numeric property against bounds.
 *
 * @param {*} value candidate
 * @param {number} min minimum
 * @param {number} max maximum
 * @returns {boolean}
 */
function inRange(value, min, max) {
    return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

/**
 * Validate properties of one DC node.
 *
 * @param {object} node circuit node
 * @returns {string|null} error code or null
 */
function checkDcProps(node) {
    const p = dcProps(node);
    if (node.type === 'DC_SOURCE') {
        return inRange(p.voltage, 0, 100) ? null : 'bad_prop';
    }
    if (node.type === 'DC_RESISTOR') {
        return inRange(p.resistance, 0.1, 10000000) ? null : 'bad_prop';
    }
    if (node.type === 'DC_SWITCH') {
        return p.closed === 0 || p.closed === 1 ? null : 'bad_prop';
    }
    if (node.type === 'DC_LED') {
        return inRange(p.vf, 0.1, 10) && inRange(p.rOn, 1, 10000) && inRange(p.maxCurrent, 0.001, 1) ? null : 'bad_prop';
    }
    return null;
}

/**
 * Structural validation of a DC circuit.
 *
 * @param {object} circuit parsed circuit
 * @returns {string|null} error code or null
 */
export function validateDc(circuit) {
    if (!circuit || circuit.schema !== SCHEMA || !isDcCircuit(circuit) ||
            !Array.isArray(circuit.nodes) || !Array.isArray(circuit.wires)) {
        return 'schema';
    }
    if (circuit.nodes.length > LIMITS.nodes || circuit.wires.length > LIMITS.wires) {
        return 'limit';
    }
    const byId = new Map();
    for (const node of circuit.nodes) {
        if (!DC_PINS[node.type] && node.type !== 'NOTE') {
            return 'unknown_type';
        }
        if (byId.has(node.id)) {
            return 'duplicate_id';
        }
        byId.set(node.id, node);
        const propErr = checkDcProps(node);
        if (propErr) {
            return propErr;
        }
    }
    const wireIds = new Set();
    for (const wire of circuit.wires) {
        if (wireIds.has(wire.id)) {
            return 'duplicate_id';
        }
        wireIds.add(wire.id);
        if (wire.from === wire.to) {
            return 'bad_pin';
        }
        const [fromId, fromPin] = String(wire.from).split(':');
        const [toId, toPin] = String(wire.to).split(':');
        const fromPins = DC_PINS[byId.get(fromId)?.type];
        const toPins = DC_PINS[byId.get(toId)?.type];
        if (!fromPins || !toPins || !fromPins.includes(fromPin) || !toPins.includes(toPin)) {
            return 'bad_pin';
        }
    }
    return null;
}

/**
 * Round to 6 decimal places and normalise -0 to 0.
 *
 * @param {number} v number
 * @returns {number}
 */
function round6(v) {
    const r = Math.round(v * 1e6) / 1e6;
    return r === 0 ? 0 : r;
}

/**
 * Build electrical nets using union-find; net 0 is ground.
 *
 * @param {object} circuit validated DC circuit
 * @returns {{hasGround: boolean, pinNet: Map<string, number>, netCount: number}}
 */
function buildNets(circuit) {
    const parent = new Map();
    const find = (k) => {
        let cur = k;
        while (parent.get(cur) !== cur) {
            cur = parent.get(cur);
        }
        let p = k;
        while (p !== cur) {
            const nxt = parent.get(p);
            parent.set(p, cur);
            p = nxt;
        }
        return cur;
    };
    const union = (a, b) => {
        const ra = find(a);
        const rb = find(b);
        if (ra !== rb) {
            parent.set(rb, ra);
        }
    };
    const allPins = [];
    const grounds = [];
    for (const node of circuit.nodes) {
        const pins = DC_PINS[node.type] || [];
        for (const pin of pins) {
            const key = node.id + ':' + pin;
            parent.set(key, key);
            allPins.push(key);
            if (node.type === 'DC_GROUND') {
                grounds.push(key);
            }
        }
    }
    if (!grounds.length) {
        return {hasGround: false, pinNet: new Map(), netCount: 0};
    }
    for (let i = 1; i < grounds.length; i++) {
        union(grounds[0], grounds[i]);
    }
    for (const wire of circuit.wires) {
        union(wire.from, wire.to);
    }
    const gndRoot = find(grounds[0]);
    const rootToNet = new Map([[gndRoot, 0]]);
    let nextNet = 1;
    const pinNet = new Map();
    for (const key of allPins) {
        const r = find(key);
        if (!rootToNet.has(r)) {
            rootToNet.set(r, nextNet++);
        }
        pinNet.set(key, rootToNet.get(r));
    }
    return {hasGround: true, pinNet, netCount: nextNet - 1};
}

/**
 * Gaussian elimination with partial pivoting on an S x S matrix A and vector b.
 *
 * @param {number[][]} a matrix (mutated)
 * @param {number[]} b right-hand side (mutated)
 * @returns {number[]|null} solution vector or null when singular
 */
function solveLinear(a, b) {
    const n = b.length;
    for (let k = 0; k < n; k++) {
        let pivot = k;
        let best = Math.abs(a[k][k]);
        for (let i = k + 1; i < n; i++) {
            const val = Math.abs(a[i][k]);
            if (val > best) {
                best = val;
                pivot = i;
            }
        }
        if (best < PIVOT_EPS) {
            return null;
        }
        if (pivot !== k) {
            const tmpRow = a[k];
            a[k] = a[pivot];
            a[pivot] = tmpRow;
            const tmpB = b[k];
            b[k] = b[pivot];
            b[pivot] = tmpB;
        }
        const diag = a[k][k];
        for (let i = k + 1; i < n; i++) {
            const factor = a[i][k] / diag;
            if (factor === 0) {
                continue;
            }
            for (let j = k + 1; j < n; j++) {
                a[i][j] -= factor * a[k][j];
            }
            b[i] -= factor * b[k];
        }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
        let sum = b[i];
        for (let j = i + 1; j < n; j++) {
            sum -= a[i][j] * x[j];
        }
        x[i] = sum / a[i][i];
    }
    return x;
}

/**
 * Stamp a conductance G between nets na and nb (0 = ground).
 *
 * @param {number[][]} a MNA matrix
 * @param {number} na net index of terminal a
 * @param {number} nb net index of terminal b
 * @param {number} g conductance in Siemens
 */
function stampConductance(a, na, nb, g) {
    if (na > 0) {
        a[na - 1][na - 1] += g;
    }
    if (nb > 0) {
        a[nb - 1][nb - 1] += g;
    }
    if (na > 0 && nb > 0) {
        a[na - 1][nb - 1] -= g;
        a[nb - 1][na - 1] -= g;
    }
}

/**
 * Assemble and solve the linear MNA system for a given set of LED ON states.
 *
 * @param {object} circuit validated DC circuit
 * @param {Map<string, number>} pinNet net index by pin key
 * @param {number} netCount number of non-ground nets
 * @param {object[]} branches DC_SOURCE and DC_AMMETER nodes
 * @param {Map<string, boolean>} ledState whether each LED is conducting
 * @returns {number[]|null} solution vector [V1..VN, Ib0..IbM-1] or null
 */
function solveStep(circuit, pinNet, netCount, branches, ledState) {
    const size = netCount + branches.length;
    const a = Array.from({length: size}, () => new Array(size).fill(0));
    const b = new Array(size).fill(0);
    for (let i = 0; i < netCount; i++) {
        a[i][i] += GMIN;
    }
    for (const node of circuit.nodes) {
        if (node.type === 'DC_RESISTOR') {
            const p = dcProps(node);
            stampConductance(a, pinNet.get(node.id + ':a'), pinNet.get(node.id + ':b'), 1 / p.resistance);
        } else if (node.type === 'DC_SWITCH') {
            const p = dcProps(node);
            if (p.closed === 1) {
                stampConductance(a, pinNet.get(node.id + ':a'), pinNet.get(node.id + ':b'), 1 / R_SWITCH_CLOSED);
            }
        } else if (node.type === 'DC_LED' && ledState.get(node.id)) {
            const p = dcProps(node);
            const na = pinNet.get(node.id + ':a');
            const nk = pinNet.get(node.id + ':k');
            const g = 1 / p.rOn;
            const ieq = p.vf / p.rOn;
            stampConductance(a, na, nk, g);
            if (na > 0) {
                b[na - 1] += ieq;
            }
            if (nk > 0) {
                b[nk - 1] -= ieq;
            }
        }
    }
    branches.forEach((node, idx) => {
        const row = netCount + idx;
        const np = pinNet.get(node.id + ':p');
        const nn = pinNet.get(node.id + ':n');
        if (np > 0) {
            a[np - 1][row] += 1;
            a[row][np - 1] += 1;
        }
        if (nn > 0) {
            a[nn - 1][row] -= 1;
            a[row][nn - 1] -= 1;
        }
        b[row] = node.type === 'DC_SOURCE' ? dcProps(node).voltage : 0;
    });
    return solveLinear(a, b);
}

/**
 * Read voltage of a net from a solution vector (net 0 is ground = 0 V).
 *
 * @param {number[]} sol solution vector
 * @param {number} net net index
 * @returns {number}
 */
function netVoltage(sol, net) {
    return net === 0 ? 0 : sol[net - 1];
}

/**
 * Extract component voltages, currents, pin potentials and LED states from a converged solution.
 *
 * @param {object} circuit validated DC circuit
 * @param {Map<string, number>} pinNet net index by pin key
 * @param {number} netCount non-ground net count
 * @param {object[]} branches DC_SOURCE and DC_AMMETER nodes
 * @param {Map<string, boolean>} ledState converged LED ON states
 * @param {number[]} sol MNA solution vector
 * @returns {{status: string, voltages: object, currents: object, pinVoltages: object, leds: object}}
 */
function collectResults(circuit, pinNet, netCount, branches, ledState, sol) {
    const pinVoltages = {};
    pinNet.forEach((net, key) => {
        pinVoltages[key] = round6(netVoltage(sol, net));
    });
    const branchIdx = new Map(branches.map((n, i) => [n.id, netCount + i]));
    const voltages = {};
    const currents = {};
    const ledResults = {};
    for (const node of circuit.nodes) {
        const t = node.type;
        if (t === 'DC_SOURCE' || t === 'DC_AMMETER' || t === 'DC_VOLTMETER') {
            const vp = netVoltage(sol, pinNet.get(node.id + ':p'));
            const vn = netVoltage(sol, pinNet.get(node.id + ':n'));
            voltages[node.id] = round6(vp - vn);
            if (t === 'DC_SOURCE') {
                currents[node.id] = round6(-sol[branchIdx.get(node.id)]);
            } else if (t === 'DC_AMMETER') {
                currents[node.id] = round6(sol[branchIdx.get(node.id)]);
            } else {
                currents[node.id] = 0;
            }
        } else if (t === 'DC_RESISTOR') {
            const p = dcProps(node);
            const v = netVoltage(sol, pinNet.get(node.id + ':a')) - netVoltage(sol, pinNet.get(node.id + ':b'));
            voltages[node.id] = round6(v);
            currents[node.id] = round6(v / p.resistance);
        } else if (t === 'DC_SWITCH') {
            const p = dcProps(node);
            const v = netVoltage(sol, pinNet.get(node.id + ':a')) - netVoltage(sol, pinNet.get(node.id + ':b'));
            voltages[node.id] = round6(v);
            currents[node.id] = p.closed === 1 ? round6(v / R_SWITCH_CLOSED) : 0;
        } else if (t === 'DC_LED') {
            const p = dcProps(node);
            const v = netVoltage(sol, pinNet.get(node.id + ':a')) - netVoltage(sol, pinNet.get(node.id + ':k'));
            const on = ledState.get(node.id);
            const cur = on ? Math.max(0, (v - p.vf) / p.rOn) : 0;
            voltages[node.id] = round6(v);
            currents[node.id] = round6(cur);
            ledResults[node.id] = {on, lit: cur >= 0.001, overcurrent: cur > p.maxCurrent};
        }
    }
    return {status: 'ok', voltages, currents, pinVoltages, leds: ledResults};
}

/**
 * Solve a validated DC circuit.
 *
 * @param {object} circuit validated DC circuit
 * @returns {{status: string, voltages: object, currents: object, pinVoltages: object, leds: object}}
 */
export function solveDc(circuit) {
    const empty = (status) => ({status, voltages: {}, currents: {}, pinVoltages: {}, leds: {}});
    const {hasGround, pinNet, netCount} = buildNets(circuit);
    if (!hasGround) {
        return empty('no_ground');
    }
    const branches = circuit.nodes.filter((n) => n.type === 'DC_SOURCE' || n.type === 'DC_AMMETER');
    const leds = circuit.nodes.filter((n) => n.type === 'DC_LED');
    const ledState = new Map(leds.map((n) => [n.id, false]));
    const maxIter = Math.max(20, 2 * leds.length + 4);
    let sol = null;
    for (let iter = 0; iter < maxIter; iter++) {
        sol = solveStep(circuit, pinNet, netCount, branches, ledState);
        if (!sol) {
            return empty('short_circuit');
        }
        let changed = false;
        for (const led of leds) {
            const p = dcProps(led);
            const vd = netVoltage(sol, pinNet.get(led.id + ':a')) - netVoltage(sol, pinNet.get(led.id + ':k'));
            const isOn = ledState.get(led.id);
            if (!isOn && vd > p.vf + LED_EPS) {
                ledState.set(led.id, true);
                changed = true;
            } else if (isOn && (vd - p.vf) / p.rOn < -LED_EPS) {
                ledState.set(led.id, false);
                changed = true;
            }
        }
        if (!changed) {
            break;
        }
    }
    return collectResults(circuit, pinNet, netCount, branches, ledState, sol);
}

/**
 * Run one DC golden test case.
 *
 * @param {{circuit: object, run: object}} testCase golden case
 * @returns {object}
 */
export function runDcCase(testCase) {
    const error = validateDc(testCase.circuit);
    if (error) {
        return {valid: false, error};
    }
    if (testCase.run.type === 'validate') {
        return {valid: true};
    }
    const res = solveDc(testCase.circuit);
    return {
        status: res.status,
        voltages: res.voltages,
        currents: res.currents,
        leds: res.leds,
    };
}
