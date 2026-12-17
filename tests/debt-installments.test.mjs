import assert from "node:assert/strict";
import test from "node:test";

import { formatDebtInstallments } from "../utils/helpers.ts";

test("treats equal installments as equal despite floating-point rounding", () => {
    assert.deepEqual(formatDebtInstallments(127.47, 42.49), { count: 3, remainder: 0 });
    assert.deepEqual(formatDebtInstallments(0.3, 0.1), { count: 3, remainder: 0 });
    assert.deepEqual(formatDebtInstallments(0.3 - 0.1, 0.1), { count: 2, remainder: 0 });
});

test("preserves a genuinely different final installment", () => {
    assert.deepEqual(formatDebtInstallments(127.48, 42.49), { count: 4, remainder: 0.01 });
    assert.deepEqual(formatDebtInstallments(100, 30), { count: 4, remainder: 10 });
    assert.deepEqual(formatDebtInstallments(20, 30), { count: 1, remainder: 20 });
    assert.deepEqual(formatDebtInstallments(0, 30), { count: 0, remainder: 0 });
});
