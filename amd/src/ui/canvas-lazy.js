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
 * SVG drawing area: draws a circuit with signal colours, zoom and pan, drags components, draws wires between pins
 * and reports what the user did through callbacks. It never changes the circuit itself.
 *
 * @module     filter_logiclab/ui/canvas-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {sizeOf, baseSizeOf, rotationOf, pinPositions, outline, iecOutline, waypointPath, GRID} from './geometry-lazy';
import {routeAll, junctionDots, pinDirection, dcNets} from './dcroute-lazy';
import {SEQUENTIAL} from '../engine/gates-lazy';
import {isDcCircuit, DC_TYPES, dcProps} from '../engine/dc-lazy';
import {t} from './strings-lazy';

const NS = 'http://www.w3.org/2000/svg';
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 3;
const SWITCHES = ['INPUT', 'CLOCK', 'BUS_INPUT', 'DC_SWITCH'];

/**
 * Format a resistance value in ohms with a compact unit.
 *
 * @param {number} r ohms
 * @returns {string}
 */
function formatOhms(r) {
    if (r >= 1e6) {
        return Number((r / 1e6).toFixed(2)) + ' M\u03a9';
    }
    if (r >= 1e3) {
        return Number((r / 1e3).toFixed(2)) + ' k\u03a9';
    }
    return Number(r.toFixed(1)) + ' \u03a9';
}

/**
 * Format a current in A or mA.
 *
 * @param {number} a amperes
 * @returns {string}
 */
function formatAmps(a) {
    if (Math.abs(a) < 1 && Math.abs(a) >= 0.0001) {
        return Number((a * 1000).toFixed(1)) + ' mA';
    }
    return Number(a.toFixed(2)) + ' A';
}

/**
 * Format a voltage in V.
 *
 * @param {number} v volts
 * @returns {string}
 */
function formatVolts(v) {
    return Number(v.toFixed(2)) + ' V';
}

/**
 * Create an SVG element.
 *
 * @param {string} name tag name
 * @param {object} [attrs] attributes
 * @param {Element} [parent] parent to append to
 * @returns {Element}
 */
function svgEl(name, attrs = {}, parent = null) {
    const node = document.createElementNS(NS, name);
    Object.keys(attrs).forEach((key) => node.setAttribute(key, String(attrs[key])));
    if (parent) {
        parent.appendChild(node);
    }
    return node;
}

/**
 * Class suffix of a signal value.
 *
 * @param {number|string} v 0, 1 or 'X'
 * @returns {string}
 */
function valueClass(v) {
    return typeof v === 'number' && v > 1 ? 'vB' : 'v' + v;
}

/**
 * CSS class suffix for a wire in digital or DC mode.
 *
 * @param {object} wire wire object
 * @param {boolean} dcMode true in LogicLab DC mode
 * @param {number|string} v digital value
 * @param {object|null} dcResult DC solver result
 * @returns {string}
 */
function wireClass(wire, dcMode, v, dcResult) {
    if (!dcMode) {
        return valueClass(v);
    }
    if (dcResult && dcResult.status === 'short_circuit') {
        return 'dc-short';
    }
    const pv = dcResult && dcResult.status === 'ok' ? dcResult.pinVoltages[wire.from] : null;
    return pv !== null && Math.abs(pv) > 0.05 ? 'dc-hot' : 'dc-gnd';
}

/**
 * Tooltip value for a wire in digital or DC mode.
 *
 * @param {object} wire wire object
 * @param {boolean} dcMode true in LogicLab DC mode
 * @param {number|string} v digital value
 * @param {object|null} dcResult DC solver result
 * @returns {number|string}
 */
function wireShownValue(wire, dcMode, v, dcResult) {
    if (dcMode && dcResult && dcResult.status === 'ok' && dcResult.pinVoltages[wire.from] !== undefined) {
        return formatVolts(dcResult.pinVoltages[wire.from]);
    }
    return v;
}

