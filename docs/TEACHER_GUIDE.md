# LogicLab teacher guide

LogicLab is a digital logic simulator for Moodle with three plugins: `filter_logiclab` (the simulator), `tiny_logiclab` (insert circuits
from the editor) and `qtype_logiclab` (auto-graded circuit questions).

## 1. Put a circuit in a page

1. Enable the filter (Site administration, Plugins, Filters, LogicLab Viewer).
2. In a page, book or lesson, click the LogicLab button in the editor. Choose an exercise from the menu or draw your own circuit.
3. Choose who can change it: **lock circuit editing** lets students operate only the switches; **show the truth table** adds the
   analysis panel.

By hand, the same thing is a div:

```html
<div data-logiclab="1" data-preset="p07_half_adder"></div>
<div data-logiclab="1" data-mode="readonly" data-analyzer="0" data-circuit='{"schema":"logiclab-v1","nodes":[],"wires":[]}'></div>
```

## 2. Using the workspace

- **Add parts** from the palette; **wire** by dragging from an output pin (right side) to an input pin (left side), or select a part and
  choose the source of each input in the properties panel (works with the keyboard and on a phone).
- **Switches and clocks** change when clicked. **Clock pulse** gives a rising and a falling edge; **Auto clock** runs a clock; **Step by step**
  moves the signals one gate per click, which shows propagation and hazards.
- **Truth table** (up to six switches, combinational circuits) highlights the row that matches the switches. Below it: the minimal
  and canonical Boolean expressions and, for two to four variables, a **Karnaugh map** with the groups of the minimal expression.
- **Timing diagram** records switches, clocks and LEDs after every change.
- Values are 0, 1 or **X** (unknown). A latch that has not been set, or a gate with an unconnected input, shows X. A circuit that
  oscillates (a NOR latch released from S = R = 1) is reported, and the changing signals show X.

## 3. The 27 exercises

Basic gates, XOR and XNOR, De Morgan, NAND and NOR universality, minimisation, half and full adder, 2-bit and 4-bit adder,
comparator, multiplexers 2:1 and 4:1, decoder, BCD to seven-segment, majority voter, SR latch, D and JK flip-flop, ripple and
synchronous counter, shift register, electronic lock, traffic light, alarm, and two find-the-fault labs.

## 4. Circuit questions

Add a question of type **LogicLab circuit**.

1. **Draw the starting circuit** on the board. Select a part and tick *Locked* to stop students moving, changing or deleting it;
   select a wire and use *Lock or unlock this wire*. Typical starting points: locked inputs and outputs (build the logic in
   between), a half-finished circuit (complete it) or a circuit with a fault (repair it). Students can still wire into locked parts.
2. **Limit the components** with *Allowed component types* (for example `INPUT, OUTPUT, NAND` for "build it from NAND gates only").
3. **Add checks.** Each check has a weight and the grade is the weighted share of passed checks:
   - *Add check from expression*: write `S = A ^ B; C = A & B` using the labels of your switches and LEDs (give every switch and LED
     a unique label). Operators: `!` or `~` NOT, `&` or `*` AND, `^` XOR, `|` or `+` OR, parentheses, `0` and `1`; NOT binds tightest,
     then AND, XOR, OR.
   - *Add truth table check from the circuit now on the board*: build the model solution on the board, add the check, then delete
     the parts students should build.
   - *Structural check*: maximum gates, maximum depth, allowed gates, forbidden gates, no unconnected inputs.
   - Tick *Partial credit by the share of correct rows* to give credit for each correct row.
   - *Add clocked sequence check* opens a table of steps: the inputs, the clock and the expected outputs of each step.
   - *Add DC measurement check* (DC circuits): the component, the quantity, the expected value and the tolerance. Currents are in mA.
   In both forms *Take the expected values from the board* fills in what the circuit now on the board gives, so build the solution first.
   The JSON field below always shows the same checks; its format is in the table below.
4. Decide whether students see the truth table and expressions (hide them in an exam).

### Check types (JSON)

| type | parameters |
|---|---|
| `truth_table` | `inputs`, `outputs` (node ids), `expected`: list of `{"in": {id: 0/1}, "out": {id: 0/1}}`, optional `partial` |
| `boolean_expr` | `expr`, `inputs` (`{"A": "id"}`), `outputs` (`{"S": "id"}`), optional `partial` |
| `sequential_vectors` | `clock` (node id), `outputs`, `steps`: list of `{"set": {id: 0/1}, "clock": "pulse"/"rise"/"fall", "expect": {id: 0/1/"X"}}`, optional `partial` |
| `max_gates`, `max_depth` | `max` |
| `allowed_gates`, `forbidden_gates` | `types` (for example `["NAND"]`) |
| `no_floating_inputs` | none |

All checks accept `weight` (default 1) and `label`. A gate counts as 1; switches, LEDs, constants and displays do not. Flip-flops
count as gates. Depth is the longest path of gates between switches or flip-flops and LEDs; a feedback loop has no depth.

### How grading is protected

The student's browser sends only the circuit. The server parses it, checks that every locked part is unchanged, that only allowed
components are used, and that it is not larger than 256 KB, then simulates it itself for every check. It never trusts a grade or a
table from the browser. Each row is simulated from the power-up state, so a latch has to be driven into a known state by the inputs of
the row.

## 5. Privacy and limits

In a course, LogicLab stores the working copies of the students for Class view and the live broadcasts of the teacher for Follow the
teacher; old records are deleted daily, and the Moodle Privacy API exports and deletes them. It calls no external service. A circuit has
at most 500 components, 1000 wires and 256 KB of JSON (64 KB when it is embedded with the TinyMCE button).
