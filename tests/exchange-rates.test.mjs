import assert from "node:assert/strict";
import test from "node:test";

import {
    EXCHANGE_CURRENCIES,
    convertCurrency,
    formatExchangeRateDate,
    parseExchangeRates,
} from "../utils/exchange-rates.ts";

const response = EXCHANGE_CURRENCIES.filter((code) => code !== "EUR").map((quote) => ({
    base: "EUR",
    quote,
    rate:
        quote === "USD" ? 1.25
        : quote === "GBP" ? 0.8
        : 2,
    date: quote === "GBP" ? "2026-11-30" : "2026-12-01",
}));

test("formats exchange rate dates as day-month-year", () => {
    assert.equal(formatExchangeRateDate("2026-12-01"), "01-12-2026");
});

test("converts in either direction and between non-euro currencies", () => {
    const rates = parseExchangeRates(response, 1000);
    assert.equal(rates.date, "2026-11-30");
    assert.equal(convertCurrency(10, "USD", "EUR", rates), 8);
    assert.equal(convertCurrency(10, "EUR", "USD", rates), 12.5);
    assert.equal(convertCurrency(10, "USD", "GBP", rates), 6.4);
    assert.equal(convertCurrency(10, "USD", "USD", null), 10);
});

test("parses exchange rates when toSorted is unavailable", () => {
    const original = Object.getOwnPropertyDescriptor(Array.prototype, "toSorted");
    try {
        delete Array.prototype.toSorted;
        const rates = parseExchangeRates(response, 1000);
        assert.equal(rates.date, "2026-11-30");
        assert.equal(convertCurrency(10, "USD", "EUR", rates), 8);
    } finally {
        if (original) Object.defineProperty(Array.prototype, "toSorted", original);
    }
});

test("does not invent conversions for unavailable or invalid rates", () => {
    assert.equal(convertCurrency(10, "USD", "EUR", null), null);
    assert.equal(convertCurrency(10, "XXX", "EUR", parseExchangeRates(response, 1000)), null);
    assert.equal(convertCurrency(Number.NaN, "EUR", "EUR", null), null);
    assert.throws(() =>
        parseExchangeRates(
            response.filter((row) => row.quote !== "USD"),
            1000,
        ),
    );
    assert.throws(() =>
        parseExchangeRates([...response, { base: "EUR", quote: "USD", rate: 0, date: "2026-12-01" }], 1000),
    );
});
