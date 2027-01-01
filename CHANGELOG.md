# Changelog

## 0.6.0 - 2027-01-01

- Optional Lab Tutor: with the plugin `local_labtutor` installed and switched on, a tutor character beside an exercise gives three levels of hints, never the solution. Without that plugin nothing changes.

## 0.5.2 - 2026-12-28

- On a phone the palette is closed at first and opens with the button Components, so the circuit is closer to the top.
- The message about a file that cannot be imported explains the problem in words instead of an internal code.

## 0.5.1 - 2026-12-28

- Fixed: the class view shows the copies of the students again (it always said that they could not be loaded) and lists the students who have not started. With separate groups the limit of the copies applies to the teacher's own students.
- Fixed: two integrated circuits saved under names in Cyrillic no longer overwrite each other.
- Fit to view covers the wires that are routed around the components; in nine exercises the top wire was cut off.
- The field for the name of an integrated circuit no longer takes a whole row of the toolbar.

## 0.5.0 - 2026-12-27

- Fix: embedded DC circuits (`data-circuit`) are now validated with `validateDc` instead of failing digital `validate()` and falling back to the default preset.
- Fix: a selected DC resistor, source or LED no longer stops the browser from sending the Moodle form around the circuit (assignment, quiz, question editing); its value was reported as invalid because of the step of the number field.
- Faster site-wide loading: converted 8 heavy engine and UI modules (`workspace`, `dc`, `dcroute`, `analyzer`, `circuit`, `expression`, `layout`, `history`) to `-lazy` modules loaded on demand via dynamic `import()`, cutting `filter_logiclab` in `first.js` from 62.4 KB down to 6.2 KB.
- True dark and high-contrast themes using native CSS variables (`color-scheme: dark`) instead of `filter: invert(...)`, preserving 0/1/X/Z, 7-segment and DC wire colours.
- Compact toolbar with grouped Export/Import menu, collapsible searchable component palette, and `@media (max-width: 768px)` responsive mobile styles.
- Component rotation (`0°/90°/180°/270°` with `R`/`Shift+R` shortcut and inspector button, keeping text labels upright) and interactive manual wire waypoints (drag handles to bend a wire, double-click or click Auto-route to reset).
- Extracted `ui/inspector-lazy.js` and `ui/analysis-lazy.js` from `ui/workspace-lazy.js` for cleaner modular architecture.
- Deduplicated `js_call_amd` per `$PAGE` in `text_filter::filter()` using `WeakMap`.
- Added PHPUnit tests for Privacy API, external web services (`save_work`, `get_my_work`, `get_class_work`, `live`) and `cleanup_work`, plus updated Privacy section and plugin family list in `description.html`.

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
