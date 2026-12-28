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
 * The LogicLab workspace: toolbar, palette, drawing area, properties and analysis around one circuit.
 *
 * @module     filter_logiclab/ui/workspace-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Templates from 'core/templates';
import Notification from 'core/notification';
import {Canvas} from './canvas-lazy';
import {History} from './history-lazy';
import {PRESETS, getPreset} from './presets-lazy';
import {sizeOf, rotationOf, GRID} from './geometry-lazy';
import {buildInspectorContext} from './inspector-lazy';
import {buildAnalysisContext} from './analysis-lazy';
import {t} from './strings-lazy';
import {fullscreenButton} from '../fullscreen-lazy';
import {themeButton} from '../theme-lazy';
import {download, downloadSvg, downloadPng} from './exporter-lazy';
import {toVerilog} from '../engine/verilog-lazy';
import {Simulator} from '../engine/simulator-lazy';
import {Waveform} from '../engine/waveform-lazy';
import {drawTiming} from './timing-lazy';
import {validate} from '../engine/circuit-lazy';
import {pinsOf, pinWidth, busWidth} from '../engine/gates-lazy';
import {icPins} from '../engine/flatten-lazy';
import {BUILTIN, builtinDefinition, toDefinition, loadUserIcs, saveUserIc, keyOf} from './iclib-lazy';
import {isDcCircuit, validateDc, solveDc, DC_TYPES, dcProps} from '../engine/dc-lazy';

