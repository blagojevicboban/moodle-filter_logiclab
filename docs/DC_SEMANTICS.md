# LogicLab DC mode semantics (normative, `logiclab-v1`, `meta.mode = "dc"`)

This document specifies **LogicLab DC mode** for steady-state DC electrical circuits.
Both the JavaScript engine (`amd/src/engine/dc.js`) and the PHP verifier (`qtype_logiclab\local\dc_simulator`)
must implement it identically and pass every case in `tests/fixtures/golden-dc/`.

## 1. Mode and schema

A DC circuit uses the same `logiclab-v1` JSON envelope with `"meta": {"mode": "dc", ...}`.
Digital and DC components cannot be mixed in the same circuit.

## 2. Components and pins

| Type | Pins | Properties (defaults and valid ranges) | Model |
|---|---|---|---|
| `DC_SOURCE` | `p`, `n` | `voltage` (V, default `5`, range `0..100`) | Ideal DC voltage source: $V_p - V_n = \text{voltage}$. |
| `DC_GROUND` | `gnd` | — | Reference node: $V_{\text{gnd}} = 0\text{ V}$. |
| `DC_RESISTOR` | `a`, `b` | `resistance` (Ω, default `1000`, range `0.1..10000000`) | Linear resistor: $I_{a\to b} = (V_a - V_b) / R$. |
| `DC_SWITCH` | `a`, `b` | `closed` (`0` or `1`, default `1`) | Closed: $R_{\text{closed}} = 0.001\ \Omega$. Open: open circuit ($I = 0$). |
| `DC_LED` | `a`, `k` | `vf` (V, default `2`, range `0.1..10`), `rOn` (Ω, default `20`, range `1..10000`), `maxCurrent` (A, default `0.03`, range `0.001..1`) | Piecewise-linear diode: OFF when $V_a - V_k \le V_f$ ($I = 0$); ON when $V_a - V_k > V_f$ ($I_{a\to k} = (V_a - V_k - V_f) / R_{\text{on}}$). |
| `DC_VOLTMETER` | `p`, `n` | — | Ideal voltmeter ($R = \infty$, $I = 0$), measures $V_p - V_n$. |
| `DC_AMMETER` | `p`, `n` | — | Ideal ammeter ($V_p - V_n = 0$), measures $I_{p\to n}$. |
| `NOTE` | — | — | Text annotation only. |

## 3. Wires and validation

Wires are undirected electrical connections `{"id": "...", "from": "node:pin", "to": "node:pin"}`.
Any number of wires may meet at the same pin (forming one equipotential net).

Validation rejects a circuit before solving with the first error found:
- `schema`: missing or invalid `schema`, `nodes`, `wires`, or `meta.mode !== "dc"`.
- `limit`: more than 500 nodes or 1000 wires (256 KB JSON in PHP).
- `unknown_type`: node type is not in the table above.
- `duplicate_id`: duplicate node id or duplicate wire id.
- `bad_prop`: a numeric property is not finite or outside its allowed range (or `closed` is not `0`/`1`).
- `bad_pin`: missing node, unknown pin name, or self-wire (`from === to`).

## 4. Modified Nodal Analysis (MNA) solver

1. **Netlist (Union-Find):** All pins connected by wires form one net. All `DC_GROUND:gnd` pins belong to net `0` ($V_0 = 0$).
   If there is no `DC_GROUND` node in the circuit, return `status = "no_ground"`.
2. **Conductance floor:** Every non-ground net $1 \dots N$ receives a tiny leakage conductance $G_{\min} = 10^{-12}\text{ S}$ to ground so floating sub-circuits settle cleanly to 0 V without making the matrix singular.
3. **Voltage branches:** Each `DC_SOURCE` ($V_p - V_n = \text{voltage}$) and each `DC_AMMETER` ($V_p - V_n = 0$) adds one branch current variable $I_b$ (oriented from `p` to `n` through the element).
4. **LED iteration:** Start with all LEDs OFF. Solve the linear system by Gaussian elimination with partial pivoting (pivot threshold `1e-12`; a smaller pivot returns `status = "short_circuit"`).
   - If an OFF LED has $V_a - V_k > V_f + 10^{-9}$, switch it ON.
   - If an ON LED has $(V_a - V_k - V_f) / R_{\text{on}} < -10^{-9}$, switch it OFF.
   - Repeat up to `max(20, 2 * ledCount + 4)` iterations until no LED changes state.
5. **Sign conventions and rounding:**
   - `voltages[id]`: $V_p - V_n$ for `DC_SOURCE`, `DC_VOLTMETER`, `DC_AMMETER`; $V_a - V_b$ for `DC_RESISTOR`, `DC_SWITCH`; $V_a - V_k$ for `DC_LED`.
   - `currents[id]`: current supplied out of `p` ($-I_b$) for `DC_SOURCE`; $I_{p\to n}$ ($I_b$) for `DC_AMMETER`; $I_{a\to b}$ for `DC_RESISTOR`, `DC_SWITCH`; $I_{a\to k}$ for `DC_LED`; `0` for `DC_VOLTMETER`.
   - `leds[id]`: `{on, lit: current >= 0.001, overcurrent: current > maxCurrent}`.
   - All voltages and currents are rounded to 6 decimal places (`round(x * 1e6) / 1e6`, `-0` normalized to `0`).
