export const EXCHANGE_CURRENCIES = ["EUR", "USD", "GBP", "JPY", "INR", "BRL", "CAD", "AUD", "CHF", "SEK"] as const;

export interface ExchangeRates {
    rates: Record<string, number>;
    date: string;
    fetchedAt: number;
}

export function formatExchangeRateDate(date: string): string {
    return date.split("-").reverse().join("-");
}

export function parseExchangeRates(data: unknown, fetchedAt: number): ExchangeRates {
    if (!Array.isArray(data)) throw new Error("Invalid exchange rate response");
    const rates: Record<string, number> = { EUR: 1 };
    const dates: string[] = [];
    for (const row of data) {
        if (
            typeof row !== "object" ||
            row === null ||
            row.base !== "EUR" ||
            typeof row.quote !== "string" ||
            typeof row.rate !== "number" ||
            !Number.isFinite(row.rate) ||
            row.rate <= 0 ||
            typeof row.date !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(row.date)
        )
            throw new Error("Invalid exchange rate response");
        rates[row.quote] = row.rate;
        dates.push(row.date);
    }
    if (EXCHANGE_CURRENCIES.some((code) => !rates[code]) || dates.length === 0) {
        throw new Error("Missing exchange rates");
    }
    return { rates, date: dates.toSorted((a, b) => a.localeCompare(b))[0], fetchedAt };
}

export function convertCurrency(amount: number, from: string, to: string, rates: ExchangeRates | null): number | null {
    if (!Number.isFinite(amount)) return null;
    if (from === to) return amount;
    const source = rates?.rates[from];
    const target = rates?.rates[to];
    if (!source || !target || !Number.isFinite(source) || !Number.isFinite(target) || source <= 0 || target <= 0) {
        return null;
    }
    return (amount / source) * target;
}