const PALETTE = [
    {key: 'inputs', types: ['INPUT', 'CLOCK', 'CONST_0', 'CONST_1', 'BUS_INPUT']},
    {key: 'outputs', types: ['OUTPUT', 'SEVEN_SEG', 'BUS_OUTPUT']},
    {key: 'gates', types: ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR', 'XNOR', 'BUFFER', 'TRISTATE', 'JUNCTION']},
    {key: 'memory', types: ['SR_LATCH', 'D_FF', 'T_FF', 'JK_FF']},
    {key: 'bus', types: ['SPLITTER', 'MERGER']},
    {key: 'blocks', types: ['ALU', 'RAM', 'ROM']},
    {key: 'dc', types: DC_TYPES},
    {key: 'other', types: ['NOTE']},
];
const OPEN_GROUPS = new Set(['inputs', 'outputs', 'gates', 'dc']);
const DIGITAL_ONLY_ACTIONS = ['tick', 'auto-clock', 'symbols', 'step-mode', 'step-next',
    'export-verilog', 'ic-name', 'save-ic'];
const CLOCK_HALF_PERIOD = 500;

export class Workspace {
    /**
     * @param {Element} root element to fill
     * @param {object} options circuit, preset id, editable, analyzer and showPresets flags
     */
    constructor(root, options) {
        this.root = root;
        this.editable = options.editable !== false;
        this.analyzer = options.analyzer !== false;
        this.showPresets = this.editable && options.showPresets !== false;
        this.lockable = options.lockable === true;
        this.changeCallback = options.onChange || null;
        this.selection = null;
        this.exprOutput = 0;
        this.token = {inspector: 0, analysis: 0};
        this.timer = null;
        this.osc = false;
        this.stepMode = false;
        this.wave = new Waveform();
        this.stepCount = 0;
        this.presetId = options.preset || '';
        const start = options.circuit || getPreset(this.presetId) || getPreset(PRESETS[0].id);
        this.circuit = start;
        this.history = new History(start);
        this.ready = this.build();
    }

    /**
     * Render the frame, create the drawing area and show the circuit.
     *
     * @returns {Promise<void>}
     */
    async build() {
        const context = {
            editable: this.editable,
            analyzer: this.analyzer,
            showPresets: this.showPresets,
            groups: PALETTE.map((g) => ({
                key: g.key,
                label: t('group_' + g.key),
                open: OPEN_GROUPS.has(g.key),
                types: g.types.filter((type) => this.isAllowed(type)).map((type) => ({type, label: t('type_' + type)})),
            })).concat(this.isAllowed('SUBCIRCUIT')
                ? [{key: 'ic', label: t('group_ic'), open: false, types: this.icEntries()}] : [])
                .filter((g) => g.types.length),
            presetGroups: [...new Set(PRESETS.map((p) => p.group))].map((group) => ({
                label: t('group_' + group),
                presets: PRESETS.filter((p) => p.group === group).map((p) => ({
                    id: p.id, label: t('preset_' + p.id + '_title'), selected: p.id === this.presetId,
                })),
            })),
            uniq: Math.random().toString(36).slice(2, 8),
        };
        try {
            const {html, js} = await Templates.renderForPromise('filter_logiclab/workspace', context);
            Templates.replaceNodeContents(this.root, html, js);
        } catch (e) {
            Notification.exception(e);
            return;
        }
        this.regions = {};
        ['canvas', 'inspector', 'analysis', 'status', 'timing'].forEach((name) => {
            this.regions[name] = this.root.querySelector(`[data-region="${name}"]`);
        });
        this.canvas = new Canvas(this.regions.canvas, {
            editable: this.editable,
            lockable: this.lockable,
            onToggle: (id) => this.toggle(id),
            onMove: (id, x, y, final) => this.moveNode(id, x, y, final),
            onConnect: (from, to) => this.connect(from, to),
            onSelect: (sel) => this.select(sel),
            onDelete: () => this.deleteSelection(),
            onNudge: (dx, dy) => this.nudge(dx, dy),
            onRotate: (delta) => this.rotateSelection(delta),
            onWaypoints: (wireId, pts, final) => this.setWireWaypoints(wireId, pts, final),
            onResetWaypoints: (wireId) => this.resetWireWaypoints(wireId),
        });
        const frame = this.root.querySelector('.logiclab-workspace');
        this.root.querySelector('.logiclab-toolbar').append(themeButton({root: frame, label: t('toggletheme'),
            names: {'vs': t('theme_light'), 'vs-dark': t('theme_dark'), 'hc-black': t('theme_contrast')},
            className: 'btn btn-secondary btn-sm'}), fullscreenButton({root: frame, label: t('fullscreen'),
            exitLabel: t('exitfullscreen'), className: 'btn btn-secondary btn-sm', onChange: () => this.canvas.fit()}));
        this.root.addEventListener('click', (e) => this.onClick(e));
        this.root.addEventListener('change', (e) => this.onChange(e));
        this.root.addEventListener('input', (e) => this.onInput(e));
        this.root.addEventListener('keydown', (e) => this.onKey(e));
        this.structureChanged();
        this.canvas.fit();
    }

    /**
     * May this component type be added? The circuit can limit the palette with constraints.allowedTypes.
     *
     * @param {string} type node type
     * @returns {boolean}
     */
    isAllowed(type) {
        const allowed = this.circuit.constraints && this.circuit.constraints.allowedTypes;
        return !Array.isArray(allowed) || allowed.includes(type);
    }

    /**
     * Limit the palette to some component types (question authors); an empty list removes the limit.
     *
     * @param {string[]} types allowed node types
     */
    setAllowedTypes(types) {
        if (types.length) {
            this.circuit.constraints = Object.assign({}, this.circuit.constraints, {allowedTypes: types});
        } else if (this.circuit.constraints) {
            delete this.circuit.constraints.allowedTypes;
            if (!Object.keys(this.circuit.constraints).length) {
                delete this.circuit.constraints;
            }
        }
        this.commit();
    }

    /**
     * A copy of the circuit as it is now, for saving into a page or a question.
     *
     * @returns {object} logiclab-v1 circuit
     */
    getCircuit() {
        const copy = JSON.parse(JSON.stringify(this.circuit));
        if (copy.ics) {
            const used = new Set();
            const visit = (nodes) => nodes.filter((n) => n.type === 'SUBCIRCUIT' && copy.ics[n.props.ic] && !used.has(n.props.ic))
                .forEach((n) => {
                    used.add(n.props.ic);
                    visit(copy.ics[n.props.ic].nodes);
                });
            visit(copy.nodes);
            Object.keys(copy.ics).filter((k) => !used.has(k)).forEach((k) => {
                delete copy.ics[k];
            });
            if (!used.size) {
                delete copy.ics;
            }
        }
        return copy;
    }

    /**
     * Stop timers; called when the widget is removed.
     */
    destroy() {
        this.stopClock();
    }

    /**
     * The circuit gained or lost components or wires: compile it again and redraw everything.
     */
    structureChanged() {
        this.osc = false;
        if (isDcCircuit(this.circuit)) {
            this.sim = null;
            this.dcResult = solveDc(this.circuit);
            this.wave.clear();
        } else {
            this.dcResult = null;
            this.sim = new Simulator(this.circuit);
            this.wave.clear();
            this.wave.record(this.sim, this.circuit);
        }
        this.refresh();
        this.renderInspector();
    }

    /**
     * Redraw the drawing area, the analysis and the buttons.
     */
    refresh() {
        const dcMode = isDcCircuit(this.circuit);
        const sim = this.sim;
        this.canvas.render(this.circuit, (key) => (sim ? sim.pin(key) : ''), this.selection, this.dcResult);
        this.renderAnalysis();
        if (this.regions.timing) {
            const timingWrap = this.regions.timing.closest('.logiclab-timing');
            if (timingWrap) {
                timingWrap.hidden = dcMode;
            }
            if (!dcMode) {
                drawTiming(this.regions.timing, this.wave, this.circuit);
            }
        }
        this.root.querySelectorAll('[data-region="palette"] [data-group]').forEach((grp) => {
            const key = grp.dataset.group;
            grp.hidden = dcMode ? (key !== 'dc' && key !== 'other') : (key === 'dc');
        });
        DIGITAL_ONLY_ACTIONS.forEach((act) => {
            this.root.querySelectorAll(`[data-action="${act}"]`).forEach((el) => {
                el.hidden = dcMode || (act === 'step-next' && !this.stepMode);
            });
        });
        this.root.querySelectorAll('[data-action="add"]').forEach((button) => {
            button.hidden = !this.isAllowed(button.dataset.type);
        });
        if (this.changeCallback) {
            this.changeCallback(this.getCircuit());
        }
        this.regions.status.textContent = this.statusText(dcMode);
        this.root.querySelectorAll('[data-action="undo"]').forEach((b) => {
            b.disabled = !this.history.canUndo();
        });
        this.root.querySelectorAll('[data-action="redo"]').forEach((b) => {
            b.disabled = !this.history.canRedo();
        });
    }

    /**
     * Status message for the current digital or DC state.
     *
     * @param {boolean} dcMode true in LogicLab DC mode
     * @returns {string}
     */
    statusText(dcMode) {
        if (!dcMode) {
            return this.osc ? t('status_oscillation') : '';
        }
        if (!this.dcResult) {
            return '';
        }
        if (this.dcResult.status === 'no_ground') {
            return t('status_dc_no_ground');
        }
        if (this.dcResult.status === 'short_circuit') {
            return t('status_dc_short');
        }
        const over = Object.values(this.dcResult.leds || {}).some((l) => l.overcurrent);
        return over ? t('status_dc_overcurrent') : '';
    }

    /**
     * Record the current circuit in the undo history.
     */
    commit() {
        this.history.push(this.circuit);
        this.structureChanged();
    }

    /**
     * @param {string} id node id
     * @returns {object|undefined} node
     */
    node(id) {
        return this.circuit.nodes.find((n) => n.id === id);
    }

    /**
     * Flip an input switch or clock and settle the circuit.
     *
     * @param {string} id node id
     */
    toggle(id) {
        const node = this.node(id);
        node.props = node.props || {};
        if (node.type === 'DC_SWITCH') {
            node.props.closed = dcProps(node).closed === 1 ? 0 : 1;
            this.dcResult = solveDc(this.circuit);
            this.refresh();
            this.renderInspector();
            return;
        }
        if (node.type === 'BUS_INPUT') {
            node.props.value = ((node.props.value || 0) + 1) % Math.pow(2, busWidth(node));
        } else {
            node.props.value = node.props.value ? 0 : 1;
        }
        this.sim.setInput(id, node.props.value);
        if (this.stepMode) {
            this.stepCount = 0;
        } else {
            this.osc = this.sim.settle();
        }
        this.wave.record(this.sim, this.circuit);
        this.refresh();
        this.renderInspector();
    }

    /**
     * Switch between ANSI (distinctive shapes) and IEC (rectangles) gate symbols.
     */
    toggleSymbols() {
        this.canvas.iec = !this.canvas.iec;
        this.root.querySelectorAll('[data-action="symbols"]').forEach((b) => {
            b.setAttribute('aria-pressed', String(this.canvas.iec));
        });
        this.refresh();
    }

    /**
     * Switch the step-by-step mode on or off.
     */
    toggleStepMode() {
        this.stepMode = !this.stepMode;
        this.stepCount = 0;
        this.root.querySelectorAll('[data-action="step-mode"]').forEach((b) => {
            b.setAttribute('aria-pressed', String(this.stepMode));
        });
        this.root.querySelectorAll('[data-action="step-next"]').forEach((b) => {
            b.hidden = !this.stepMode;
        });
        if (!this.stepMode) {
            this.osc = this.sim.settle();
            this.refresh();
        }
    }

    /**
     * One delta: the signals move one gate further.
     */
    stepOnce() {
        if (!this.stepMode) {
            return;
        }
        const changed = this.sim.step();
        this.stepCount++;
        if (changed) {
            this.wave.record(this.sim, this.circuit);
        }
        this.refresh();
        let message = t('status_step', this.stepCount);
        if (!changed) {
            message = t('status_stable', this.stepCount - 1);
        } else if (this.stepCount > this.sim.limit) {
            message = t('status_step_limit');
        }
        this.regions.status.textContent = message;
    }

    /**
     * Pulse every clock: 0 to 1 and back to 0.
     */
    tick() {
        this.circuit.nodes.filter((n) => n.type === 'CLOCK').forEach((n) => {
            this.sim.setInput(n.id, 1);
            this.osc = this.sim.settle() || this.osc;
            this.wave.record(this.sim, this.circuit);
            this.sim.setInput(n.id, 0);
            this.osc = this.sim.settle() || this.osc;
            n.props = n.props || {};
            n.props.value = 0;
            this.wave.record(this.sim, this.circuit);
        });
        this.refresh();
    }

    /**
     * Start or stop the automatic clock.
     */
    toggleAutoClock() {
        if (this.timer) {
            this.stopClock();
            return;
        }
        this.timer = window.setInterval(() => {
            this.circuit.nodes.filter((n) => n.type === 'CLOCK').forEach((n) => {
                n.props = n.props || {};
                n.props.value = n.props.value ? 0 : 1;
                this.sim.setInput(n.id, n.props.value);
                this.osc = this.sim.settle() || this.osc;
            });
            this.wave.record(this.sim, this.circuit);
            this.refresh();
        }, CLOCK_HALF_PERIOD);
        this.root.querySelectorAll('[data-action="auto-clock"]').forEach((b) => b.setAttribute('aria-pressed', 'true'));
    }

    /**
     * Stop the automatic clock.
     */
    stopClock() {
        if (this.timer) {
            window.clearInterval(this.timer);
            this.timer = null;
        }
        this.root.querySelectorAll('[data-action="auto-clock"]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    }

    /**
     * Back to the power-up state of the sequential elements; clocks go low.
     */
    resetCircuit() {
        this.circuit.nodes.filter((n) => n.type === 'CLOCK').forEach((n) => {
            n.props = n.props || {};
            n.props.value = 0;
        });
        this.structureChanged();
        this.regions.status.textContent = t('status_reset');
    }

    /**
     * Select a node or a wire.
     *
     * @param {{type: string, id: string}|null} sel selection
     */
    select(sel) {
        const same = JSON.stringify(sel) === JSON.stringify(this.selection);
        this.selection = sel;
        if (!same) {
            this.refresh();
            this.renderInspector();
        }
    }

    /**
     * Move a node; the move is recorded when the drag ends.
     *
     * @param {string} id node id
     * @param {number} x new x
     * @param {number} y new y
     * @param {boolean} final true when the drag is finished
     */
    moveNode(id, x, y, final) {
        const node = this.node(id);
        node.x = x;
        node.y = y;
        if (final) {
            this.history.push(this.circuit);
        }
        this.refresh();
    }

    /**
     * Move the selected node with the arrow keys.
     *
     * @param {number} dx step in x
     * @param {number} dy step in y
     */
    nudge(dx, dy) {
        const node = this.selection && this.selection.type === 'node' ? this.node(this.selection.id) : null;
        if (node && (!node.locked || this.lockable)) {
            this.moveNode(node.id, node.x + dx, node.y + dy, true);
        }
    }

    /**
     * Rotate the selected component by delta degrees (+90 or -90).
     *
     * @param {number} [delta=90] angle step in degrees
     */
    rotateSelection(delta = 90) {
        const node = this.selection && this.selection.type === 'node' ? this.node(this.selection.id) : null;
        if (!node || !this.editable || node.type === 'NOTE' || (node.locked && !this.lockable)) {
            return;
        }
        const next = ((rotationOf(node) + delta) % 360 + 360) % 360;
        if (next === 0) {
            delete node.rot;
        } else {
            node.rot = next;
        }
        this.commit();
    }

    /**
     * Update manual waypoints of a wire.
     *
     * @param {string} wireId wire id
     * @param {{x: number, y: number}[]} pts waypoints
     * @param {boolean} final true when drag ends
     */
    setWireWaypoints(wireId, pts, final) {
        const wire = this.circuit.wires.find((w) => w.id === wireId);
        if (!wire || !this.editable || (wire.locked && !this.lockable)) {
            return;
        }
        if (pts && pts.length) {
            wire.waypoints = pts;
        } else {
            delete wire.waypoints;
        }
        if (final) {
            this.history.push(this.circuit);
            this.renderInspector();
        }
        this.refresh();
    }

    /**
     * Clear manual waypoints of a wire and return it to automatic routing.
     *
     * @param {string} [wireId] wire id (defaults to selected wire)
     */
    resetWireWaypoints(wireId) {
        const id = wireId || (this.selection && this.selection.type === 'wire' ? this.selection.id : '');
        const wire = this.circuit.wires.find((w) => w.id === id);
        if (!wire || !this.editable || (wire.locked && !this.lockable) || !wire.waypoints) {
            return;
        }
        delete wire.waypoints;
        this.commit();
    }

    /**
     * Connect an output pin to an input pin; an input pin has one wire, a new one replaces the old.
     *
     * @param {string} from output pin key "node:pin"
     * @param {string} to input pin key "node:pin"
     */
    connect(from, to) {
        if (isDcCircuit(this.circuit)) {
            if (!to || from === to) {
                return;
            }
            if (!from) {
                const before = this.circuit.wires.length;
                this.circuit.wires = this.circuit.wires.filter((w) => w.locked || (w.from !== to && w.to !== to));
                if (this.circuit.wires.length !== before) {
                    this.commit();
                }
                return;
            }
            const dup = this.circuit.wires.some((w) => (w.from === from && w.to === to) || (w.from === to && w.to === from));
            if (!dup) {
                this.circuit.wires.push({id: this.nextWireId(), from, to});
                this.commit();
            }
            return;
        }
        if (from && !this.sameWidth(from, to)) {
            this.regions.status.textContent = t('status_width_mismatch');
            return;
        }
        const existing = this.circuit.wires.find((w) => w.to === to);
        if (existing && existing.locked && !this.lockable) {
            return;
        }
        this.circuit.wires = this.circuit.wires.filter((w) => w.to !== to);
        if (from) {
            this.circuit.wires.push({id: this.nextWireId(), from, to});
        }
        this.commit();
    }

    /**
     * Do two pins carry the same number of bits?
     *
     * @param {string} from output pin key
     * @param {string} to input pin key
     * @returns {boolean}
     */
    sameWidth(from, to) {
        const [fromId, fromPin] = from.split(':');
        const [toId, toPin] = to.split(':');
        const a = this.node(fromId);
        const b = this.node(toId);
        return !a || !b || pinWidth(a, fromPin) === pinWidth(b, toPin);
    }

    /**
     * A wire id that is not used yet.
     *
     * @returns {string}
     */
    nextWireId() {
        const used = new Set(this.circuit.wires.map((w) => w.id));
        let n = used.size + 1;
        while (used.has('w' + n)) {
            n++;
        }
        return 'w' + n;
    }

    /**
     * Delete the selected node (with its wires) or wire.
     */
    deleteSelection() {
        const sel = this.selection;
        if (!sel || !this.editable) {
            return;
        }
        if (sel.type === 'wire') {
            const wire = this.circuit.wires.find((w) => w.id === sel.id);
            if (wire && wire.locked && !this.lockable) {
                return;
            }
            this.circuit.wires = this.circuit.wires.filter((w) => w.id !== sel.id);
        } else {
            const node = this.node(sel.id);
            if (!node || (node.locked && !this.lockable)) {
                return;
            }
            this.circuit.nodes = this.circuit.nodes.filter((n) => n.id !== sel.id);
            this.circuit.wires = this.circuit.wires.filter((w) => w.from.split(':')[0] !== sel.id &&
                w.to.split(':')[0] !== sel.id);
        }
        this.selection = null;
        this.commit();
    }

    /**
     * Palette entries of the integrated circuits: ready-made ones and the ones saved in this browser.
     *
     * @returns {{type: string, label: string, ic: boolean}[]}
     */
    icEntries() {
        const user = loadUserIcs();
        return BUILTIN.map((id) => ({type: id, label: t('preset_' + id + '_title'), ic: true}))
            .concat(Object.keys(user).map((key) => ({
                type: key, label: (user[key].meta && user[key].meta.title) || key, ic: true,
            })));
    }

    /**
     * Definition of a library IC by key.
     *
     * @param {string} key exercise id or key of a saved IC
     * @returns {object|null}
     */
    icDefinition(key) {
        const def = BUILTIN.includes(key) ? builtinDefinition(key) : loadUserIcs()[key];
        if (def && BUILTIN.includes(key)) {
            def.meta = {title: t('preset_' + key + '_title')};
        }
        return def || null;
    }

    /**
     * Place an integrated circuit from the library into the circuit.
     *
     * @param {string} key library key
     */
    addIc(key) {
        const def = this.icDefinition(key);
        if (!def || !this.isAllowed('SUBCIRCUIT')) {
            return;
        }
        this.circuit.ics = this.circuit.ics || {};
        let use = key;
        for (let k = 2; this.circuit.ics[use] && JSON.stringify(this.circuit.ics[use]) !== JSON.stringify(def); k++) {
            use = key + '_' + k;
        }
        this.circuit.ics[use] = def;
        let n = 1;
        while (this.node('ic' + n)) {
            n++;
        }
        this.circuit.nodes.push({id: 'ic' + n, type: 'SUBCIRCUIT', x: 0, y: 0, props: {ic: use, pins: icPins(def)}});
        this.placeLast();
    }

    /**
     * Save the drawn circuit as an integrated circuit in this browser.
     */
    saveIc() {
        const field = this.root.querySelector('[data-action="ic-name"]');
        const name = field ? field.value.trim() : '';
        const hasIn = this.circuit.nodes.some((n) => ['INPUT', 'CLOCK', 'BUS_INPUT'].includes(n.type));
        const hasOut = this.circuit.nodes.some((n) => ['OUTPUT', 'BUS_OUTPUT'].includes(n.type));
        if (!name || !hasIn || !hasOut || validate(this.circuit) !== null) {
            this.regions.status.textContent = t('status_ic_invalid');
            return;
        }
        const def = toDefinition({...this.circuit, meta: {title: name}});
        const key = keyOf(name);
        if (!saveUserIc(key, def)) {
            this.regions.status.textContent = t('status_ic_invalid');
            return;
        }
        const group = this.root.querySelector('[data-region="palette"] [data-group="ic"]');
        if (group && !group.querySelector('[data-ic="' + key + '"]')) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'btn btn-outline-secondary btn-sm';
            button.dataset.action = 'add-ic';
            button.dataset.ic = key;
            button.textContent = name;
            (group.querySelector('.logiclab-palette-items') || group).appendChild(button);
        }
        this.regions.status.textContent = t('status_ic_saved', name);
    }

    /**
     * Add a component from the palette at a free place.
     *
     * @param {string} type node type
     */
    addNode(type) {
        if (!this.isAllowed(type)) {
            return;
        }
        let n = 1;
        const prefix = type.toLowerCase().replace('_', '');
        while (this.node(prefix + n)) {
            n++;
        }
        const node = {id: prefix + n, type, x: 0, y: 0};
        if (type === 'INPUT' || type === 'CLOCK') {
            node.props = {value: 0};
        }
        if (type === 'INPUT' || type === 'OUTPUT') {
            node.label = this.nextLetter(type);
        }
        if (type === 'CLOCK') {
            node.label = 'CLK';
        }
        if (type === 'NOTE') {
            node.label = t('type_NOTE');
        }
        if (type === 'BUS_INPUT') {
            node.props = {width: 4, value: 0};
            node.label = 'BI' + n;
        } else if (type === 'BUS_OUTPUT') {
            node.props = {width: 4};
            node.label = 'BO' + n;
        } else if (type === 'SPLITTER' || type === 'MERGER' || type === 'ALU') {
            node.props = {width: 4};
        } else if (type === 'RAM' || type === 'ROM') {
            node.props = {addrWidth: 3, dataWidth: 4};
        } else if (DC_TYPES.includes(type)) {
            this.initDcNode(node, n);
        }
        this.circuit.nodes.push(node);
        this.placeLast();
    }

    /**
     * Populate default label and properties of a newly added DC component.
     *
     * @param {object} node node being created
     * @param {number} n numeric suffix
     */
    initDcNode(node, n) {
        const defaults = {
            DC_SOURCE: {label: 'V', props: {voltage: 5}},
            DC_RESISTOR: {label: 'R', props: {resistance: 1000}},
            DC_SWITCH: {label: 'S', props: {closed: 1}},
            DC_LED: {label: 'D', props: {vf: 2, rOn: 20, maxCurrent: 0.03}},
            DC_VOLTMETER: {label: 'VM'},
            DC_AMMETER: {label: 'AM'},
        };
        const cfg = defaults[node.type];
        if (!cfg) {
            return;
        }
        node.label = cfg.label + n;
        if (cfg.props) {
            node.props = Object.assign({}, cfg.props);
        }
    }

    /**
     * Give the node added last a free place, select it and record the change.
     */
    placeLast() {
        const node = this.circuit.nodes[this.circuit.nodes.length - 1];
        const {w, h} = sizeOf(node);
        const others = this.circuit.nodes.slice(0, -1);
        let x = GRID;
        let y = GRID * 2;
        const taken = (px, py) => others.some((o) => {
            const s = sizeOf(o);
            return px < o.x + s.w + GRID && px + w + GRID > o.x && py < o.y + s.h + GRID && py + h + GRID > o.y;
        });
        while (taken(x, y)) {
            y += GRID * 2;
            if (y > 600) {
                y = GRID * 2;
                x += 140;
            }
        }
        node.x = x;
        node.y = y;
        this.selection = {type: 'node', id: node.id};
        this.commit();
    }

    /**
     * Next free letter label for inputs and outputs.
     *
     * @param {string} type INPUT or OUTPUT
     * @returns {string}
     */
    nextLetter(type) {
        const used = new Set(this.circuit.nodes.filter((n) => n.type === type).map((n) => n.label));
        const letters = type === 'INPUT' ? 'ABCDEFGH' : 'YZWVUTSR';
        const free = [...letters].find((l) => !used.has(l));
        return free || (type === 'INPUT' ? 'I' : 'O') + (used.size + 1);
    }

    /**
     * Undo or redo.
     *
     * @param {boolean} redo true for redo
     */
    step(redo) {
        const circuit = redo ? this.history.redo() : this.history.undo();
        if (circuit) {
            this.circuit = circuit;
            this.selection = null;
            this.structureChanged();
        }
    }

    /**
     * Load a circuit (preset or import) and start a new history.
     *
     * @param {object} circuit valid circuit with positions
     */
    load(circuit) {
        this.stopClock();
        this.circuit = circuit;
        this.history.reset(circuit);
        this.selection = null;
        this.exprOutput = 0;
        this.structureChanged();
        this.canvas.fit();
    }

    /**
     * Download the circuit as a JSON file.
     */
    exportJson() {
        const blob = new Blob([JSON.stringify(this.circuit, null, 2)], {type: 'application/json'});
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'logiclab-circuit.json';
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }

    /**
     * Read a circuit from a chosen file.
     *
     * @param {File} file chosen file
     */
    async importJson(file) {
        try {
            const circuit = JSON.parse(await file.text());
            const error = isDcCircuit(circuit) ? validateDc(circuit) : validate(circuit);
            if (error) {
                this.regions.status.textContent = t('status_import_error', t('circuit_' + error));
                return;
            }
            circuit.nodes.forEach((n, i) => {
                if (!Number.isInteger(n.x) || !Number.isInteger(n.y)) {
                    n.x = GRID + (i % 6) * 140;
                    n.y = GRID * 2 + Math.floor(i / 6) * 100;
                }
            });
            this.load(circuit);
            this.regions.status.textContent = t('status_imported');
        } catch (e) {
            this.regions.status.textContent = t('status_import_error', t('circuit_json'));
        }
    }

    /**
     * Delegated clicks on buttons with a data-action.
     *
     * @param {MouseEvent} e event
     */
    onClick(e) {
        const button = e.target.closest('[data-action]');
        if (!button || button.tagName === 'SELECT' || button.tagName === 'INPUT') {
            return;
        }
        const actions = {
            'undo': () => this.step(false),
            'redo': () => this.step(true),
            'zoom-in': () => this.canvas.zoom(1.25),
            'zoom-out': () => this.canvas.zoom(0.8),
            'fit': () => this.canvas.fit(),
            'tick': () => this.tick(),
            'symbols': () => this.toggleSymbols(),
            'auto-clock': () => this.toggleAutoClock(),
            'step-mode': () => this.toggleStepMode(),
            'step-next': () => this.stepOnce(),
            'clear-timing': () => {
                this.wave.clear();
                this.wave.record(this.sim, this.circuit);
                this.refresh();
            },
            'reset': () => this.resetCircuit(),
            'export': () => this.exportJson(),
            'export-svg': () => downloadSvg(this.canvas.svg, 'logiclab-circuit'),
            'export-png': () => downloadPng(this.canvas.svg, 'logiclab-circuit').catch(Notification.exception),
            'export-verilog': () => download(new Blob([toVerilog(this.circuit)], {type: 'text/plain'}), 'logiclab-circuit.v'),
            'import': () => this.root.querySelector('[data-action="import-file"]').click(),
            'palette-toggle': () => this.togglePalette(button),
            'add': () => this.addNode(button.dataset.type),
            'add-ic': () => this.addIc(button.dataset.ic),
            'save-ic': () => this.saveIc(),
            'delete': () => this.deleteSelection(),
            'rotate': () => this.rotateSelection(90),
            'reset-waypoints': () => this.resetWireWaypoints(),
            'toggle-wire-lock': () => this.toggleWireLock(),
        };
        if (actions[button.dataset.action]) {
            actions[button.dataset.action]();
            const menu = button.closest('details.logiclab-menu');
            if (menu) {
                menu.open = false;
            }
        }
    }

    /**
     * Open or close the palette. Only narrow screens show the button and hide a closed palette (styles.css).
     *
     * @param {HTMLElement} button the button above the palette
     */
    togglePalette(button) {
        const open = button.closest('[data-region="palette"]').classList.toggle('logiclab-palette-open');
        button.setAttribute('aria-expanded', String(open));
    }

    /**
     * Filter the component palette by search text.
     *
     * @param {Event} e input event
     */
    onInput(e) {
        const field = e.target.closest('[data-action="palette-search"]');
        if (!field) {
            return;
        }
        const query = field.value.trim().toLowerCase();
        const dcMode = isDcCircuit(this.circuit);
        this.root.querySelectorAll('[data-region="palette"] [data-group]').forEach((grp) => {
            const key = grp.dataset.group;
            const modeHidden = dcMode ? (key !== 'dc' && key !== 'other') : (key === 'dc');
            if (modeHidden) {
                grp.hidden = true;
                return;
            }
            let visible = 0;
            grp.querySelectorAll('button').forEach((btn) => {
                const hay = (btn.textContent + ' ' + (btn.dataset.type || btn.dataset.ic || '')).toLowerCase();
                const match = query === '' || hay.includes(query);
                btn.hidden = !match;
                if (match) {
                    visible++;
                }
            });
            grp.hidden = visible === 0;
            if (query !== '' && visible > 0) {
                grp.open = true;
            }
        });
    }

    /**
     * Delegated changes of selects and inputs.
     *
     * @param {Event} e event
     */
    onChange(e) {
        const field = e.target.closest('[data-action]');
        if (!field) {
            return;
        }
        const node = this.selection && this.selection.type === 'node' ? this.node(this.selection.id) : null;
        const value = field.value;
        const handlers = {
            'preset': () => {
                const circuit = getPreset(value);
                if (circuit) {
                    this.presetId = value;
                    this.load(circuit);
                }
            },
            'import-file': () => field.files[0] && this.importJson(field.files[0]),
            'select-node': () => this.select(value ? {type: 'node', id: value} : null),
            'expr-output': () => {
                this.exprOutput = Number(value);
                this.renderAnalysis();
            },
            'prop-locked': () => node && this.lockable && this.setProp(node, () => {
                if (field.checked) {
                    node.locked = true;
                } else {
                    delete node.locked;
                }
            }, true),
            'prop-label': () => node && this.setProp(node, () => {
                node.label = value;
            }),
            'prop-inputs': () => node && this.setInputsCount(node, Number(value)),
            'prop-width': () => node && this.setWidth(node, Number(value)),
            'prop-addrwidth': () => node && this.setBlockProp(node, 'addrWidth', Number(value)),
            'prop-datawidth': () => node && this.setBlockProp(node, 'dataWidth', Number(value)),
            'prop-contents': () => node && this.setContents(node, value),
            'prop-busvalue': () => node && this.setProp(node, () => {
                node.props = node.props || {};
                node.props.value = Math.max(0, Math.min(Math.pow(2, busWidth(node)) - 1, Math.floor(Number(value) || 0)));
            }),
            'prop-init': () => node && this.setProp(node, () => {
                node.props = node.props || {};
                if (value === '') {
                    delete node.props.init;
                } else {
                    node.props.init = Number(value);
                }
            }),
            'prop-value': () => node && this.setProp(node, () => {
                node.props = node.props || {};
                node.props.value = Number(value);
            }),
            'prop-voltage': () => node && this.setProp(node, () => {
                const v = Number(value);
                if (Number.isFinite(v) && v >= 0 && v <= 100) {
                    node.props = node.props || {};
                    node.props.voltage = v;
                }
            }),
            'prop-resistance': () => node && this.setProp(node, () => {
                const r = Number(value);
                if (Number.isFinite(r) && r >= 0.1 && r <= 10000000) {
                    node.props = node.props || {};
                    node.props.resistance = r;
                }
            }),
            'prop-closed': () => node && this.setProp(node, () => {
                node.props = node.props || {};
                node.props.closed = Number(value) ? 1 : 0;
            }),
            'prop-vf': () => node && this.setProp(node, () => {
                const vf = Number(value);
                if (Number.isFinite(vf) && vf >= 0.1 && vf <= 10) {
                    node.props = node.props || {};
                    node.props.vf = vf;
                }
            }),
            'connect-pin': () => node && this.connect(value, node.id + ':' + field.dataset.pin),
        };
        if (handlers[field.dataset.action]) {
            handlers[field.dataset.action]();
        }
    }

    /**
     * Apply a property change and record it.
     *
     * @param {object} node node being edited
     * @param {function(): void} apply the change
     * @param {boolean} [force] apply even to a locked node (changing the lock itself)
     */
    setProp(node, apply, force = false) {
        if ((node.locked && !force && !this.lockable) || !this.editable) {
            return;
        }
        apply();
        this.commit();
    }

    /**
     * Lock or unlock the selected wire (question authors only).
     */
    toggleWireLock() {
        const sel = this.selection;
        const wire = sel && sel.type === 'wire' && this.lockable ? this.circuit.wires.find((w) => w.id === sel.id) : null;
        if (wire) {
            if (wire.locked) {
                delete wire.locked;
            } else {
                wire.locked = true;
            }
            this.commit();
        }
    }

    /**
     * Change the number of inputs of a gate; wires to removed pins are dropped.
     *
     * @param {object} node gate
     * @param {number} count 2 to 4
     */
    setInputsCount(node, count) {
        this.setProp(node, () => {
            node.props = node.props || {};
            node.props.inputs = count;
            const valid = new Set(pinsOf(node).inputs.map((p) => node.id + ':' + p));
            this.circuit.wires = this.circuit.wires.filter((w) => !w.to.startsWith(node.id + ':') || valid.has(w.to));
        });
    }

    /**
     * Change the number of bits of a bus node; wires that no longer fit are dropped.
     *
     * @param {object} node bus node
     * @param {number} width new width
     */
    setWidth(node, width) {
        this.setProp(node, () => {
            node.props = node.props || {};
            node.props.width = width;
            if (node.type === 'BUS_INPUT') {
                node.props.value = Math.min(node.props.value || 0, Math.pow(2, width) - 1);
            }
            const pins = new Set(['inputs', 'outputs'].flatMap((k) => pinsOf(node)[k].map((p) => node.id + ':' + p)));
            this.circuit.wires = this.circuit.wires.filter((w) => {
                const ends = [w.from, w.to].filter((key) => key.startsWith(node.id + ':'));
                return ends.every((key) => pins.has(key)) && this.sameWidth(w.from, w.to);
            });
        });
    }

    /**
     * Change a size of a RAM or ROM; wires that no longer fit and words that no longer fit are dropped.
     *
     * @param {object} node RAM or ROM node
     * @param {string} key addrWidth or dataWidth
     * @param {number} value new size
     */
    setBlockProp(node, key, value) {
        this.setProp(node, () => {
            node.props = node.props || {};
            node.props[key] = value;
            const {addrWidth = 3, dataWidth = 4} = node.props;
            if (node.props.contents) {
                node.props.contents = node.props.contents.slice(0, Math.pow(2, addrWidth))
                    .map((word) => Math.min(word, Math.pow(2, dataWidth) - 1));
            }
            this.dropBadWires(node);
        });
    }

    /**
     * Remove the wires of a node whose pins disappeared or changed width.
     *
     * @param {object} node node
     */
    dropBadWires(node) {
        const pins = new Set(['inputs', 'outputs'].flatMap((k) => pinsOf(node)[k].map((p) => node.id + ':' + p)));
        this.circuit.wires = this.circuit.wires.filter((w) => {
            const ends = [w.from, w.to].filter((key) => key.startsWith(node.id + ':'));
            return ends.every((key) => pins.has(key)) && this.sameWidth(w.from, w.to);
        });
    }

    /**
     * Set the words of a ROM from text such as "63, 6, 91".
     *
     * @param {object} node ROM node
     * @param {string} text decimal words separated by commas or spaces
     */
    setContents(node, text) {
        const words = text.split(/[\s,;]+/).filter((x) => x !== '').map(Number);
        const {addrWidth = 3, dataWidth = 4} = node.props || {};
        const good = words.length <= Math.pow(2, addrWidth) &&
            words.every((x) => Number.isInteger(x) && x >= 0 && x < Math.pow(2, dataWidth));
        if (!good) {
            this.regions.status.textContent = t('status_contents_invalid', Math.pow(2, addrWidth));
            this.renderInspector();
            return;
        }
        this.setProp(node, () => {
            node.props = node.props || {};
            node.props.contents = words;
        });
    }

    /**
     * Keyboard shortcuts of the workspace: undo and redo.
     *
     * @param {KeyboardEvent} e event
     */
    onKey(e) {
        if (!this.editable || !(e.ctrlKey || e.metaKey) || e.target.closest('input, textarea')) {
            return;
        }
        if (e.key === 'z' || e.key === 'Z') {
            e.preventDefault();
            this.step(e.shiftKey);
        } else if (e.key === 'y' || e.key === 'Y') {
            e.preventDefault();
            this.step(true);
        }
    }

    /**
     * Render the properties panel.
     */
    renderInspector() {
        const token = ++this.token.inspector;
        const context = buildInspectorContext({
            circuit: this.circuit,
            selection: this.selection,
            editable: this.editable,
            lockable: this.lockable,
        });
        Templates.renderForPromise('filter_logiclab/inspector', context).then(({html, js}) => {
            if (token === this.token.inspector) {
                Templates.replaceNodeContents(this.regions.inspector, html, js);
            }
            return;
        }).catch(Notification.exception);
    }

    /**
     * Render the truth table and expressions.
     */
    renderAnalysis() {
        if (!this.analyzer) {
            return;
        }
        const token = ++this.token.analysis;
        const context = buildAnalysisContext({
            circuit: this.circuit,
            dcResult: this.dcResult,
            exprOutput: this.exprOutput,
            statusText: this.statusText(true),
        });
        Templates.renderForPromise('filter_logiclab/analysis', context).then(({html, js}) => {
            if (token === this.token.analysis) {
                Templates.replaceNodeContents(this.regions.analysis, html, js);
            }
            return;
        }).catch(Notification.exception);
    }
}
