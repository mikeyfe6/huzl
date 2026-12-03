import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

import { EXCHANGE_CURRENCIES, ExchangeRates, parseExchangeRates } from "@/utils/exchange-rates";

const CACHE_KEY = "@huzl_exchange_rates_v1";
const MAX_AGE = 24 * 60 * 60 * 1000;
const RETRY_DELAY = 60 * 1000;
let pending: Promise<ExchangeRates> | null = null;

async function loadRates(): Promise<ExchangeRates> {
    pending ??= (async () => {
        const quotes = EXCHANGE_CURRENCIES.filter((code) => code !== "EUR").join(",");
        const response = await fetch(`https://api.frankfurter.dev/v2/rates?base=EUR&quotes=${quotes}`);
        if (!response.ok) throw new Error(`Exchange rate request failed: ${response.status}`);
        const rates = parseExchangeRates(await response.json(), Date.now());
        try {
            await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(rates));
        } catch (error) {
            console.error("Failed to cache exchange rates:", error);
        }
        return rates;
    })().finally(() => {
        pending = null;
    });
    return pending;
}

function isCachedRates(value: unknown): value is ExchangeRates {
    if (
        typeof value !== "object" ||
        value === null ||
        !("rates" in value) ||
        !("date" in value) ||
        !("fetchedAt" in value)
    )
        return false;
    const candidate = value as ExchangeRates;
    return (
        typeof candidate.fetchedAt === "number" &&
        Number.isFinite(candidate.fetchedAt) &&
        typeof candidate.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(candidate.date) &&
        typeof candidate.rates === "object" &&
        candidate.rates !== null &&
        EXCHANGE_CURRENCIES.every((code) => Number.isFinite(candidate.rates[code]) && candidate.rates[code] > 0) &&
        candidate.rates.EUR === 1
    );
}

export function useExchangeRates(enabled: boolean) {
    const [rates, setRates] = useState<ExchangeRates | null>(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout> | undefined;

        const refresh = async (cached: ExchangeRates | null) => {
            if (cached && Date.now() - cached.fetchedAt < MAX_AGE) {
                if (!cancelled) {
                    setRates(cached);
                    setError(false);
                    timer = setTimeout(
                        () => void refresh(cached),
                        Math.max(1000, cached.fetchedAt + MAX_AGE - Date.now()),
                    );
                }
                return;
            }
            try {
                const latest = await loadRates();
                if (!cancelled) {
                    setRates(latest);
                    setError(false);
                    timer = setTimeout(() => void refresh(latest), MAX_AGE);
                }
            } catch (err) {
                console.error("Failed to load exchange rates:", err);
                if (!cancelled) {
                    setError(true);
                    timer = setTimeout(() => void refresh(cached), RETRY_DELAY);
                }
            }
        };

        const initialize = async () => {
            let cached: ExchangeRates | null = null;
            try {
                const stored = await AsyncStorage.getItem(CACHE_KEY);
                if (stored) {
                    const parsed: unknown = JSON.parse(stored);
                    if (isCachedRates(parsed)) cached = parsed;
                    else console.error("Invalid cached exchange rates");
                }
            } catch (err) {
                console.error("Failed to read cached exchange rates:", err);
            }
            if (cancelled) return;
            if (cached) setRates(cached);
            await refresh(cached);
        };
        void initialize();
        return () => {
            cancelled = true;
            if (timer) clearTimeout(timer);
        };
    }, [enabled]);

    return { rates, error };
}
