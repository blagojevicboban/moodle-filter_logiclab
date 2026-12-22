# Changelog

## 0.4.3 - 2026-12-22

- The circuit is now fitted to the view when it is built inside a hidden area, such as the collapsed submission panel of the assignment grading page, where it used to appear tiny.

## 0.4.2 - 2026-12-20

- Faster pages on the whole site: the internal modules are no longer part of the JavaScript that Moodle loads on every page (first.js). They are loaded only on pages that use the plugin.

## 0.4.1

- Colour theme follows the colour mode of Moodle (Moodle 5.3 and later) until the student picks a theme with the button; older Moodle stays light. The own choice, saved under codelab_theme, always wins. Inside the workspace Bootstrap stays light, so the dark theme is not inverted twice.

## 0.4.0

- Class view: the teacher opens a list of the copies of the exercise the students changed, shows one large and can hide the names. Students' own copies are kept on the server, so they continue on another device, and Restore original brings back the starting state.
- Follow the teacher: the teacher broadcasts an exercise live and the students are offered to follow it (never automatic, the workspace is locked while following; Take a copy keeps the teacher's work). Same as in CodeLab and Algorithm.
- New capabilities viewclasswork, sharework and broadcast (teachers and managers, students), two tables, a daily cleanup task and privacy provider; lang strings in English and Serbian.

## 0.3.6

- Digital mode wire routing: upgraded to the two-pass A* obstacle-avoiding router (shared with DC mode) so wires route around gate bodies instead of cutting through them, with junction dots at branch points and small arcs hopping over crossing wires.

## 0.3.5

- DC mode fix: inspector pin dropdowns now show the connected pin from the circuit wires instead of always showing *(not connected)*, and choosing *(not connected)* disconnects unlocked wires on that pin.
- DC mode fix: selecting ground and other stroke-only DC symbols now highlights them in the selection colour.

## 0.3.4

- Colour theme button beside the full screen button: switches the workspace between light, dark and high contrast modes, remembered in the browser and shared with CodeLab.
- Aligned plugin names across the LogicLab Marketplace listings.

## 0.3.3

- The filter is now called LogicLab Viewer.
- New full screen button for the workspace, as in the CodeLab and Algorithm plugins.

## 0.3.2

- LogicLab DC mode: new wire routing. A wire leaves each pin on its own side (left, right, or up for ground), goes round the component bodies instead of through them, and avoids lying on top of or crossing wires of other nets.
- Exercise 36 (parallel branches) has a new layout without crossing wires.

## 0.3.1

- Fix: the seven-segment display had no styles, so all seven segments were always drawn black. Lit segments are now green, dark segments are faded and unknown values are orange.

## 0.3.0

- ALU (2 to 8 bits, eight operations, carry and zero flag), RAM (up to 16 words of 8 bits, written on the clock edge) and ROM (editable contents) as built-in blocks made of gates. Exercises 31 to 33.
- Buses of 2 to 16 bits (bus input and output, splitter, merger) and integrated circuits: eight ready-made ICs, and the circuit you drew can be saved as an IC in this browser and used again. Exercises 29 and 30.
- Tri-state buffer (TRISTATE) and bus junction (JUNCTION) with the new value Z (high impedance); shared-bus exercise 28.
- Z is shown on LEDs, pins and wires; gates and flip-flops read Z as X.
- Better wire routing: feedback wires go round below the components, wires from different sources use separate lanes.
- IEC 60617 rectangular gate symbols (toggle next to the clock buttons).
- Export the drawing as SVG or PNG for worksheets, and the circuit as Verilog.

## 0.2.0

- Karnaugh map, timing diagram, step-by-step mode, seven-segment display.
- 27 exercises, grouped menu, English and Serbian (Latin and Cyrillic) strings.
- Locked components and wires, limits on allowed components, expression parser for question checks.

## 0.1.0

- Engine: three-valued Jacobi simulator, validation, analysis; PHP mirror in qtype_logiclab.
- Workspace: SVG drawing area, palette, properties panel with keyboard wiring, undo and redo, clock, truth table and Boolean expressions.
- Twelve exercises.
