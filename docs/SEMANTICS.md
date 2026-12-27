# LogicLab simulation semantics (normative, `logiclab-v1`)

This document is the single source of truth for what a circuit means. The JavaScript engine
(`amd/src/engine/`) and the PHP verifier (`qtype_logiclab\local\verifier`) must both follow it.
The golden corpus in `tests/fixtures/golden/` encodes it; `tests/golden/reference.mjs` is a small
reference interpreter that proves the corpus is consistent. A behaviour that is not written here
is undefined and must not be relied on.

## 1. Values

Three logic values: `0`, `1`, `X` (unknown: floating input, uninitialised state, conflict, oscillation), and a fourth,
`Z` (high impedance: nothing drives the net). `Z` is produced only by `TRISTATE` and `JUNCTION`. Only `OUTPUT`,
`TRISTATE` (its `en` pin) and `JUNCTION` see `Z` as it is; every other pin (gates, `NOT`/`BUFFER`, flip-flops, latches,
`SEVEN_SEG`, the `in` pin of `TRISTATE`) reads `Z` as `X`.

## 2. Components and pins

| Type | Input pins | Output pins | Notes |
|---|---|---|---|
| `INPUT`, `CLOCK` | | `out` | value `props.value` (0/1), overridden by test vectors; `CLOCK` is an `INPUT` that the user interface can pulse or run automatically, the engine treats both alike |
| `CONST_0`, `CONST_1` | | `out` | |
| `OUTPUT` | `in` | | observed value = value on `in` |
| `SEVEN_SEG` | `a`, `b`, `c`, `d`, `e`, `f`, `g` | | display only: a segment is lit when its pin is `1`; no outputs, not counted as a gate |
| `AND OR NAND NOR XOR XNOR` | `in0` .. `in{n-1}`, `n = props.inputs`, 2..4, default 2 | `out` | |
| `NOT`, `BUFFER` | `in0` | `out` | |
| `D_FF` | `D`, `CLK`, `SET`*, `RESET`* | `Q`, `QN` | rising-edge triggered |
| `T_FF` | `T`, `CLK`, `SET`*, `RESET`* | `Q`, `QN` | |
| `JK_FF` | `J`, `K`, `CLK`, `SET`*, `RESET`* | `Q`, `QN` | |
| `SR_LATCH` | `S`, `R` | `Q`, `QN` | level sensitive |
| `TRISTATE` | `in`, `en` | `out` | `en = 1`: `out = in` (a `Z` on `in` reads `X`); `en = 0`: `out = Z`; `en = X`: `out = X`. Counts as a gate |
| `JUNCTION` | `in0` .. `in{n-1}`, `n = props.inputs`, 2..8, default 2 | `out` | joins drivers on one net (a bus): `Z` drivers are ignored; no driver other than `Z`: `Z`; any `X` driver, or two different values: `X`; otherwise the common value. An unconnected pin reads `X`. Not a gate, adds no depth |

`*` optional pin: when unconnected it reads `0`. Every other unconnected input pin reads `X`.
`QN` is always `NOT Q` of the same delta. A wire is `{"from": "node:outputPin", "to": "node:inputPin"}`.
An output pin may feed any number of wires; an input pin accepts exactly one wire.

## 3. Gate functions (three-valued, Kleene)

- `AND`: `0` if any input is `0`; else `X` if any input is `X`; else `1`.
- `OR`: `1` if any input is `1`; else `X` if any input is `X`; else `0`.
- `NOT`: `0`/`1` swap, `X` stays `X`. `BUFFER`: identity.
- `XOR`: `X` if any input is `X`; else parity (1 when an odd number of inputs is 1). `XNOR` = `NOT XOR`.
- `NAND` = `NOT AND`, `NOR` = `NOT OR`.

## 4. Sequential elements

Let `Qp` be the previous value of `Q`. Power-up value of `Q` is `props.init` (0 or 1) if present, else `X`.

1. **Asynchronous controls first.** If `SET` or `RESET` reads `X`: `Q = X`. Else both `1`: `Q = X` (conflict).
   `SET = 1`: `Q = 1`. `RESET = 1`: `Q = 0`. Otherwise go to step 2.
2. **Clock edge.** An edge happens exactly when `lastClk = 0` and `CLK = 1` (rising). `X` never triggers an edge
   (`X -> 1` and `0 -> X` are not edges). `lastClk` is the value `CLK` had in the previous delta (power-up: `X`).