export class Canvas {
    /**
     * @param {Element} host element that will contain the svg
     * @param {object} options editable flag and callbacks onToggle, onMove, onConnect, onSelect, onDelete, onNudge
     */
    constructor(host, options) {
        this.host = host;
        this.options = options;
        this.view = {x: 20, y: 20, k: 1};
        this.drag = null;
        this.iec = false;
        this.circuit = null;
        this.svg = svgEl('svg', {'class': 'logiclab-svg', 'role': 'group', 'aria-label': t('canvas_label')});
        this.layer = svgEl('g', {'class': 'logiclab-view'}, this.svg);
        host.appendChild(this.svg);
        this.svg.addEventListener('pointerdown', (e) => this.down(e));
        this.svg.addEventListener('pointermove', (e) => this.move(e));
        this.svg.addEventListener('pointerup', (e) => this.up(e));
        this.svg.addEventListener('pointercancel', () => this.cancel());
        this.svg.addEventListener('dblclick', (e) => {
            const wireEl = e.target.closest('[data-wire]');
            if (wireEl && this.options.editable && this.options.onResetWaypoints) {
                this.options.onResetWaypoints(wireEl.dataset.wire);
            }
        });
        this.svg.addEventListener('wheel', (e) => {
            e.preventDefault();
            const p = this.localPoint(e);
            this.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y);
        }, {passive: false});
        host.addEventListener('keydown', (e) => this.key(e));
        this.applyView();
    }

    /**
     * Apply the pan and zoom to the drawing layer.
     */
    applyView() {
        const {x, y, k} = this.view;
        this.layer.setAttribute('transform', `translate(${x},${y}) scale(${k})`);
    }

    /**
     * Pointer position inside the svg, in screen pixels.
     *
     * @param {PointerEvent} e event
     * @returns {{x: number, y: number}}
     */
    localPoint(e) {
        const rect = this.svg.getBoundingClientRect();
        return {x: e.clientX - rect.left, y: e.clientY - rect.top};
    }

    /**
     * Pointer position in circuit coordinates.
     *
     * @param {PointerEvent} e event
     * @returns {{x: number, y: number}}
     */
    modelPoint(e) {
        const p = this.localPoint(e);
        return {x: (p.x - this.view.x) / this.view.k, y: (p.y - this.view.y) / this.view.k};
    }

    /**
     * Zoom around a screen point.
     *
     * @param {number} factor multiplier
     * @param {number} [cx] centre x in screen pixels (default: middle)
     * @param {number} [cy] centre y in screen pixels (default: middle)
     */
    zoom(factor, cx, cy) {
        const rect = this.svg.getBoundingClientRect();
        const px = cx === undefined ? rect.width / 2 : cx;
        const py = cy === undefined ? rect.height / 2 : cy;
        const k = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.view.k * factor));
        const ratio = k / this.view.k;
        this.view.x = px - (px - this.view.x) * ratio;
        this.view.y = py - (py - this.view.y) * ratio;
        this.view.k = k;
        this.applyView();
    }

    /**
     * Fit the whole circuit into the visible area.
     */
    fit() {
        if (!this.circuit || !this.circuit.nodes.length) {
            return;
        }
        let x1 = Infinity;
        let y1 = Infinity;
        let x2 = -Infinity;
        let y2 = -Infinity;
        this.circuit.nodes.forEach((n) => {
            const {w, h} = sizeOf(n);
            x1 = Math.min(x1, n.x);
            y1 = Math.min(y1, n.y - 16);
            x2 = Math.max(x2, n.x + w);
            y2 = Math.max(y2, n.y + h);
        });
        // A wire may be routed around the components, outside of their area.
        const wires = this.layer.querySelector('.logiclab-wires');
        const box = wires ? wires.getBBox() : null;
        if (box && (box.width || box.height)) {
            x1 = Math.min(x1, box.x);
            y1 = Math.min(y1, box.y);
            x2 = Math.max(x2, box.x + box.width);
            y2 = Math.max(y2, box.y + box.height);
        }
        const rect = this.svg.getBoundingClientRect();
        if (!rect.width || !rect.height) {
            this.fitWhenVisible();
            return;
        }
        const pad = 24;
        const fitW = (rect.width - 2 * pad) / (x2 - x1);
        const fitH = (rect.height - 2 * pad) / (y2 - y1);
        const k = Math.min(1.5, Math.max(MIN_ZOOM, Math.min(fitW, fitH)));
        this.view = {k, x: pad - x1 * k + (rect.width - 2 * pad - (x2 - x1) * k) / 2, y: pad - y1 * k};
        this.applyView();
    }

    /**
     * Fit later: a drawing that is built while hidden (a collapsed panel or section) has no size to fit into yet.
     */
    fitWhenVisible() {
        if (this.resizeWatch || typeof ResizeObserver === 'undefined') {
            return;
        }
        this.resizeWatch = new ResizeObserver(() => {
            const rect = this.svg.getBoundingClientRect();
            if (rect.width && rect.height) {
                this.resizeWatch.disconnect();
                this.resizeWatch = null;
                this.fit();
            }
        });
        this.resizeWatch.observe(this.svg);
    }

    /**
     * Pixel position of a pin of a node, in circuit coordinates.
     *
     * @param {object} node circuit node
     * @param {string} dir 'inputs' or 'outputs'
     * @param {string} pin pin name
     * @returns {{x: number, y: number}}
     */
    pinPoint(node, dir, pin) {
        const p = pinPositions(node)[dir][pin];
        return {x: node.x + p.x, y: node.y + p.y};
    }

    /**
     * Draw the circuit.
     *
     * @param {object} circuit circuit with positions
     * @param {function(string): (number|string)} valueOf value of an output pin key "node:pin"
     * @param {{type: string, id: string}|null} selection selected node or wire
     * @param {object|null} [dcResult] DC solver result when in DC mode
     */
    render(circuit, valueOf, selection, dcResult = null) {
        this.circuit = circuit;
        this.dcResult = dcResult;
        const dcMode = isDcCircuit(circuit);
        while (this.layer.firstChild) {
            this.layer.removeChild(this.layer.firstChild);
        }
        const byId = new Map(circuit.nodes.map((n) => [n.id, n]));
        const wires = svgEl('g', {'class': 'logiclab-wires'}, this.layer);
        const inputValue = new Map();
        const nets = dcMode ? dcNets(circuit.wires) : null;
        const obstacles = circuit.nodes.filter((n) => n.type !== 'NOTE').map((n) => {
            const {w, h} = sizeOf(n);
            const text = n.type === 'DC_GROUND' ? 0 : 16;
            return {id: n.id, x1: n.x, y1: n.y - text, x2: n.x + w, y2: n.y + h + (dcMode ? text : 6)};
        });
        const wireInputs = circuit.wires.map((wire) => {
            const [fromId, fromPin] = wire.from.split(':');
            const [toId, toPin] = wire.to.split(':');
            const from = byId.get(fromId);
            const to = byId.get(toId);
            const fromDir = dcMode ? 'dc' : 'outputs';
            const toDir = dcMode ? 'dc' : 'inputs';
            const a = this.pinPoint(from, fromDir, fromPin);
            const b = this.pinPoint(to, toDir, toPin);
            const da = pinDirection(pinPositions(from)[fromDir][fromPin], sizeOf(from));
            const db = pinDirection(pinPositions(to)[toDir][toPin], sizeOf(to));
            return {a: {...a, ...da}, b: {...b, ...db}, net: dcMode ? nets.get(wire.from) : wire.from};
        });
        const routed = routeAll(wireInputs, obstacles, true);
        const classOfNet = new Map();
        circuit.wires.forEach((wire, i) => {
            const [fromId] = wire.from.split(':');
            const [toId] = wire.to.split(':');
            const from = byId.get(fromId);
            const to = byId.get(toId);
            const v = dcMode ? '' : valueOf(wire.from);
            if (!dcMode) {
                inputValue.set(wire.to, v);
            }
            const selected = selection && selection.type === 'wire' && selection.id === wire.id;
            const state = wireClass(wire, dcMode, v, dcResult);
            classOfNet.set(wireInputs[i].net, state);
            const cls = 'logiclab-wire ' + state;
            const hasWp = Array.isArray(wire.waypoints) && wire.waypoints.length > 0;
            const wp = hasWp ? waypointPath(wireInputs[i].a, wire.waypoints, wireInputs[i].b) : null;
            const drawnD = wp ? wp.d : routed.drawn[i];
            const hitD = wp ? wp.d : routed.paths[i];
            svgEl('path', {'d': drawnD, 'class': cls + (selected ? ' selected' : '') + (wire.locked ? ' locked' : ''),
                'aria-hidden': 'true'}, wires);
            const hit = svgEl('path', {'d': hitD, 'class': 'logiclab-wire-hit', 'data-wire': wire.id}, wires);
            const title = svgEl('title', {}, hit);
            const shown = wireShownValue(wire, dcMode, v, dcResult);
            title.textContent = t('wire_aria', {from: from.label || from.id, to: to.label || to.id, value: shown});
            if (selected && this.options.editable && (!wire.locked || this.options.lockable === true)) {
                this.drawWireHandles(wires, wire, wireInputs[i].a, wireInputs[i].b);
            }
        });
        junctionDots(routed.segments).forEach((dot) => {
            svgEl('circle', {
                cx: dot.x, cy: dot.y, r: 3,
                'class': 'logiclab-dot ' + (classOfNet.get(dot.net) || 'v0'),
                'aria-hidden': 'true',
            }, wires);
        });
        circuit.nodes.forEach((node) => this.drawNode(node, valueOf, inputValue, selection));
        this.temp = svgEl('path', {'class': 'logiclab-temp-wire', 'd': ''}, this.layer);
    }

    /**
     * Draw one component with its pins.
     *
     * @param {object} node circuit node
     * @param {function(string): (number|string)} valueOf output pin value
     * @param {Map<string, (number|string)>} inputValue value arriving at each wired input pin
     * @param {object|null} selection current selection
     */
    drawNode(node, valueOf, inputValue, selection) {
        const pins = pinPositions(node);
        const selected = selection && selection.type === 'node' && selection.id === node.id;
        const g = svgEl('g', {
            'class': `logiclab-node type-${node.type}` + (selected ? ' selected' : '') + (node.locked ? ' locked' : ''),
            'data-node': node.id, 'transform': `translate(${node.x},${node.y})`,
        }, this.layer);
        const value = this.nodeValue(node, pins, valueOf, inputValue);
        g.setAttribute('role', 'img');
        g.setAttribute('aria-label', t('node_aria', {type: t('type_' + node.type), label: node.label || node.id, value}));
        const rot = rotationOf(node);
        let bodyGroup = g;
        if (rot) {
            const {w: bw, h: bh} = baseSizeOf(node);
            let tr = `translate(${bw},${bh}) rotate(180)`;
            if (rot === 90) {
                tr = `translate(${bh},0) rotate(90)`;
            } else if (rot === 270) {
                tr = `translate(0,${bw}) rotate(270)`;
            }
            bodyGroup = svgEl('g', {'class': 'logiclab-body-rot', 'transform': tr}, g);
        }
        this.drawBody(bodyGroup, node, value, inputValue);
        if (rot) {
            bodyGroup.querySelectorAll('text').forEach((el) => {
                const tx = el.getAttribute('x') || '0';
                const ty = el.getAttribute('y') || '0';
                el.setAttribute('transform', `rotate(${-rot} ${tx} ${ty})`);
            });
        }
        if (node.type !== 'NOTE' && node.label) {
            this.text(g, sizeOf(node).w / 2, -6, node.label, 'logiclab-label');
        }
        this.drawPins(g, node, pins, valueOf, inputValue);
    }

    /**
     * Draw draggable waypoint handles on a selected wire.
     *
     * @param {Element} parent wire group
     * @param {object} wire wire object
     * @param {{x: number, y: number}} a start pin
     * @param {{x: number, y: number}} b end pin
     */
    drawWireHandles(parent, wire, a, b) {
        const wps = Array.isArray(wire.waypoints) ? wire.waypoints : [];
        wps.forEach((pt, idx) => {
            svgEl('circle', {
                cx: pt.x, cy: pt.y, r: 5,
                'class': 'logiclab-wp-handle',
                'data-wp-wire': wire.id,
                'data-wp-idx': idx,
            }, parent);
        });
        const midA = wps.length ? wps[wps.length - 1] : a;
        const mx = Math.round(((midA.x + b.x) / 2) / GRID) * GRID;
        const my = Math.round(((midA.y + b.y) / 2) / GRID) * GRID;
        svgEl('circle', {
            cx: mx, cy: my, r: 5,
            'class': 'logiclab-wp-add',
            'data-wp-add': wire.id,
        }, parent);
    }

    /**
     * The value a component shows: the signal it drives, or the signal arriving at an output LED.
     *
     * @param {object} node circuit node
     * @param {object} pins pin positions
     * @param {function(string): (number|string)} valueOf output pin value
     * @param {Map<string, (number|string)>} inputValue input pin values
     * @returns {number|string}
     */
    nodeValue(node, pins, valueOf, inputValue) {
        if (DC_TYPES.includes(node.type)) {
            if (!this.dcResult || this.dcResult.status !== 'ok') {
                return '';
            }
            if (node.type === 'DC_AMMETER') {
                return formatAmps(this.dcResult.currents[node.id] || 0);
            }
            if (node.type === 'DC_VOLTMETER') {
                return formatVolts(this.dcResult.voltages[node.id] || 0);
            }
            if (node.type === 'DC_SOURCE') {
                return formatVolts(dcProps(node).voltage);
            }
            if (node.type === 'DC_RESISTOR') {
                return formatOhms(dcProps(node).resistance);
            }
            return '';
        }
        let shown = '';
        if (node.type === 'OUTPUT' || node.type === 'BUS_OUTPUT') {
            shown = inputValue.get(node.id + ':in');
        } else if (pins.outputs.out) {
            shown = valueOf(node.id + ':out');
        } else if (pins.outputs.Q) {
            shown = valueOf(node.id + ':Q');
        }
        return shown === undefined ? 'X' : shown;
    }

    /**
     * Draw the body of a component: gate outline, LED, switch, note, DC symbol or box.
     *
     * @param {Element} g node group
     * @param {object} node circuit node
     * @param {number|string} value displayed value
     * @param {Map<string, (number|string)>} inputValue value arriving at each wired input pin
     */
    drawBody(g, node, value, inputValue) {
        if (DC_TYPES.includes(node.type)) {
            this.drawDcBody(g, node);
            return;
        }
        const {w, h} = baseSizeOf(node);
        const symbol = this.iec ? iecOutline(node) : outline(node);
        if (symbol) {
            symbol.paths.forEach((d) => svgEl('path', {'d': d, 'class': 'logiclab-body'}, g));
            if (symbol.label) {
                this.text(g, (w - (symbol.bubble ? 10 : 0)) / 2, h / 2 + 5, symbol.label, 'logiclab-type');
            }
            if (symbol.bubble) {
                const b = symbol.bubble;
                svgEl('circle', {'cx': b.cx, 'cy': b.cy, 'r': b.r, 'class': 'logiclab-body'}, g);
            }
        } else if (node.type === 'OUTPUT') {
            svgEl('circle', {'cx': w / 2, 'cy': h / 2, 'r': 16, 'class': 'logiclab-body led ' + valueClass(value)}, g);
            this.text(g, w / 2, h / 2 + 5, value, 'logiclab-value');
        } else if (node.type === 'SEVEN_SEG') {
            this.drawDisplay(g, node, inputValue);
        } else if (['SUBCIRCUIT', 'SPLITTER', 'MERGER', 'ALU', 'RAM', 'ROM'].includes(node.type)) {
            this.drawBlock(g, node);
        } else if (node.type === 'NOTE') {
            svgEl('rect', {'width': w, 'height': h, 'rx': 4, 'class': 'logiclab-body note'}, g);
            this.text(g, 6, 24, node.label || '', 'logiclab-note-text', 'start');
        } else if (SEQUENTIAL.includes(node.type)) {
            svgEl('rect', {'width': w, 'height': h, 'rx': 4, 'class': 'logiclab-body'}, g);
            this.text(g, w / 2, 16, node.type.replace('_', ' '), 'logiclab-type');
        } else {
            svgEl('rect', {'width': w, 'height': h, 'rx': 6, 'class': 'logiclab-body switch ' + valueClass(value)}, g);
            const constant = node.type.startsWith('CONST');
            this.text(g, w / 2, h / 2 + 5, constant ? node.type.slice(-1) : String(value), 'logiclab-value');
        }
    }

    /**
     * Integrated circuit, splitter or merger: a box with a title.
     *
     * @param {Element} g node group
     * @param {object} node circuit node
     */
    drawBlock(g, node) {
        const {w, h} = baseSizeOf(node);
        if (['ALU', 'RAM', 'ROM'].includes(node.type)) {
            const p = node.props || {};
            const size = node.type === 'ALU' ? (p.width || 4) + ' bit' :
                Math.pow(2, p.addrWidth || 3) + ' \u00d7 ' + (p.dataWidth || 4);
            svgEl('rect', {'width': w, 'height': h, 'rx': 4, 'class': 'logiclab-body ic'}, g);
            this.text(g, w / 2, 14, t('type_' + node.type) + ' ' + size, 'logiclab-type');
        } else if (node.type === 'SUBCIRCUIT') {
            svgEl('rect', {'width': w, 'height': h, 'rx': 4, 'class': 'logiclab-body ic'}, g);
            const def = (this.circuit.ics || {})[node.props.ic];
            this.text(g, w / 2, 14, node.label || (def && def.meta && def.meta.title) || node.props.ic, 'logiclab-type');
        } else {
            svgEl('rect', {'width': w, 'height': h, 'rx': 4, 'class': 'logiclab-body'}, g);
            this.text(g, w / 2, h / 2 + 5, '/' + String((node.props && node.props.width) || 4), 'logiclab-type');
        }
    }

    /**
     * Seven-segment display: the box and the lit segments, in the order a to g.
     *
     * @param {Element} g node group
     * @param {object} node circuit node
     * @param {Map<string, (number|string)>} inputValue value arriving at each wired input pin
     */
    drawDisplay(g, node, inputValue) {
        const {w, h} = baseSizeOf(node);
        svgEl('rect', {'width': w, 'height': h, 'rx': 4, 'class': 'logiclab-body display'}, g);
        const segments = {
            a: [28, 16, 24, 6], b: [54, 24, 6, 36], c: [54, 74, 6, 36], d: [28, 112, 24, 6],
            e: [20, 74, 6, 36], f: [20, 24, 6, 36], g: [28, 64, 24, 6],
        };
        Object.keys(segments).forEach((name) => {
            const [x, y, sw, sh] = segments[name];
            const v = inputValue.has(node.id + ':' + name) ? inputValue.get(node.id + ':' + name) : 'X';
            svgEl('rect', {'x': x, 'y': y, 'width': sw, 'height': sh, 'rx': 2, 'class': 'logiclab-segment ' + valueClass(v)}, g);
        });
    }

    /**
     * Draw schematic symbols for LogicLab DC mode components.
     *
     * @param {Element} g node group
     * @param {object} node circuit node
     */
    drawDcBody(g, node) {
        const {w, h} = baseSizeOf(node);
        const ok = this.dcResult && this.dcResult.status === 'ok';
        const p = dcProps(node);
        if (node.type === 'DC_GROUND') {
            svgEl('rect', {'x': 4, 'y': 0, 'width': 32, 'height': 34, 'fill': 'transparent'}, g);
            svgEl('path', {'d': 'M20,0 V16 M6,16 H34 M11,22 H29 M16,28 H24', 'class': 'logiclab-dc-stroke'}, g);
        } else if (node.type === 'DC_SOURCE') {
            svgEl('path', {'d': `M0,20 H14 M46,20 H${w}`, 'class': 'logiclab-dc-stroke'}, g);
            svgEl('circle', {'cx': 30, 'cy': 20, 'r': 16, 'class': 'logiclab-body'}, g);
            this.text(g, 22, 24, '+', 'logiclab-dc-sign');
            this.text(g, 38, 24, '\u2212', 'logiclab-dc-sign');
            this.text(g, 30, h + 12, formatVolts(p.voltage), 'logiclab-dc-readout');
        } else if (node.type === 'DC_RESISTOR') {
            svgEl('path', {'d': `M0,20 H14 M66,20 H${w}`, 'class': 'logiclab-dc-stroke'}, g);
            svgEl('rect', {'x': 14, 'y': 10, 'width': 52, 'height': 20, 'rx': 2, 'class': 'logiclab-body'}, g);
            this.text(g, 40, 24, formatOhms(p.resistance), 'logiclab-dc-readout');
        } else if (node.type === 'DC_SWITCH') {
            const lever = p.closed === 1 ? 'M24,20 L56,20' : 'M24,20 L54,6';
            svgEl('rect', {'x': 10, 'y': 4, 'width': 60, 'height': 32, 'fill': 'transparent'}, g);
            svgEl('path', {'d': `M0,20 H24 M56,20 H${w} ${lever}`, 'class': 'logiclab-dc-stroke'}, g);
            svgEl('circle', {'cx': 24, 'cy': 20, 'r': 3, 'class': 'logiclab-body'}, g);
            svgEl('circle', {'cx': 56, 'cy': 20, 'r': 3, 'class': 'logiclab-body'}, g);
        } else if (node.type === 'DC_LED') {
            this.drawDcLed(g, node, w, h, ok);
        } else if (node.type === 'DC_VOLTMETER' || node.type === 'DC_AMMETER') {
            this.drawDcMeter(g, node, w, h, ok);
        }
    }

    /**
     * Draw a DC LED symbol with glow or overcurrent highlight.
     *
     * @param {Element} g node group
     * @param {object} node LED node
     * @param {number} w width
     * @param {number} h height
     * @param {boolean} ok solver status is ok
     */
    drawDcLed(g, node, w, h, ok) {
        const info = ok && this.dcResult.leds[node.id] ? this.dcResult.leds[node.id] : {lit: false, overcurrent: false};
        let cls = 'dc-led-off';
        if (info.overcurrent) {
            cls = 'dc-led-over';
        } else if (info.lit) {
            cls = 'dc-led-lit';
        }
        svgEl('circle', {'cx': 30, 'cy': 20, 'r': 16, 'class': 'logiclab-body ' + cls}, g);
        svgEl('path', {'d': `M0,20 H20 M40,20 H${w} M20,11 L36,20 L20,29 Z M36,11 V29`, 'class': 'logiclab-dc-stroke'}, g);
        if (ok) {
            this.text(g, 30, h + 12, formatAmps(this.dcResult.currents[node.id] || 0), 'logiclab-dc-readout');
        }
    }

    /**
     * Draw a DC voltmeter or ammeter with live reading.
     *
     * @param {Element} g node group
     * @param {object} node meter node
     * @param {number} w width
     * @param {number} h height
     * @param {boolean} ok solver status is ok
     */
    drawDcMeter(g, node, w, h, ok) {
        const isV = node.type === 'DC_VOLTMETER';
        svgEl('path', {'d': `M0,20 H14 M46,20 H${w}`, 'class': 'logiclab-dc-stroke'}, g);
        svgEl('circle', {'cx': 30, 'cy': 20, 'r': 16, 'class': 'logiclab-body dc-meter'}, g);
        this.text(g, 30, 25, isV ? 'V' : 'A', 'logiclab-type');
        let reading = '—';
        if (ok) {
            reading = isV ? formatVolts(this.dcResult.voltages[node.id] || 0) :
                formatAmps(this.dcResult.currents[node.id] || 0);
        }
        this.text(g, 30, h + 12, reading, 'logiclab-dc-readout');
    }

    /**
     * Pin dots, pin names of flip-flops and the invisible hit areas.
     *
     * @param {Element} g node group
     * @param {object} node circuit node
     * @param {object} pins pin positions
     * @param {function(string): (number|string)} valueOf output pin value
     * @param {Map<string, (number|string)>} inputValue input pin values
     */
    drawPins(g, node, pins, valueOf, inputValue) {
        if (pins.dc) {
            Object.keys(pins.dc).forEach((name) => {
                const p = pins.dc[name];
                svgEl('circle', {'cx': p.x, 'cy': p.y, 'r': 3.5, 'class': 'logiclab-pin dc-pin'}, g);
                svgEl('circle', {'cx': p.x, 'cy': p.y, 'r': 9, 'class': 'logiclab-pin-hit', 'data-node': node.id,
                    'data-pin': name, 'data-dir': 'dc'}, g);
            });
            return;
        }
        const named = SEQUENTIAL.includes(node.type) ||
            ['SEVEN_SEG', 'TRISTATE', 'SUBCIRCUIT', 'SPLITTER', 'MERGER', 'ALU', 'RAM', 'ROM'].includes(node.type);
        Object.keys(pins.inputs).forEach((name) => {
            const p = pins.inputs[name];
            const key = node.id + ':' + name;
            const v = inputValue.has(key) ? inputValue.get(key) : 'X';
            svgEl('circle', {'cx': p.x, 'cy': p.y, 'r': 3, 'class': 'logiclab-pin ' + valueClass(v)}, g);
            svgEl('circle', {'cx': p.x, 'cy': p.y, 'r': 9, 'class': 'logiclab-pin-hit', 'data-node': node.id, 'data-pin': name,
                'data-dir': 'in'}, g);
            if (named) {
                this.text(g, p.x + 6, p.y + 4, name, 'logiclab-pin-name', 'start');
            }
        });
        Object.keys(pins.outputs).forEach((name) => {
            const p = pins.outputs[name];
            const v = valueOf(node.id + ':' + name);
            svgEl('circle', {'cx': p.x, 'cy': p.y, 'r': 3, 'class': 'logiclab-pin ' + valueClass(v)}, g);
            svgEl('circle', {'cx': p.x, 'cy': p.y, 'r': 9, 'class': 'logiclab-pin-hit', 'data-node': node.id, 'data-pin': name,
                'data-dir': 'out'}, g);
            if (named) {
                this.text(g, p.x - 6, p.y + 4, name, 'logiclab-pin-name', 'end');
            }
        });
    }

    /**
     * Add an SVG text element.
     *
     * @param {Element} parent parent element
     * @param {number} x x position
     * @param {number} y y position
     * @param {string} content text
     * @param {string} cls css class
     * @param {string} [anchor] text-anchor
     */
    text(parent, x, y, content, cls, anchor = 'middle') {
        const node = svgEl('text', {'x': x, 'y': y, 'class': cls, 'text-anchor': anchor, 'aria-hidden': 'true'}, parent);
        node.textContent = content;
    }

    /**
     * Pointer down: start dragging a node, a wire or the background.
     *
     * @param {PointerEvent} e event
     */
    down(e) {
        if (e.button > 0) {
            return;
        }
        this.host.focus({preventScroll: true});
        const wpHandle = e.target.closest('[data-wp-wire]');
        const wpAdd = e.target.closest('[data-wp-add]');
        const pin = e.target.closest('[data-pin]');
        const nodeEl = e.target.closest('[data-node]');
        const wireEl = e.target.closest('[data-wire]');
        this.svg.setPointerCapture(e.pointerId);
        if (wpHandle && this.options.editable) {
            this.drag = {kind: 'waypoint', wireId: wpHandle.dataset.wpWire, idx: Number(wpHandle.dataset.wpIdx)};
        } else if (wpAdd && this.options.editable) {
            const wire = this.circuit.wires.find((w) => w.id === wpAdd.dataset.wpAdd);
            const pts = Array.isArray(wire && wire.waypoints) ? wire.waypoints.map((pt) => ({...pt})) : [];
            const p = this.modelPoint(e);
            pts.push({x: Math.round(p.x / GRID) * GRID, y: Math.round(p.y / GRID) * GRID});
            const idx = pts.length - 1;
            if (this.options.onWaypoints) {
                this.options.onWaypoints(wpAdd.dataset.wpAdd, pts, false);
            }
            this.drag = {kind: 'waypoint', wireId: wpAdd.dataset.wpAdd, idx};
        } else if (pin && this.options.editable) {
            this.drag = {kind: 'wire', node: pin.dataset.node, pin: pin.dataset.pin, dir: pin.dataset.dir};
            this.options.onSelect({type: 'node', id: pin.dataset.node});
        } else if (nodeEl) {
            const id = nodeEl.dataset.node;
            const node = this.circuit.nodes.find((n) => n.id === id);
            const p = this.modelPoint(e);
            this.drag = {kind: 'node', id, startX: p.x, startY: p.y, x: node.x, y: node.y, moved: false,
                movable: this.options.editable && (!node.locked || this.options.lockable === true)};
            this.options.onSelect({type: 'node', id});
        } else if (wireEl) {
            this.options.onSelect({type: 'wire', id: wireEl.dataset.wire});
        } else {
            const p = this.localPoint(e);
            this.drag = {kind: 'pan', x: p.x, y: p.y, vx: this.view.x, vy: this.view.y};
            this.options.onSelect(null);
        }
    }

    /**
     * Pointer move: move the node, extend the temporary wire or pan.
     *
     * @param {PointerEvent} e event
     */
    move(e) {
        const d = this.drag;
        if (!d) {
            return;
        }
        if (d.kind === 'pan') {
            const p = this.localPoint(e);
            this.view.x = d.vx + p.x - d.x;
            this.view.y = d.vy + p.y - d.y;
            this.applyView();
        } else if (d.kind === 'node' && d.movable) {
            const p = this.modelPoint(e);
            const x = Math.round((d.x + p.x - d.startX) / GRID) * GRID;
            const y = Math.round((d.y + p.y - d.startY) / GRID) * GRID;
            const node = this.circuit.nodes.find((n) => n.id === d.id);
            if (x !== node.x || y !== node.y) {
                d.moved = true;
                this.options.onMove(d.id, x, y, false);
            }
        } else if (d.kind === 'waypoint') {
            const wire = this.circuit.wires.find((w) => w.id === d.wireId);
            if (wire && Array.isArray(wire.waypoints) && wire.waypoints[d.idx] && this.options.onWaypoints) {
                const p = this.modelPoint(e);
                const x = Math.round(p.x / GRID) * GRID;
                const y = Math.round(p.y / GRID) * GRID;
                if (x !== wire.waypoints[d.idx].x || y !== wire.waypoints[d.idx].y) {
                    const next = wire.waypoints.map((pt, i) => (i === d.idx ? {x, y} : {...pt}));
                    this.options.onWaypoints(d.wireId, next, false);
                }
            }
        } else if (d.kind === 'wire') {
            const node = this.circuit.nodes.find((n) => n.id === d.node);
            let dir = 'inputs';
            if (d.dir === 'dc') {
                dir = 'dc';
            } else if (d.dir === 'out') {
                dir = 'outputs';
            }
            const a = this.pinPoint(node, dir, d.pin);
            const b = this.modelPoint(e);
            this.temp.setAttribute('d', `M${a.x},${a.y} L${b.x},${b.y}`);
        }
    }

    /**
     * Pointer up: finish the drag, toggle a switch or connect two pins.
     *
     * @param {PointerEvent} e event
     */
    up(e) {
        const d = this.drag;
        this.drag = null;
        if (!d) {
            return;
        }
        if (d.kind === 'node') {
            const node = this.circuit.nodes.find((n) => n.id === d.id);
            if (d.moved) {
                this.options.onMove(d.id, node.x, node.y, true);
            } else if (SWITCHES.includes(node.type)) {
                this.options.onToggle(d.id);
            }
        } else if (d.kind === 'waypoint') {
            const wire = this.circuit.wires.find((w) => w.id === d.wireId);
            if (wire && Array.isArray(wire.waypoints) && this.options.onWaypoints) {
                this.options.onWaypoints(d.wireId, wire.waypoints, true);
            }
        } else if (d.kind === 'wire') {
            this.finishWire(e, d);
        }
    }

    /**
     * Finish a wire drag by connecting two compatible pins.
     *
     * @param {PointerEvent} e event
     * @param {object} d drag descriptor
     */
    finishWire(e, d) {
        this.temp.setAttribute('d', '');
        const target = document.elementFromPoint(e.clientX, e.clientY);
        const pin = target && target.closest ? target.closest('[data-pin]') : null;
        if (!pin) {
            return;
        }
        const mine = d.node + ':' + d.pin;
        const other = pin.dataset.node + ':' + pin.dataset.pin;
        if (d.dir === 'dc' && pin.dataset.dir === 'dc') {
            if (mine !== other) {
                this.options.onConnect(mine, other);
            }
        } else if (pin.dataset.dir !== d.dir && d.dir !== 'dc' && pin.dataset.dir !== 'dc') {
            this.options.onConnect(d.dir === 'out' ? mine : other, d.dir === 'out' ? other : mine);
        }
    }

    /**
     * Pointer cancelled: forget the drag.
     */
    cancel() {
        this.drag = null;
        if (this.temp) {
            this.temp.setAttribute('d', '');
        }
    }

    /**
     * Keyboard on the drawing area: delete and nudge the selection.
     *
     * @param {KeyboardEvent} e event
     */
    key(e) {
        if (!this.options.editable || e.target.closest('input, select, textarea, button')) {
            return;
        }
        const arrows = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
        if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            this.options.onDelete();
        } else if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault();
            if (this.options.onRotate) {
                this.options.onRotate(e.shiftKey ? -90 : 90);
            }
        } else if (arrows[e.key]) {
            e.preventDefault();
            this.options.onNudge(arrows[e.key][0] * GRID, arrows[e.key][1] * GRID);
        }
    }
}
