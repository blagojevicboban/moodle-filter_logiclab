# moodle-filter_logiclab

**Website:** [LogicLab on CodeLab Edu](https://codelabedu.com/logic-circuit-simulator-moodle) · [playground](https://codelabedu.com/play-logiclab) · [free question packs](https://codelabedu.com/packs)

LogicLab: a digital logic simulator for Moodle (`filter_logiclab`, `tiny_logiclab`, `qtype_logiclab`). Work in progress,
see `docs/SEMANTICS.md` for the exact meaning of a circuit and `tests/fixtures/golden/` for the corpus that the JavaScript
engine and the PHP verifier (`moodle-qtype_logiclab`) must both reproduce.

Embed a circuit in any text that the filter processes:

```html
<div data-logiclab="1" data-preset="p07_half_adder"></div>
<div data-logiclab="1" data-mode="readonly" data-circuit='{"schema":"logiclab-v1", ...}'></div>
```

Attributes: `data-preset` (exercise id), `data-circuit` (logiclab-v1 JSON), `data-mode` (`sandbox` or `readonly`),
`data-analyzer="0"` (hide the truth table), `data-presets="0"` (hide the exercise menu).

Development: `node --import ./tests/register.mjs --test tests/golden/*.test.mjs tests/unit/*.test.mjs`,
`bash devtools/sync-logiclab.sh` (from `C:\tsp`, lint, build and install into the WSL Moodle).