3. On an edge: `D_FF`: `Q = D`. `T_FF`: `T = 1` -> `NOT Qp`, `T = 0` -> `Qp`, `T = X` -> `X`.
   `JK_FF`: `J` or `K` is `X` -> `X`; `00` -> `Qp`; `10` -> `1`; `01` -> `0`; `11` -> `NOT Qp`.
4. No edge: `Q = Qp`.

`SR_LATCH` (level sensitive): `S` or `R` is `X` -> `X`; `S = R = 1` -> `X` (forbidden state); `S = 1` -> `1`;
`R = 1` -> `0`; `S = R = 0` -> `Qp`.

All sequential elements sample the values of the **previous delta** (section 5), so a shift register of
flip-flops on one clock shifts by exactly one place per edge (no race).

## 5. Evaluation: Jacobi deltas

The circuit state is the value of every output pin plus `lastClk` of every flip-flop.

- **Power-up state:** `INPUT`/`CONST` outputs have their values, flip-flop `Q` has its `init` or `X`,
  every gate output is `X`, `lastClk = X`. Power-up is always followed by `settle` (below).
- **One delta:** every node computes its new outputs from the values of the **previous delta** only
  (all nodes in parallel; evaluation order never matters). `lastClk` becomes the `CLK` value read in this delta.
- **Settle:** repeat deltas until a delta changes nothing (fixed point). Limit `L = max(100, nodes + 2)` deltas,
  where `nodes` is the node count. If delta number `L` still changed something, the circuit **oscillates**:
  every output pin whose value differs between delta `L-1` and delta `L` becomes `X`, the others keep their
  value, and `settle` stops with `osc = true`. Oscillation is a result, not an error.
- Feedback starting from `X` stays `X` (a `NOT` wired to itself settles at `X`, not an oscillation).
  Oscillation needs a defined value to start from, e.g. releasing a NOR latch from `S = R = 1`.

## 6. Test runs

All runs start from power-up and use the `id` of nodes (never the label).

- **`truth_table`** `{inputs: [ids], outputs: [ids]}`: the rows are the `2^n` combinations of the listed
  inputs, counting in binary with the first input as the most significant bit; with no inputs there is one row.
  Every row is evaluated independently from power-up. Other `INPUT` nodes keep `props.value`.
  Row result: output values and `osc`.
- **`sequence`** `{clock: id|null, outputs: [ids], steps: [...]}`: one continuous run from power-up. A step is
  `{set: {id: 0|1}, clock: "pulse"|"rise"|"fall"|null}`. Order: apply `set`, settle; then the clock action on the
  `INPUT` named by `clock` (`pulse` = 1, settle, 0, settle; `rise` = 1, settle; `fall` = 0, settle); then read the
  listed outputs. The result of a step is `{out: {id: 0|1|"X"}, osc}`, where `osc` is true when any settle of the
  step oscillated. The initial power-up settle is not part of any step.
- **`analysis`** `{}`: structure of the circuit (section 7).
- **`validate`** `{}`: structural validation (section 8).

## 7. Structural measures

- `gates`: number of nodes that are not `INPUT`, `CLOCK`, `OUTPUT`, `SEVEN_SEG`, `CONST_*`, `JUNCTION`, `PROBE`, `TUNNEL`, `NOTE`.
  `NOT`, `BUFFER`, flip-flops, latches and (later) MSI blocks each count 1.
- `depth`: the number of combinational gates (`TRISTATE` counts, `JUNCTION` counts 0) on the longest path from an `INPUT`/`CONST`/flip-flop output to an
  `OUTPUT`/flip-flop input. Flip-flops and `SR_LATCH` start and end paths and are not counted. If the
  combinational gates contain a cycle (e.g. a NOR latch built from gates), `depth` is `null`.
- `floating`: sorted list `"node:pin"` of required input pins (not `SET`/`RESET`) that have no wire,
  including `OUTPUT:in`.

## 8. Validation and limits

A circuit is rejected before simulation, with the first error found (nodes in file order, then wires in file
order): `schema` (`schema` is not `logiclab-v1`), `unknown_type`, `duplicate_id` (nodes and wires share one id
namespace per kind), `bad_pin` (missing node, missing pin, wrong direction), `multi_driver` (two wires into
one input pin), `width`, `bad_width`, `unknown_ic`, `bad_ic`, `recursion`, `limit`. Limits (also enforced by the PHP
verifier): 256 KB of JSON, 500 nodes, 1000 wires per circuit or IC definition, 2000 nodes after flattening, nesting depth 8,
256 test vectors, 10 000 steps in a run. A rejected circuit scores 0 for every check and the report names the
error code.

