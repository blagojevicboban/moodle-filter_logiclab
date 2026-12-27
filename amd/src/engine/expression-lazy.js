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
 * Boolean expressions of the question builder: "S = A ^ B; C = A & B" (docs/SEMANTICS.md section 6).
 *
 * Grammar: NOT is "!" or "~", AND is "&" or "*", XOR is "^", OR is "|" or "+", with parentheses and the constants 0 and 1.
 * Precedence NOT, AND, XOR, OR. Statements are separated by ";" or a new line. Mirrors
 * qtype_logiclab\local\expression in PHP.
 *
 * @module     filter_logiclab/engine/expression-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const MAX_LENGTH = 1000;
const MAX_DEPTH = 50;
const MAX_VARS = 8;
const OPS = {'!': 'not', '~': 'not', '&': 'and', '*': 'and', '^': 'xor', '|': 'or', '+': 'or'};

/**
 * Split a statement into tokens; returns null on an illegal character.
 *
 * @param {string} text statement
 * @returns {string[]|null}
 */
function tokenize(text) {
    const tokens = text.match(/\s*([A-Za-z_][A-Za-z0-9_]*|[01]|[!~&*^|+()=])\s*/gy);
    return tokens && tokens.join('').length === text.length ? tokens.map((t) => t.trim()) : null;
}

/**
 * Recursive descent parser over a token list.
 *
 * @param {string[]} tokens tokens
 * @returns {{parse: function(): object}}
 */
function parser(tokens) {
    let pos = 0;
    let depth = 0;
    const fail = () => {
        throw new Error('syntax');
    };
    const binary = (op, next) => () => {
        let left = next();
        while (OPS[tokens[pos]] === op) {
            pos++;
            left = {op, left, right: next()};
        }
        return left;
    };
    const atom = () => {
        const t = tokens[pos++];
        if (t === undefined) {
            fail();
        }
        if (t === '(') {
            if (++depth > MAX_DEPTH) {
                fail();
            }
            const inner = orExpr();
            if (tokens[pos++] !== ')') {
                fail();
            }
            depth--;
            return inner;
        }
        if (t === '0' || t === '1') {
            return {op: 'const', value: Number(t)};
        }
        if (/^[A-Za-z_]/.test(t)) {
            return {op: 'var', name: t};
        }
        return fail();
    };
    const notExpr = () => {
        if (OPS[tokens[pos]] === 'not') {
            pos++;
            if (++depth > MAX_DEPTH) {
                fail();
            }
            const operand = notExpr();
            depth--;
            return {op: 'not', operand};
        }
        return atom();
    };
    const andExpr = binary('and', notExpr);
    const xorExpr = binary('xor', andExpr);
    const orExpr = binary('or', xorExpr);
    return {
        parse: () => {
            const ast = orExpr();
            if (pos !== tokens.length) {
                fail();
            }
            return ast;
        },
    };
}

/**
 * Parse "name = expression" statements.
 *
 * @param {string} text statements separated by ; or new lines
 * @returns {{statements: {name: string, ast: object}[]}|{error: string}} error is syntax or duplicate
 */
export function parseStatements(text) {
    if (typeof text !== 'string' || text.length > MAX_LENGTH) {
        return {error: 'syntax'};
    }
    const parts = text.split(/[;\n]/).map((p) => p.trim()).filter((p) => p !== '');
    if (!parts.length) {
        return {error: 'syntax'};
    }
    const statements = [];
    try {
        for (const part of parts) {
            const tokens = tokenize(part);
            if (!tokens || tokens.length < 3 || !/^[A-Za-z_]/.test(tokens[0]) || tokens[1] !== '=') {
                throw new Error('syntax');
            }
            if (statements.some((s) => s.name === tokens[0])) {
                return {error: 'duplicate'};
            }
            statements.push({name: tokens[0], ast: parser(tokens.slice(2)).parse()});
        }
    } catch (e) {
        return {error: 'syntax'};
    }
    return {statements};
}

/**
 * Names of the variables of an expression.
 *
 * @param {object} ast expression
 * @param {Set<string>} [into] set to fill
 * @returns {Set<string>}
 */
export function variablesOf(ast, into = new Set()) {
    if (ast.op === 'var') {
        into.add(ast.name);
    } else if (ast.op === 'not') {
        variablesOf(ast.operand, into);
    } else if (ast.op !== 'const') {
        variablesOf(ast.left, into);
        variablesOf(ast.right, into);
    }
    return into;
}

/**
 * Evaluate an expression.
 *
 * @param {object} ast expression
 * @param {object} values value 0 or 1 by variable name
 * @returns {number} 0 or 1
 */
export function evaluate(ast, values) {
    switch (ast.op) {
        case 'const': return ast.value;
        case 'var': return values[ast.name];
        case 'not': return 1 - evaluate(ast.operand, values);
        case 'and': return evaluate(ast.left, values) * evaluate(ast.right, values);
        case 'or': return Math.max(evaluate(ast.left, values), evaluate(ast.right, values));
        default: return (evaluate(ast.left, values) + evaluate(ast.right, values)) % 2;
    }
}

/**
 * Truth table of the statements over the listed variables (first variable most significant).
 *
 * @param {string} text statements
 * @param {string[]} vars variable names
 * @returns {{rows: {in: object, out: object}[]}|{error: string}} error is syntax, duplicate, unknown_variable or limit
 */
export function expressionTable(text, vars) {
    const parsed = parseStatements(text);
    if (parsed.error) {
        return {error: parsed.error};
    }
    if (vars.length > MAX_VARS) {
        return {error: 'limit'};
    }
    const used = new Set();
    parsed.statements.forEach((s) => variablesOf(s.ast, used));
    if ([...used].some((name) => !vars.includes(name))) {
        return {error: 'unknown_variable'};
    }
    const rows = [];
    const n = vars.length;
    for (let i = 0; i < Math.pow(2, n); i++) {
        const values = {};
        vars.forEach((name, idx) => {
            values[name] = Math.floor(i / Math.pow(2, n - 1 - idx)) % 2;
        });
        const out = {};
        parsed.statements.forEach((s) => {
            out[s.name] = evaluate(s.ast, values);
        });
        rows.push({'in': values, out});
    }
    return {rows};
}
