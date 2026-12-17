import assert from "node:assert/strict";
import test from "node:test";

import { isExpenseAmountMatch } from "../utils/helpers.ts";

test("matches the displayed expense, yearly, and monthly amounts", () => {
    assert.equal(isExpenseAmountMatch(227.82, 2733.84, "227,82"), true);
    assert.equal(isExpenseAmountMatch(227.82, 2733.84, "2.733,84"), true);
    assert.equal(isExpenseAmountMatch(227.82, 2733.84, "2733.84"), true);
    assert.equal(isExpenseAmountMatch(100, 5200, "433,33"), true);
    assert.equal(isExpenseAmountMatch(100, 5200, "433.33"), true);
    assert.equal(isExpenseAmountMatch(100, 5200, "433"), true);
});

test("does not match labels, punctuation, or amounts not shown", () => {
    assert.equal(isExpenseAmountMatch(100, 5200, "p/m"), false);
    assert.equal(isExpenseAmountMatch(100, 5200, "."), false);
    assert.equal(isExpenseAmountMatch(100, 5200, "433,34"), false);
    assert.equal(isExpenseAmountMatch(100, 5200, "12"), false);
});
