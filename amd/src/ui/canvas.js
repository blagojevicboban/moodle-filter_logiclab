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
 * @module     filter_logiclab/ui/canvas
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {sizeOf, pinPositions, outline, iecOutline, routeWire, lane, GRID} from './geometry';
import {SEQUENTIAL} from '../engine/gates';
import {t} from './strings';

const NS = 'http://www.w3.org/2000/svg';
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 3;
const SWITCHES = ['INPUT', 'CLOCK', 'BUS_INPUT'];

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
        const rect = this.svg.getBoundingClientRect();
        const pad = 24;
        const fitW = (rect.width - 2 * pad) / (x2 - x1);
        const fitH = (rect.height - 2 * pad) / (y2 - y1);
        const k = Math.min(1.5, Math.max(MIN_ZOOM, Math.min(fitW, fitH)));
        this.view = {k, x: pad - x1 * k + (rect.width - 2 * pad - (x2 - x1) * k) / 2, y: pad - y1 * k};
        this.applyView();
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
     */
    render(circuit, valueOf, selection) {
        this.circuit = circuit;
        while (this.layer.firstChild) {
            this.layer.removeChild(this.layer.firstChild);
        }
        const byId = new Map(circuit.nodes.map((n) => [n.id, n]));
        const wires = svgEl('g', {'class': 'logiclab-wires'}, this.layer);
        const inputValue = new Map();
        circuit.wires.forEach((wire) => {
            const [fromId, fromPin] = wire.from.split(':');
            const [toId, toPin] = wire.to.split(':');
            const from = byId.get(fromId);
            const to = byId.get(toId);
            const a = this.pinPoint(from, 'outputs', fromPin);
            const b = this.pinPoint(to, 'inputs', toPin);
            const v = valueOf(wire.from);
            inputValue.set(wire.to, v);
            const bottom = Math.max(from.y + sizeOf(from).h, to.y + sizeOf(to).h);
            const d = routeWire(a, b, lane(wire.from), bottom);
            const selected = selection && selection.type === 'wire' && selection.id === wire.id;
            svgEl('path', {'d': d, 'class': 'logiclab-wire ' + valueClass(v) + (selected ? ' selected' : '') +
                (wire.locked ? ' locked' : ''),
                'aria-hidden': 'true'}, wires);
            const hit = svgEl('path', {'d': d, 'class': 'logiclab-wire-hit', 'data-wire': wire.id}, wires);
            const title = svgEl('title', {}, hit);
            title.textContent = t('wire_aria', {from: from.label || from.id, to: to.label || to.id, value: v});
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
        this.drawBody(g, node, value, inputValue);
        if (node.type !== 'NOTE' && node.label) {
            this.text(g, sizeOf(node).w / 2, -6, node.label, 'logiclab-label');
        }
        this.drawPins(g, node, pins, valueOf, inputValue);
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
     * Draw the body of a component: gate outline, LED, switch, note or box.
     *
     * @param {Element} g node group
     * @param {object} node circuit node
     * @param {number|string} value displayed value
     * @param {Map<string, (number|string)>} inputValue value arriving at each wired input pin
     */
    drawBody(g, node, value, inputValue) {
        const {w, h} = sizeOf(node);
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
        const {w, h} = sizeOf(node);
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
        const {w, h} = sizeOf(node);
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
     * Pin dots, pin names of flip-flops and the invisible hit areas.
     *
     * @param {Element} g node group
     * @param {object} node circuit node
     * @param {object} pins pin positions
     * @param {function(string): (number|string)} valueOf output pin value
     * @param {Map<string, (number|string)>} inputValue input pin values
     */
    drawPins(g, node, pins, valueOf, inputValue) {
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
        const pin = e.target.closest('[data-pin]');
        const nodeEl = e.target.closest('[data-node]');
        const wireEl = e.target.closest('[data-wire]');
        this.svg.setPointerCapture(e.pointerId);
        if (pin && this.options.editable) {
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
        } else if (d.kind === 'wire') {
            const node = this.circuit.nodes.find((n) => n.id === d.node);
            const a = this.pinPoint(node, d.dir === 'out' ? 'outputs' : 'inputs', d.pin);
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
        } else if (d.kind === 'wire') {
            this.temp.setAttribute('d', '');
            const target = document.elementFromPoint(e.clientX, e.clientY);
            const pin = target && target.closest ? target.closest('[data-pin]') : null;
            if (pin && pin.dataset.dir !== d.dir) {
                const mine = d.node + ':' + d.pin;
                const other = pin.dataset.node + ':' + pin.dataset.pin;
                this.options.onConnect(d.dir === 'out' ? mine : other, d.dir === 'out' ? other : mine);
            }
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
        } else if (arrows[e.key]) {
            e.preventDefault();
            this.options.onNudge(arrows[e.key][0] * GRID, arrows[e.key][1] * GRID);
        }
    }
}
