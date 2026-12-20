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
 * History of signals for the timing diagram (logic analyzer): one sample after every settled change.
 *
 * @module     filter_logiclab/engine/waveform-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const MAX_SAMPLES = 48;
const TRACED = ['INPUT', 'CLOCK', 'OUTPUT'];

export class Waveform {
    /**
     * @param {number} [limit] number of samples kept; older samples are dropped
     */
    constructor(limit = MAX_SAMPLES) {
        this.limit = limit;
        this.samples = [];
    }

    /**
     * Forget all samples.
     */
    clear() {
        this.samples = [];
    }

    /**
     * Ids and labels of the traced nodes: switches, clocks and LEDs.
     *
     * @param {object} circuit circuit
     * @returns {{id: string, label: string, type: string}[]}
     */
    static traces(circuit) {
        return circuit.nodes.filter((n) => TRACED.includes(n.type)).map((n) => ({id: n.id, label: n.label || n.id, type: n.type}));
    }

    /**
     * Take a sample of every traced signal.
     *
     * @param {object} sim simulator
     * @param {object} circuit circuit
     */
    record(sim, circuit) {
        const sample = {};
        circuit.nodes.filter((n) => TRACED.includes(n.type)).forEach((n) => {
            sample[n.id] = n.type === 'OUTPUT' ? sim.output(n.id) : sim.pin(n.id + ':out');
        });
        this.samples.push(sample);
        if (this.samples.length > this.limit) {
            this.samples.shift();
        }
    }

    /**
     * The samples of one signal.
     *
     * @param {string} id node id
     * @returns {(number|string)[]} values 0, 1 or 'X'; X where the node did not exist yet
     */
    series(id) {
        return this.samples.map((s) => (id in s ? s[id] : 'X'));
    }
}
