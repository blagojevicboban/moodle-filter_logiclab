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
 * Downloads of the drawing as SVG or PNG and of the circuit as Verilog, for worksheets and advanced courses.
 *
 * @module     filter_logiclab/ui/exporter-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const PAD = 16;
const SCALE = 2;
const STYLE_PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'font-family',
    'font-size', 'font-weight', 'text-anchor', 'opacity', 'fill-opacity'];

/**
 * Save a blob as a file.
 *
 * @param {Blob} blob content
 * @param {string} name file name
 */
export function download(blob, name) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/**
 * Copy the computed paint of every element of the live drawing onto the matching element of a clone, so that the
 * clone looks the same without the page's stylesheet.
 *
 * @param {Element} live element in the page
 * @param {Element} copy its clone
 */
function inlineStyles(live, copy) {
    const computed = window.getComputedStyle(live);
    STYLE_PROPS.forEach((prop) => {
        const value = computed.getPropertyValue(prop);
        if (value) {
            copy.style.setProperty(prop, value);
        }
    });
    for (let i = 0; i < live.children.length; i++) {
        inlineStyles(live.children[i], copy.children[i]);
    }
}

/**
 * Standalone SVG text of the drawing: the whole circuit, not the zoomed view, with a white background.
 *
 * @param {SVGSVGElement} svg live drawing
 * @returns {{text: string, width: number, height: number}}
 */
export function standaloneSvg(svg) {
    const layer = svg.querySelector('.logiclab-view');
    const box = layer.getBBox();
    const copy = svg.cloneNode(true);
    inlineStyles(svg, copy);
    const view = copy.querySelector('.logiclab-view');
    view.removeAttribute('transform');
    copy.querySelectorAll('.logiclab-pin-hit').forEach((n) => n.remove());
    const width = Math.ceil(box.width + 2 * PAD);
    const height = Math.ceil(box.height + 2 * PAD);
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    copy.setAttribute('viewBox', `${Math.floor(box.x - PAD)} ${Math.floor(box.y - PAD)} ${width} ${height}`);
    copy.setAttribute('width', String(width));
    copy.setAttribute('height', String(height));
    copy.removeAttribute('class');
    copy.style.removeProperty('background');
    const background = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    background.setAttribute('x', String(Math.floor(box.x - PAD)));
    background.setAttribute('y', String(Math.floor(box.y - PAD)));
    background.setAttribute('width', String(width));
    background.setAttribute('height', String(height));
    background.setAttribute('fill', '#ffffff');
    copy.insertBefore(background, copy.firstChild);
    return {text: new XMLSerializer().serializeToString(copy), width, height};
}

/**
 * Download the drawing as an SVG file.
 *
 * @param {SVGSVGElement} svg live drawing
 * @param {string} name file name without extension
 */
export function downloadSvg(svg, name) {
    download(new Blob([standaloneSvg(svg).text], {type: 'image/svg+xml'}), name + '.svg');
}

/**
 * Download the drawing as a PNG file (twice the size, for printing).
 *
 * @param {SVGSVGElement} svg live drawing
 * @param {string} name file name without extension
 * @returns {Promise<void>}
 */
export function downloadPng(svg, name) {
    const {text, width, height} = standaloneSvg(svg);
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = width * SCALE;
            canvas.height = height * SCALE;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((blob) => {
                if (blob) {
                    download(blob, name + '.png');
                    resolve();
                } else {
                    reject(new Error('png'));
                }
            }, 'image/png');
        };
        image.onerror = () => reject(new Error('png'));
        image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text);
    });
}
