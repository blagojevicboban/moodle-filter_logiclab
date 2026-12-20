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
 * Draws the timing diagram: one lane per switch, clock and LED, high and low levels, unknown values dashed.
 *
 * @module     filter_logiclab/ui/timing-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {Waveform} from '../engine/waveform-lazy';
import {t} from './strings-lazy';

const NS = 'http://www.w3.org/2000/svg';
const STEP = 26;
const LANE = 34;
const LABEL_W = 70;
const HIGH = 8;
const LOW = 24;

/**
 * Create an SVG element.
 *
 * @param {string} name tag
 * @param {object} attrs attributes
 * @param {Element} parent parent element
 * @returns {Element}
 */
function el(name, attrs, parent) {
    const node = document.createElementNS(NS, name);
    Object.keys(attrs).forEach((key) => node.setAttribute(key, String(attrs[key])));
    parent.appendChild(node);
    return node;
}

/**
 * Path of one lane: horizontal levels joined by vertical edges; unknown and high-impedance samples sit in the middle.
 *
 * @param {(number|string)[]} series samples
 * @returns {{known: string, unknown: string}} path data of the known part and of the unknown part
 */
export function lanePaths(series) {
    const level = (v) => {
        if (v === 1) {
            return HIGH;
        }
        return v === 0 ? LOW : (HIGH + LOW) / 2;
    };
    let known = '';
    let unknown = '';
    series.forEach((v, i) => {
        const x1 = LABEL_W + i * STEP;
        const x2 = x1 + STEP;
        const y = level(v);
        const known1 = (x) => x === 0 || x === 1;
        const target = known1(v) ? 'known' : 'unknown';
        const move = i > 0 && known1(series[i - 1]) && known1(v) ? `L${x1},${y}` : `M${x1},${y}`;
        if (target === 'known') {
            known += `${move} L${x2},${y} `;
        } else {
            unknown += `M${x1},${y} L${x2},${y} `;
        }
    });
    return {known: known.trim(), unknown: unknown.trim()};
}

/**
 * Draw the whole diagram into a container.
 *
 * @param {Element} host container (its content is replaced)
 * @param {Waveform} wave recorded samples
 * @param {object} circuit circuit, for the lane labels
 */
export function drawTiming(host, wave, circuit) {
    while (host.firstChild) {
        host.removeChild(host.firstChild);
    }
    const traces = Waveform.traces(circuit);
    if (!traces.length || !wave.samples.length) {
        return;
    }
    const width = LABEL_W + wave.samples.length * STEP + 8;
    const svg = el('svg', {'class': 'logiclab-timing-svg', 'width': width, 'height': traces.length * LANE + 6,
        'role': 'img', 'aria-label': t('timing')}, host);
    traces.forEach((trace, row) => {
        const lane = el('g', {'class': 'logiclab-lane type-' + trace.type, 'transform': `translate(0,${row * LANE + 3})`}, svg);
        const label = el('text', {'x': LABEL_W - 8, 'y': 20, 'text-anchor': 'end', 'class': 'logiclab-lane-label'}, lane);
        label.textContent = trace.label;
        const paths = lanePaths(wave.series(trace.id));
        if (paths.known) {
            el('path', {'d': paths.known, 'class': 'logiclab-trace'}, lane);
        }
        if (paths.unknown) {
            el('path', {'d': paths.unknown, 'class': 'logiclab-trace unknown'}, lane);
        }
    });
}