## 9. Buses and integrated circuits

A circuit with these nodes means exactly the plain circuit that **flattening** produces. Flattening adds no node and no
delay, so every result of sections 3 to 7 holds for the flat circuit.

| Type | Pins | Meaning |
|---|---|---|
| `BUS_INPUT` | `out` (`width` bits) | `props.width` 1..16 (default 4), `props.value` an integer; becomes `width` `INPUT` nodes `id[0]` .. `id[width-1]`, bit 0 the least significant, bit `i` = `floor(value / 2^i) mod 2` |
| `BUS_OUTPUT` | `in` (`width` bits) | becomes `width` `OUTPUT` nodes `id[0]` .. |
| `SPLITTER` | `in` (`width` bits), `b0` .. `b{width-1}` | only regroups: `b{i}` is bit `i` of `in` |
| `MERGER` | `b0` .. `b{width-1}`, `out` (`width` bits) | only regroups: bit `i` of `out` is `b{i}` |
| `SUBCIRCUIT` | pins of the definition | `props.ic` names a definition in `circuit.ics`; `props.pins` = `{inputs, outputs, widths}` copied from the definition |

- A wire joins pins of the same width, bit by bit (`width` error otherwise). A bus value shown for a pin is the number
  made of its bits, or `X` / `Z` when any bit is not 0 or 1.
- **Definition** (`circuit.ics[key]`): a circuit. Its `INPUT`, `CLOCK` and `BUS_INPUT` nodes, in file order, are the input
  pins named by their `id`; its `OUTPUT` and `BUS_OUTPUT` nodes are the output pins. A definition may contain
  `SUBCIRCUIT` nodes of other definitions; a definition that contains itself, directly or not, is `recursion`.
- **Flattening** replaces an instance by the nodes of its definition with the ids prefixed by `<instance id>/`. A wire into
  an instance pin connects to every place the matching input node of the definition fed; a wire out of an instance pin
  starts where the matching output node was fed. An instance pin that nothing drives leaves its readers unconnected (`X`).
  A path made only of ports, splitters and mergers that loops back on itself carries nothing (`X`).
- Test runs and `analysis` use the ids of the **drawn** circuit: bits of a bus are `id[i]`, nodes inside an instance
  are not addressable. `gates` and `depth` are measured on the flat circuit (ports, splitters, mergers and instances are
  not gates); `floating` lists unwired input pins of the drawn circuit, including instance and merger pins.
- A forbidden-component check (`allowed_gates`, `forbidden_gates`, `allowedTypes`) looks at the flat circuit as well.

### 9.1 Built-in blocks

`ALU`, `RAM` and `ROM` are `SUBCIRCUIT`s whose definition is generated from the properties by `amd/src/engine/macros.js`
and `classes/local/macros.php` (the two must build the same gates; the corpus checks gate count and depth).

- `ALU` (`width` 2..8, default 4): inputs `a`, `b` (width bits), `op` (3 bits); outputs `y` (width bits), `cout`, `z`.
  `op` 0 add, 1 subtract, 2 AND, 3 OR, 4 XOR, 5 NOT a, 6 a + 1, 7 pass a. `cout` is the adder carry for 0, 1 and 6
  (for a subtraction 1 means no borrow) and 0 otherwise; `z` is 1 when `y` is 0.
- `RAM` (`addrWidth` 1..4 default 3, `dataWidth` 1..8 default 4): inputs `addr`, `din`, `we`, `clk` (a clock pin);
  output `dout`, read at once. On a rising edge of `clk` with `we` = 1 the word at `addr` takes `din`. Every bit starts at 0.
- `ROM` (same sizes, `props.contents` an array of at most 2^addrWidth integers 0..2^dataWidth-1): input `addr`,
  output `dout`; words not listed are 0.
- Errors: `bad_width` for a size out of range, `bad_contents` for contents that do not fit.

## 10. Parity rule

Output of both engines for every case in `tests/fixtures/golden/` must equal `expected`, value for value
(`0`, `1`, `X`, `osc`, counts). A change to this document requires a change to the corpus in the same commit.
