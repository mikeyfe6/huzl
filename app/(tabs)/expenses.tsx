import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Picker } from "@react-native-picker/picker";
import { ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
    Alert,
    FlatList,
    Platform,
    Pressable,
    TextInput,
    TextInputInstance,
    useWindowDimensions,
    View,
} from "react-native";

import { useAuth } from "@/hooks/use-auth";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useAvailableCurrencies, useCurrency } from "@/hooks/use-currency";
import { useExchangeRates } from "@/hooks/use-exchange-rates";

import { convertCurrency, formatExchangeRateDate } from "@/utils/exchange-rates";
import { formatCurrency, formatDecimalSeparator, isExpenseAmountMatch } from "@/utils/helpers";
import { supabase } from "@/utils/supabase";

import { ExpenseItem } from "@/components/list/expense-item";
import { CurrencyPickerModal } from "@/components/modal/currency-picker-modal";
import { FilterFrequencyModal } from "@/components/modal/filter-frequency-modal";
import { SORT_OPTIONS, SortExpensesModal } from "@/components/modal/sort-expenses-modal";
import { ThemedText } from "@/components/themed-text";
import { ExpensesPie } from "@/components/ui/expenses-pie";
import { AuthGate } from "@/components/ui/loading";

import { ThemedView } from "@/components/themed-view";
import {
    businessColor,
    careColor,
    Colors,
    donationsColor,
    entertainmentColor,
    familyColor,
    healthColor,
    housingColor,
    investColor,
    mediumGreyColor,
    personalColor,
    petColor,
    redColor,
    slateColor,
    taxesColor,
    travelColor,
} from "@/constants/theme";
import { baseGreen, baseRed } from "@/styles/base";
import { getExpensesStyles } from "@/styles/expenses";

//  TODO: add date for each expense item, based on frequency

function calculateYearlyTotal(amount: number, freq: Frequency): number {
    switch (freq) {
        case "daily":
            return amount * 365;
        case "weekly":
            return amount * 52;
        case "monthly":
            return amount * 12;
        case "quarterly":
            return amount * 4;
        case "halfyearly":
            return amount * 2;
        case "yearly":
            return amount;
    }
}

export default function ExpensesScreen() {
    const { t } = useTranslation();
    const { user, refreshUser } = useAuth();

    const nameInputRef = useRef<TextInputInstance | null>(null);
    const listSectionRef = useRef<any>(null);
    const flatListRef = useRef<FlatList>(null);
    const searchBarRef = useRef<ComponentRef<typeof View>>(null);

    const [expenseName, setExpenseName] = useState("");
    const [expenseAmount, setExpenseAmount] = useState("");
    const [amountFocused, setAmountFocused] = useState(false);
    const [frequency, setFrequency] = useState<Frequency>("monthly");
    const [category, setCategory] = useState<Category>("personal");
    const [storedExpenses, setStoredExpenses] = useState<ExpenseItem[]>([]);
    const [expenseCurrency, setExpenseCurrency] = useState<string | null>(null);
    const [currencyModalVisible, setCurrencyModalVisible] = useState(false);
    const [loading, setLoading] = useState(false);
    const [expenseSuccess, setExpenseSuccess] = useState<{ action: "added" | "updated" } | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [sortOption, setSortOption] = useState<SortOption>("default");
    const [sortModalVisible, setSortModalVisible] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    const [frequencyFilter, setFrequencyFilter] = useState<Frequency | null>(null);
    const [frequencyModalVisible, setFrequencyModalVisible] = useState(false);

    const expenseSortPreferenceKey = user ? `@huzl_expense_sort:${user.id}` : "@huzl_expense_sort:guest";

    const { width: screenWidth } = useWindowDimensions();

    const { symbol: currencySymbol, code: currencyCode } = useCurrency();
    const availableCurrencies = useAvailableCurrencies();
    const selectedCurrency = expenseCurrency ?? currencyCode;
    const selectedSymbol =
        availableCurrencies.find((item) => item.code === selectedCurrency)?.symbol ?? selectedCurrency;
    const needsRates =
        selectedCurrency !== currencyCode || storedExpenses.some((expense) => expense.currency_code !== currencyCode);
    const { rates, error: ratesError } = useExchangeRates(needsRates);
    const previewAmount =
        expenseAmount.trim() ? convertCurrency(Number(expenseAmount), selectedCurrency, currencyCode, rates) : null;
    const showPreviewAmount = selectedCurrency !== currencyCode && previewAmount !== null;
    const showExchangeRate = needsRates && (selectedCurrency !== currencyCode || !rates || ratesError);
    const expenses = useMemo(
        () =>
            storedExpenses.map((expense) => {
                const convertedAmount = convertCurrency(expense.amount, expense.currency_code, currencyCode, rates);
                return {
                    ...expense,
                    convertedAmount,
                    yearlyTotal:
                        convertedAmount === null ?
                            Number.NaN
                        :   calculateYearlyTotal(convertedAmount, expense.frequency),
                };
            }),
        [storedExpenses, currencyCode, rates],
    );
    const totalsAvailable = expenses.every((expense) => !expense.active || expense.convertedAmount !== null);
    const colorScheme = useColorScheme();
    const theme = Colors[colorScheme ?? "light"];
    const styles = useMemo(() => getExpensesStyles(theme), [theme]);

    useEffect(() => {
        if (!expenseSuccess) return;
        const timeout = setTimeout(() => setExpenseSuccess(null), 5000);
        return () => clearTimeout(timeout);
    }, [expenseSuccess]);

    const categoryLabelMap = useMemo(
        () => ({
            personal: t("expenses.category.personal"),
            business: t("expenses.category.business"),
            family: t("expenses.category.family"),
            invest: t("expenses.category.invest"),
            entertainment: t("expenses.category.entertainment"),
            housing: t("expenses.category.housing"),
            taxes: t("expenses.category.taxes"),
            travel: t("expenses.category.travel"),
            pet: t("expenses.category.pet"),
            care: t("expenses.category.care"),
            health: t("expenses.category.health"),
            donations: t("expenses.category.donations"),
        }),
        [t],
    );

    const sortLabelMap = useMemo(
        () => Object.fromEntries(SORT_OPTIONS.map((option) => [option.value, t(option.labelKey)])),
        [t],
    );

    const currentSort = SORT_OPTIONS.find((opt) => opt.value === sortOption);

    const availableFrequencies = useMemo(() => {
        const set = new Set<Frequency>();
        expenses.forEach((e) => set.add(e.frequency));
        return Array.from(set);
    }, [expenses]);

    const filteredExpenses = useMemo(() => {
        let result = expenses;
        if (searchQuery.trim()) {
            const normalizedQuery = searchQuery.trim().toLowerCase();
            result = result.filter(
                (expense) =>
                    expense.name.toLowerCase().includes(normalizedQuery) ||
                    categoryLabelMap[expense.category].toLowerCase().includes(normalizedQuery) ||
                    isExpenseAmountMatch(expense.amount, expense.yearlyTotal, normalizedQuery) ||
                    (expense.convertedAmount !== null &&
                        isExpenseAmountMatch(expense.convertedAmount, expense.yearlyTotal, normalizedQuery)),
            );
        }
        if (frequencyFilter) {
            result = result.filter((e) => e.frequency === frequencyFilter);
        }
        return result;
    }, [expenses, searchQuery, frequencyFilter, categoryLabelMap]);

    const sortedExpenses = useMemo(() => {
        const sorted = [...filteredExpenses];
        switch (sortOption) {
            case "alphabetic-asc":
                return sorted.sort((a, b) => a.name.localeCompare(b.name));

            case "alphabetic-desc":
                return sorted.sort((a, b) => b.name.localeCompare(a.name));

            case "cost-asc":
                return sorted.sort((a, b) => a.yearlyTotal - b.yearlyTotal);

            case "cost-desc":
                return sorted.sort((a, b) => b.yearlyTotal - a.yearlyTotal);

            case "recently-edited":
                return sorted.sort((a, b) => {
                    const updatedA = Date.parse(a.updated_at ?? a.created_at);
                    const updatedB = Date.parse(b.updated_at ?? b.created_at);
                    return updatedB - updatedA;
                });

            case "default":
            default:
                return sorted;
        }
    }, [filteredExpenses, sortOption]);

    const totals = useMemo(() => {
        const result: Record<string, number> = {
            total: 0,
            personal: 0,
            business: 0,
            family: 0,
            invest: 0,
            entertainment: 0,
            housing: 0,
            taxes: 0,
            travel: 0,
            pet: 0,
            care: 0,
            health: 0,
            donations: 0,
        };
        for (const e of expenses) {
            if (!e.active) continue;
            result.total += e.yearlyTotal;
            if (result[e.category] !== undefined) {
                result[e.category] += e.yearlyTotal;
            }
        }
        return result;
    }, [expenses]);

    const availableCategories = useMemo(() => {
        return [
            "personal",
            "business",
            "family",
            "invest",
            "entertainment",
            "housing",
            "taxes",
            "travel",
            "pet",
            "care",
            "health",
            "donations",
        ].filter((cat) => expenses.some((e) => e.active && e.category === cat)) as Category[];
    }, [expenses]);

    const handleEdit = useCallback((expense: ExpenseItem) => {
        setExpenseName(expense.name);
        setExpenseAmount(expense.amount.toFixed(2));
        setExpenseCurrency(expense.currency_code);
        setFrequency(expense.frequency);
        setCategory(expense.category);
        setEditingId(expense.id);
        if (flatListRef.current) {
            flatListRef.current.scrollToOffset({ offset: 0, animated: true });
        }
        setTimeout(() => {
            if (Platform.OS === "web") {
                const node = nameInputRef.current as any;

                window.scrollTo({
                    top: 0,
                    behavior: "smooth",
                });

                node?.focus?.({ preventScroll: true });
            } else {
                nameInputRef.current?.focus();
            }
        }, 0);
    }, []);

    const handleToggleActive = useCallback(
        async (id: string, currentActive: boolean) => {
            if (!user) return;
            setLoading(true);
            try {
                const { error } = await supabase
                    .from("expenses")
                    .update({ active: !currentActive })
                    .eq("id", id)
                    .eq("user_id", user.id);

                if (!error) {
                    setStoredExpenses((prev) =>
                        prev.map((expense) => (expense.id === id ? { ...expense, active: !currentActive } : expense)),
                    );
                }
            } finally {
                setLoading(false);
            }
        },
        [user],
    );

    const handleDeleteExpense = useCallback(
        async (id: string) => {
            if (!user) return;
            setLoading(true);
            try {
                const { error } = await supabase.from("expenses").delete().eq("id", id).eq("user_id", user.id);
                if (!error) {
                    setStoredExpenses((prev) => prev.filter((expense) => expense.id !== id));
                }
            } finally {
                setLoading(false);
            }
        },
        [user],
    );

    const confirmDelete = useCallback(
        (id: string, name: string) => {
            if (Platform.OS === "web") {
                const ok = globalThis.confirm(`${t("common.delete")} "${name}"?`);
                if (ok) void handleDeleteExpense(id);
                return;
            }

            Alert.alert(t("expenses.deleteExpense"), `${t("common.delete")} "${name}"?`, [
                { text: t("common.cancel"), style: "cancel" },
                { text: t("common.delete"), style: "destructive", onPress: () => handleDeleteExpense(id) },
            ]);
        },
        [t, handleDeleteExpense],
    );

    const getFrequencyLabel = useCallback(
        (freq: Frequency): string => {
            switch (freq) {
                case "daily":
                    return t("expenses.frequency.daily");
                case "weekly":
                    return t("expenses.frequency.weekly");
                case "monthly":
                    return t("expenses.frequency.monthly");
                case "quarterly":
                    return t("expenses.frequency.quarterly");
                case "halfyearly":
                    return t("expenses.frequency.halfyearly");
                case "yearly":
                    return t("expenses.frequency.yearly");
            }
        },
        [t],
    );

    const scrollToChartItems = (offset: number = 0) => {
        if (Platform.OS === "web") {
            if (listSectionRef.current?.scrollIntoView) {
                listSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        } else if (listSectionRef.current && flatListRef.current) {
            const flatListNativeNode = flatListRef.current.getNativeScrollRef();

            if (flatListNativeNode) {
                listSectionRef.current.measureLayout(
                    flatListNativeNode,
                    (_x: number, y: number) => {
                        flatListRef.current?.scrollToOffset({ offset: Math.max(0, y - offset), animated: true });
                    },
                    (error: any) => {
                        console.warn("measureLayout failed", error);
                    },
                );
            }
        }
    };

    const handleCreate = async () => {
        if (!user) return;
        if (!expenseName.trim() || !expenseAmount.trim()) return;
        const amountInput = Number(expenseAmount);
        if (!Number.isFinite(amountInput)) {
            if (Platform.OS === "web") alert(t("expenses.invalidAmount"));
            else Alert.alert(t("expenses.invalidAmount"));
            return;
        }

        setLoading(true);
        try {
            if (editingId) {
                const { data, error } = await supabase
                    .from("expenses")
                    .update({
                        name: expenseName,
                        amount: amountInput,
                        currency_code: selectedCurrency,
                        frequency,
                        category,
                    })
                    .eq("id", editingId)
                    .eq("user_id", user.id)
                    .select()
                    .single();

                if (error) {
                    console.error("Update error:", error);
                    alert(`Failed to update expense: ${error.message}`);
                    return;
                }

                if (data) {
                    const amount = Number.parseFloat(String(data.amount));
                    setStoredExpenses((prev) =>
                        prev.map((exp) =>
                            exp.id === editingId ?
                                {
                                    id: data.id,
                                    name: data.name,
                                    amount,
                                    currency_code: data.currency_code,
                                    convertedAmount: null,
                                    frequency: data.frequency as Frequency,
                                    category: (data.category as Category) ?? "personal",
                                    yearlyTotal: calculateYearlyTotal(amount, data.frequency as Frequency),
                                    active: data.active ?? true,
                                    created_at: data.created_at,
                                    updated_at: data.updated_at,
                                }
                            :   exp,
                        ),
                    );
                    setExpenseName("");
                    setExpenseAmount("");
                    setExpenseCurrency(null);
                    setFrequency("monthly");
                    setCategory("personal");
                    setEditingId(null);
                    setExpenseSuccess({ action: "updated" });
                }
            } else {
                const { data, error } = await supabase
                    .from("expenses")
                    .insert({
                        user_id: user.id,
                        name: expenseName,
                        amount: amountInput,
                        currency_code: selectedCurrency,
                        frequency,
                        category,
                        active: true,
                    })
                    .select()
                    .single();

                if (error) {
                    console.error("Insert error:", error);
                    alert(`Failed to add expense: ${error.message}`);
                    return;
                }

                if (data) {
                    const amount = Number.parseFloat(String(data.amount));
                    const newExpense: ExpenseItem = {
                        id: data.id,
                        name: data.name,
                        amount,
                        currency_code: data.currency_code,
                        convertedAmount: null,
                        frequency: data.frequency as Frequency,
                        category: (data.category as Category) ?? "personal",
                        yearlyTotal: calculateYearlyTotal(amount, data.frequency as Frequency),
                        active: data.active ?? true,
                        created_at: data.created_at,
                        updated_at: data.updated_at,
                    };
                    setStoredExpenses((prev) => [newExpense, ...prev]);
                    setExpenseName("");
                    setExpenseAmount("");
                    setExpenseCurrency(null);
                    setFrequency("monthly");
                    setCategory("personal");
                    setExpenseSuccess({ action: "added" });
                }
            }
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = () => {
        setExpenseName("");
        setExpenseAmount("");
        setExpenseCurrency(null);
        setFrequency("monthly");
        setCategory("personal");
        setEditingId(null);
    };

    const setSortAndClose = async (opt: SortOption) => {
        setSortOption(opt);
        setSortModalVisible(false);

        try {
            await AsyncStorage.setItem(expenseSortPreferenceKey, opt);
            if (user) {
                const { data } = await supabase.auth.getSession();
                if (data.session) {
                    const { error } = await supabase.auth.updateUser({ data: { expense_sort: opt } });
                    if (error) throw error;
                    await refreshUser();
                }
            }
        } catch (error) {
            console.error("Failed to save expense sort preference:", error);
        }
    };

    useEffect(() => {
        let cancelled = false;

        const loadSortPreference = async () => {
            try {
                if (user) {
                    const { data: authUser } = await supabase.auth.getUser();
                    const cloudSort = authUser.user?.user_metadata?.expense_sort;
                    if (!cancelled && cloudSort && SORT_OPTIONS.some((option) => option.value === cloudSort)) {
                        setSortOption(cloudSort as SortOption);
                        await AsyncStorage.setItem(expenseSortPreferenceKey, cloudSort);
                        return;
                    }
                }

                const savedSort = await AsyncStorage.getItem(expenseSortPreferenceKey);
                if (!cancelled && savedSort && SORT_OPTIONS.some((option) => option.value === savedSort)) {
                    setSortOption(savedSort as SortOption);
                    if (user) {
                        const { data } = await supabase.auth.getSession();
                        if (data.session) {
                            const { error } = await supabase.auth.updateUser({ data: { expense_sort: savedSort } });
                            if (error) throw error;
                        }
                    }
                }
            } catch (error) {
                console.error("Failed to load expense sort preference:", error);
            }
        };

        void loadSortPreference();

        return () => {
            cancelled = true;
        };
    }, [expenseSortPreferenceKey, user]);

    const totalYearlySpend = totals.total;
    const totalMonthlySpend = totalYearlySpend / 12;
    const totalWeeklySpend = totalYearlySpend / 52;
    const totalDailySpend = totalYearlySpend / 365;
    const personalYearlySpend = totals.personal;
    const businessYearlySpend = totals.business;
    const familyYearlySpend = totals.family;
    const investYearlySpend = totals.invest;
    const entertainmentYearlySpend = totals.entertainment;
    const housingYearlySpend = totals.housing;
    const taxesYearlySpend = totals.taxes;
    const travelYearlySpend = totals.travel;
    const petYearlySpend = totals.pet;
    const careYearlySpend = totals.care;
    const healthYearlySpend = totals.health;
    const donationsYearlySpend = totals.donations;

    useEffect(() => {
        if (availableCategories.length > 0 && !expenses.some((e) => e.active && e.category === category)) {
            setCategory(availableCategories[0]);
        }
    }, [availableCategories, expenses]);

    useEffect(() => {
        if (!user) {
            setStoredExpenses([]);
            return;
        }
        const fetchExpenses = async () => {
            setLoading(true);
            try {
                const { data, error } = await supabase
                    .from("expenses")
                    .select("id,name,amount,currency_code,frequency,category,active,created_at,updated_at")
                    .order("created_at", { ascending: false })
                    .eq("user_id", user.id);
                if (!error && data) {
                    const mapped: ExpenseItem[] = data.map((row: any) => {
                        const amount = Number.parseFloat(String(row.amount));
                        return {
                            id: row.id,
                            name: row.name,
                            amount,
                            currency_code: row.currency_code,
                            convertedAmount: null,
                            frequency: row.frequency as Frequency,
                            category: (row.category as Category) ?? "personal",
                            yearlyTotal: calculateYearlyTotal(amount, row.frequency as Frequency),
                            active: row.active ?? true,
                            created_at: row.created_at,
                            updated_at: row.updated_at,
                        };
                    });
                    setStoredExpenses(mapped);
                } else {
                    console.error("Failed to load expenses:", error);
                    if (Platform.OS === "web") alert(`${t("expenses.loadError")} ${error?.message ?? ""}`);
                    else Alert.alert(t("expenses.loadError"), error?.message);
                }
            } finally {
                setLoading(false);
            }
        };
        void fetchExpenses();
    }, [user, t]);

    const Header = (
        <>
            <ThemedView style={styles.fieldset}>
                <ThemedText type="title" style={styles.heading}>
                    {t("expenses.title")}
                </ThemedText>

                <ThemedText style={styles.label}>{t("expenses.label.name")}</ThemedText>
                <TextInput
                    ref={nameInputRef}
                    style={styles.input}
                    placeholder={t("expenses.placeholder.name")}
                    placeholderTextColor={theme.placeholder}
                    value={expenseName}
                    onChangeText={setExpenseName}
                />

                <ThemedText style={styles.label}>{t("expenses.label.amount")}</ThemedText>
                <View style={styles.amountRow}>
                    <TextInput
                        style={[
                            styles.amountInput,
                            Platform.OS === "web" && amountFocused && styles.amountInputFocused,
                        ]}
                        placeholder="0.00"
                        placeholderTextColor={theme.placeholder}
                        value={expenseAmount}
                        onChangeText={(text) => setExpenseAmount(formatDecimalSeparator(text))}
                        onFocus={() => setAmountFocused(true)}
                        onBlur={() => setAmountFocused(false)}
                        keyboardType="decimal-pad"
                    />
                    <Pressable
                        style={styles.currencyButton}
                        onPress={() => setCurrencyModalVisible(true)}
                        accessibilityRole="button"
                        accessibilityLabel={t("expenses.selectCurrency")}
                    >
                        <ThemedText style={styles.currencyText}>
                            {selectedSymbol} ({selectedCurrency})
                        </ThemedText>
                        <Ionicons name="chevron-down" size={16} color={theme.inputText} />
                    </Pressable>
                </View>
                <CurrencyPickerModal
                    visible={currencyModalVisible}
                    onClose={() => setCurrencyModalVisible(false)}
                    currentSymbol={selectedSymbol}
                    onSelect={(currency) => setExpenseCurrency(currency.code)}
                    theme={theme}
                />
                {(showPreviewAmount || showExchangeRate) && (
                    <View style={styles.previewAmount}>
                        {showPreviewAmount && (
                            <ThemedText type="bold">≈ {formatCurrency(previewAmount, currencySymbol)}</ThemedText>
                        )}
                        {showExchangeRate && (
                            <ThemedText type="alt" style={{ color: ratesError ? redColor : mediumGreyColor }}>
                                {rates ?
                                    `[${t(ratesError ? "expenses.rateStale" : "expenses.rateDate", { date: formatExchangeRateDate(rates.date).replaceAll("-", "'") })}]`
                                : ratesError ?
                                    `[${t("expenses.rateUnavailable")}]`
                                :   `[${t("expenses.rateLoading")}]`}
                            </ThemedText>
                        )}
                    </View>
                )}
                <ThemedText style={styles.label}>{t("expenses.label.category")}</ThemedText>
                <View style={styles.categoryGroup}>
                    <Pressable
                        style={[styles.categoryOption, category === "personal" && styles.categoryActive]}
                        onPress={() => setCategory("personal")}
                        accessibilityRole="radio"
                        accessibilityState={{
                            selected: category === "personal",
                        }}
                    >
                        <ThemedText>{t("expenses.category.personal")}</ThemedText>
                    </Pressable>
                    <Pressable
                        style={[styles.categoryOption, category === "business" && styles.categoryActive]}
                        onPress={() => setCategory("business")}
                        accessibilityRole="radio"
                        accessibilityState={{
                            selected: category === "business",
                        }}
                    >
                        <ThemedText>{t("expenses.category.business")}</ThemedText>
                    </Pressable>
                    <Pressable
                        style={[styles.categoryOption, category === "family" && styles.categoryActive]}
                        onPress={() => setCategory("family")}
                        accessibilityRole="radio"
                        accessibilityState={{
                            selected: category === "family",
                        }}
                    >
                        <ThemedText>{t("expenses.category.family")}</ThemedText>
                    </Pressable>
                    <Pressable
                        style={[styles.categoryOption, category === "invest" && styles.categoryActive]}
                        onPress={() => setCategory("invest")}
                        accessibilityRole="radio"
                        accessibilityState={{
                            selected: category === "invest",
                        }}
                    >
                        <ThemedText>{t("expenses.category.invest")}</ThemedText>
                    </Pressable>
                    <Pressable
                        style={[styles.categoryOption, category === "entertainment" && styles.categoryActive]}
                        onPress={() => setCategory("entertainment")}
                        accessibilityRole="radio"
                        accessibilityState={{
                            selected: category === "entertainment",
                        }}
                    >
                        <ThemedText>{t("expenses.category.entertainment")}</ThemedText>
                    </Pressable>
                    <Pressable
                        style={[styles.categoryOption, category === "housing" && styles.categoryActive]}
                        onPress={() => setCategory("housing")}
                        accessibilityRole="radio"
                        accessibilityState={{
                            selected: category === "housing",
                        }}
                    >
                        <ThemedText>{t("expenses.category.housing")}</ThemedText>
                    </Pressable>
                    <Pressable
                        style={[styles.categoryOption, category === "taxes" && styles.categoryActive]}
                        onPress={() => setCategory("taxes")}
                        accessibilityRole="radio"
                        accessibilityState={{
                            selected: category === "taxes",
                        }}
                    >
                        <ThemedText>{t("expenses.category.taxes")}</ThemedText>
                    </Pressable>
                    <Pressable
                        style={[styles.categoryOption, category === "travel" && styles.categoryActive]}
                        onPress={() => setCategory("travel")}
                        accessibilityRole="radio"
                        accessibilityState={{
                            selected: category === "travel",
                        }}
                    >
                        <ThemedText>{t("expenses.category.travel")}</ThemedText>
                    </Pressable>
                    <Pressable
                        style={[styles.categoryOption, category === "pet" && styles.categoryActive]}
                        onPress={() => setCategory("pet")}
                        accessibilityRole="radio"
                        accessibilityState={{
                            selected: category === "pet",
                        }}
                    >
                        <ThemedText>{t("expenses.category.pet")}</ThemedText>
                    </Pressable>
                    <Pressable
                        style={[styles.categoryOption, category === "care" && styles.categoryActive]}
                        onPress={() => setCategory("care")}
                        accessibilityRole="radio"
                        accessibilityState={{
                            selected: category === "care",
                        }}
                    >
                        <ThemedText>{t("expenses.category.care")}</ThemedText>
                    </Pressable>
                    <Pressable
                        style={[styles.categoryOption, category === "health" && styles.categoryActive]}
                        onPress={() => setCategory("health")}
                        accessibilityRole="radio"
                        accessibilityState={{
                            selected: category === "health",
                        }}
                    >
                        <ThemedText>{t("expenses.category.health")}</ThemedText>
                    </Pressable>
                    <Pressable
                        style={[styles.categoryOption, category === "donations" && styles.categoryActive]}
                        onPress={() => setCategory("donations")}
                        accessibilityRole="radio"
                        accessibilityState={{
                            selected: category === "donations",
                        }}
                    >
                        <ThemedText>{t("expenses.category.donations")}</ThemedText>
                    </Pressable>
                </View>

                <ThemedText style={styles.label}>{t("expenses.label.frequency")}</ThemedText>
                <View style={[styles.select]}>
                    <Picker
                        selectedValue={frequency}
                        onValueChange={(itemValue) => setFrequency(itemValue as Frequency)}
                        style={
                            Platform.OS === "android" ?
                                styles.selectInputAndroid
                            :   [
                                    styles.selectInput,
                                    Platform.OS === "web" ?
                                        ([
                                            {
                                                appearance: "none",
                                                WebkitAppearance: "none",
                                                MozAppearance: "none",
                                            } as any,
                                        ] as any)
                                    :   null,
                                ]
                        }
                        dropdownIconColor={Platform.OS === "android" ? theme.inputText : undefined}
                        itemStyle={styles.selectOption}
                    >
                        <Picker.Item label={t("expenses.frequency.daily")} value="daily" />
                        <Picker.Item label={t("expenses.frequency.weekly")} value="weekly" />
                        <Picker.Item label={t("expenses.frequency.monthly")} value="monthly" />
                        <Picker.Item label={t("expenses.frequency.quarterly")} value="quarterly" />
                        <Picker.Item label={t("expenses.frequency.halfyearly")} value="halfyearly" />
                        <Picker.Item label={t("expenses.frequency.yearly")} value="yearly" />
                    </Picker>
                    {Platform.OS === "web" && (
                        <Ionicons name="chevron-down" size={18} color={theme.inputText} style={styles.selectIcon} />
                    )}
                </View>

                <View style={styles.buttons}>
                    <Pressable
                        style={[styles.button, !editingId && expenseSuccess ? styles.buttonSuccess : baseGreen]}
                        onPress={handleCreate}
                        disabled={!editingId && !!expenseSuccess}
                        accessibilityState={{ disabled: !editingId && !!expenseSuccess }}
                    >
                        <ThemedText
                            style={[styles.buttonText, !editingId && expenseSuccess && styles.buttonSuccessText]}
                        >
                            {(() => {
                                if (editingId) return t("expenses.button.updateExpense");
                                if (expenseSuccess?.action === "added") return t("expenses.button.expenseAdded");
                                if (expenseSuccess?.action === "updated") return t("expenses.button.expenseUpdated");
                                return t("expenses.button.addExpense");
                            })()}
                        </ThemedText>
                    </Pressable>
                    {editingId !== null && (
                        <Pressable style={[styles.button, { ...baseRed }]} onPress={handleCancel}>
                            <ThemedText style={styles.buttonText}>{t("common.cancel")}</ThemedText>
                        </Pressable>
                    )}
                </View>
            </ThemedView>

            {expenses.length > 0 && (
                <>
                    <View style={styles.expenseHeader}>
                        <View style={styles.expenseTitle}>
                            <ThemedText type="subtitle">{t("expenses.yourExpenses")}</ThemedText>
                            <ThemedText style={styles.expenseNumber}>({sortedExpenses.length})</ThemedText>
                        </View>
                        <View style={styles.modalButtons}>
                            <Pressable
                                style={styles.modalTrigger}
                                onPress={() => setFrequencyModalVisible(true)}
                                accessibilityRole="button"
                                accessibilityLabel="Open frequency filter"
                            >
                                <Ionicons name="repeat" size={16} color={theme.label} />
                                <ThemedText style={styles.modalTriggerText}>
                                    {frequencyFilter ?
                                        t(`expenses.frequency.${frequencyFilter}`)
                                    :   t("filtering.filterBy")}
                                </ThemedText>
                            </Pressable>
                            <Pressable
                                style={styles.modalTrigger}
                                onPress={() => setSortModalVisible(true)}
                                accessibilityRole="button"
                                accessibilityLabel="Open sort options"
                            >
                                {currentSort &&
                                    (currentSort.iconSet === "material" ?
                                        <MaterialCommunityIcons name={currentSort.icon} size={18} color={theme.label} />
                                    :   <Ionicons name={currentSort.icon} size={16} color={theme.label} />)}
                                {screenWidth > 568 && (
                                    <ThemedText style={styles.modalTriggerText}>{sortLabelMap[sortOption]}</ThemedText>
                                )}
                            </Pressable>
                        </View>
                    </View>
                    <View ref={searchBarRef} collapsable={false} style={styles.expenseSearch}>
                        <TextInput
                            style={[styles.input, styles.searchInput]}
                            placeholder={t("expenses.placeholder.search")}
                            placeholderTextColor={theme.placeholder}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            returnKeyType="search"
                            onFocus={() => {
                                if (!flatListRef.current || !searchBarRef.current) return;

                                requestAnimationFrame(() => {
                                    const scrollView = flatListRef?.current?.getNativeScrollRef?.();

                                    if (!scrollView) return;

                                    searchBarRef?.current?.measureLayout(
                                        scrollView as any,
                                        (_x, y) => {
                                            flatListRef.current?.scrollToOffset({
                                                offset: Math.max(0, y - 72),
                                                animated: true,
                                            });
                                        },
                                        () => console.warn("measureLayout failed"),
                                    );
                                });
                            }}
                        />
                        {searchQuery.trim().length > 0 ?
                            <Ionicons
                                name="close"
                                size={20}
                                color={theme.placeholder}
                                style={styles.searchIcon}
                                onPress={() => setSearchQuery("")}
                            />
                        :   <Ionicons name="search" size={20} color={theme.placeholder} style={styles.searchIcon} />}
                    </View>
                    <FilterFrequencyModal
                        visible={frequencyModalVisible}
                        frequencies={availableFrequencies}
                        selected={frequencyFilter}
                        onSelect={(freq) => {
                            setFrequencyFilter(freq);
                            setFrequencyModalVisible(false);
                        }}
                        onClose={() => setFrequencyModalVisible(false)}
                        theme={theme}
                    />
                    <SortExpensesModal
                        visible={sortModalVisible}
                        sortOption={sortOption}
                        onSelect={setSortAndClose}
                        onClose={() => setSortModalVisible(false)}
                        theme={theme}
                    />
                </>
            )}
        </>
    );

    const Footer = (
        <>
            {expenses.length > 0 && totalsAvailable && (
                <>
                    <ThemedView style={[styles.totalSection]}>
                        <ThemedText type="subtitle" style={styles.totalTitle}>
                            {t("expenses.yearlySpend")}
                        </ThemedText>
                        <ThemedText style={[styles.totalAmount, { fontSize: 32, marginBottom: 24 }]}>
                            {formatCurrency(totalYearlySpend, currencySymbol)}
                        </ThemedText>

                        {personalYearlySpend > 0 && (
                            <ThemedText style={styles.totalContent}>
                                <View
                                    style={[
                                        styles.totalDots,
                                        {
                                            backgroundColor: personalColor,
                                        },
                                    ]}
                                />{" "}
                                <ThemedText style={styles.totalLabel}> {t("expenses.category.personal")}:</ThemedText>{" "}
                                <ThemedText style={styles.totalInline}>
                                    <ThemedText style={styles.totalInlineYearly}>
                                        {formatCurrency(personalYearlySpend, currencySymbol)}
                                    </ThemedText>{" "}
                                    <ThemedText style={styles.totalInlineMonthly}>
                                        {formatCurrency(personalYearlySpend / 12, currencySymbol)}
                                    </ThemedText>
                                </ThemedText>
                            </ThemedText>
                        )}

                        {businessYearlySpend > 0 && (
                            <ThemedText style={styles.totalContent}>
                                <View
                                    style={[
                                        styles.totalDots,
                                        {
                                            backgroundColor: businessColor,
                                        },
                                    ]}
                                />{" "}
                                <ThemedText style={styles.totalLabel}> {t("expenses.category.business")}:</ThemedText>{" "}
                                <ThemedText style={styles.totalInline}>
                                    <ThemedText style={styles.totalInlineYearly}>
                                        {formatCurrency(businessYearlySpend, currencySymbol)}
                                    </ThemedText>{" "}
                                    <ThemedText style={styles.totalInlineMonthly}>
                                        {formatCurrency(businessYearlySpend / 12, currencySymbol)}
                                    </ThemedText>
                                </ThemedText>
                            </ThemedText>
                        )}

                        {familyYearlySpend > 0 && (
                            <ThemedText style={styles.totalContent}>
                                <View
                                    style={[
                                        styles.totalDots,
                                        {
                                            backgroundColor: familyColor,
                                        },
                                    ]}
                                />{" "}
                                <ThemedText style={styles.totalLabel}> {t("expenses.category.family")}:</ThemedText>{" "}
                                <ThemedText style={styles.totalInline}>
                                    <ThemedText style={styles.totalInlineYearly}>
                                        {formatCurrency(familyYearlySpend, currencySymbol)}
                                    </ThemedText>{" "}
                                    <ThemedText style={styles.totalInlineMonthly}>
                                        {formatCurrency(familyYearlySpend / 12, currencySymbol)}
                                    </ThemedText>
                                </ThemedText>
                            </ThemedText>
                        )}

                        {investYearlySpend > 0 && (
                            <ThemedText style={styles.totalContent}>
                                <View
                                    style={[
                                        styles.totalDots,
                                        {
                                            backgroundColor: investColor,
                                        },
                                    ]}
                                />{" "}
                                <ThemedText style={styles.totalLabel}> {t("expenses.category.invest")}:</ThemedText>{" "}
                                <ThemedText style={styles.totalInline}>
                                    <ThemedText style={styles.totalInlineYearly}>
                                        {formatCurrency(investYearlySpend, currencySymbol)}
                                    </ThemedText>{" "}
                                    <ThemedText style={styles.totalInlineMonthly}>
                                        {formatCurrency(investYearlySpend / 12, currencySymbol)}
                                    </ThemedText>
                                </ThemedText>
                            </ThemedText>
                        )}

                        {entertainmentYearlySpend > 0 && (
                            <ThemedText style={styles.totalContent}>
                                <View
                                    style={[
                                        styles.totalDots,
                                        {
                                            backgroundColor: entertainmentColor,
                                        },
                                    ]}
                                />{" "}
                                <ThemedText style={styles.totalLabel}>
                                    {" "}
                                    {t("expenses.category.entertainment")}:{" "}
                                </ThemedText>{" "}
                                <ThemedText style={styles.totalInline}>
                                    <ThemedText style={styles.totalInlineYearly}>
                                        {formatCurrency(entertainmentYearlySpend, currencySymbol)}
                                    </ThemedText>{" "}
                                    <ThemedText style={styles.totalInlineMonthly}>
                                        {formatCurrency(entertainmentYearlySpend / 12, currencySymbol)}
                                    </ThemedText>
                                </ThemedText>
                            </ThemedText>
                        )}

                        {housingYearlySpend > 0 && (
                            <ThemedText style={styles.totalContent}>
                                <View
                                    style={[
                                        styles.totalDots,
                                        {
                                            backgroundColor: housingColor,
                                        },
                                    ]}
                                />{" "}
                                <ThemedText style={styles.totalLabel}> {t("expenses.category.housing")}:</ThemedText>{" "}
                                <ThemedText style={styles.totalInline}>
                                    <ThemedText style={styles.totalInlineYearly}>
                                        {formatCurrency(housingYearlySpend, currencySymbol)}
                                    </ThemedText>{" "}
                                    <ThemedText style={styles.totalInlineMonthly}>
                                        {formatCurrency(housingYearlySpend / 12, currencySymbol)}
                                    </ThemedText>
                                </ThemedText>
                            </ThemedText>
                        )}

                        {taxesYearlySpend > 0 && (
                            <ThemedText style={styles.totalContent}>
                                <View
                                    style={[
                                        styles.totalDots,
                                        {
                                            backgroundColor: taxesColor,
                                        },
                                    ]}
                                />{" "}
                                <ThemedText style={styles.totalLabel}> {t("expenses.category.taxes")}:</ThemedText>{" "}
                                <ThemedText style={styles.totalInline}>
                                    <ThemedText style={styles.totalInlineYearly}>
                                        {formatCurrency(taxesYearlySpend, currencySymbol)}
                                    </ThemedText>{" "}
                                    <ThemedText style={styles.totalInlineMonthly}>
                                        {formatCurrency(taxesYearlySpend / 12, currencySymbol)}
                                    </ThemedText>
                                </ThemedText>
                            </ThemedText>
                        )}

                        {travelYearlySpend > 0 && (
                            <ThemedText style={styles.totalContent}>
                                <View
                                    style={[
                                        styles.totalDots,
                                        {
                                            backgroundColor: travelColor,
                                        },
                                    ]}
                                />{" "}
                                <ThemedText style={styles.totalLabel}> {t("expenses.category.travel")}:</ThemedText>{" "}
                                <ThemedText style={styles.totalInline}>
                                    <ThemedText style={styles.totalInlineYearly}>
                                        {formatCurrency(travelYearlySpend, currencySymbol)}
                                    </ThemedText>{" "}
                                    <ThemedText style={styles.totalInlineMonthly}>
                                        {formatCurrency(travelYearlySpend / 12, currencySymbol)}
                                    </ThemedText>
                                </ThemedText>
                            </ThemedText>
                        )}

                        {petYearlySpend > 0 && (
                            <ThemedText style={styles.totalContent}>
                                <View
                                    style={[
                                        styles.totalDots,
                                        {
                                            backgroundColor: petColor,
                                        },
                                    ]}
                                />{" "}
                                <ThemedText style={styles.totalLabel}> {t("expenses.category.pet")}:</ThemedText>{" "}
                                <ThemedText style={styles.totalInline}>
                                    <ThemedText style={styles.totalInlineYearly}>
                                        {formatCurrency(petYearlySpend, currencySymbol)}
                                    </ThemedText>{" "}
                                    <ThemedText style={styles.totalInlineMonthly}>
                                        {formatCurrency(petYearlySpend / 12, currencySymbol)}
                                    </ThemedText>
                                </ThemedText>
                            </ThemedText>
                        )}

                        {careYearlySpend > 0 && (
                            <ThemedText style={styles.totalContent}>
                                <View
                                    style={[
                                        styles.totalDots,
                                        {
                                            backgroundColor: careColor,
                                        },
                                    ]}
                                />{" "}
                                <ThemedText style={styles.totalLabel}> {t("expenses.category.care")}:</ThemedText>{" "}
                                <ThemedText style={styles.totalInline}>
                                    <ThemedText style={styles.totalInlineYearly}>
                                        {formatCurrency(careYearlySpend, currencySymbol)}
                                    </ThemedText>{" "}
                                    <ThemedText style={styles.totalInlineMonthly}>
                                        {formatCurrency(careYearlySpend / 12, currencySymbol)}
                                    </ThemedText>
                                </ThemedText>
                            </ThemedText>
                        )}

                        {healthYearlySpend > 0 && (
                            <ThemedText style={styles.totalContent}>
                                <View
                                    style={[
                                        styles.totalDots,
                                        {
                                            backgroundColor: healthColor,
                                        },
                                    ]}
                                />{" "}
                                <ThemedText style={styles.totalLabel}> {t("expenses.category.health")}:</ThemedText>{" "}
                                <ThemedText style={styles.totalInline}>
                                    <ThemedText style={styles.totalInlineYearly}>
                                        {formatCurrency(healthYearlySpend, currencySymbol)}
                                    </ThemedText>{" "}
                                    <ThemedText style={styles.totalInlineMonthly}>
                                        {formatCurrency(healthYearlySpend / 12, currencySymbol)}
                                    </ThemedText>
                                </ThemedText>
                            </ThemedText>
                        )}

                        {donationsYearlySpend > 0 && (
                            <ThemedText style={styles.totalContent}>
                                <View
                                    style={[
                                        styles.totalDots,
                                        {
                                            backgroundColor: donationsColor,
                                        },
                                    ]}
                                />{" "}
                                <ThemedText style={styles.totalLabel}> {t("expenses.category.donations")}:</ThemedText>{" "}
                                <ThemedText style={styles.totalInline}>
                                    <ThemedText style={styles.totalInlineYearly}>
                                        {formatCurrency(donationsYearlySpend, currencySymbol)}
                                    </ThemedText>{" "}
                                    <ThemedText style={styles.totalInlineMonthly}>
                                        {formatCurrency(donationsYearlySpend / 12, currencySymbol)}
                                    </ThemedText>
                                </ThemedText>
                            </ThemedText>
                        )}
                    </ThemedView>

                    <View style={styles.totalDetails}>
                        <ThemedView style={[styles.totalSection, styles.totalPeriod]}>
                            <ThemedText type="defaultSemiBold" style={styles.totalTitle}>
                                {t("expenses.monthlySpend")}
                            </ThemedText>
                            <ThemedText style={[styles.totalAmount, { fontSize: 28 }]}>
                                {formatCurrency(totalMonthlySpend, currencySymbol)}
                            </ThemedText>
                        </ThemedView>

                        <ThemedView style={[styles.totalSection, styles.totalPeriod]}>
                            <ThemedText type="defaultSemiBold" style={styles.totalTitle}>
                                {t("expenses.weeklySpend")}
                            </ThemedText>
                            <ThemedText style={[styles.totalAmount, { fontSize: 28 }]}>
                                {formatCurrency(totalWeeklySpend, currencySymbol)}
                            </ThemedText>
                        </ThemedView>

                        <ThemedView style={[styles.totalSection, styles.totalPeriod]}>
                            <ThemedText type="defaultSemiBold" style={styles.totalTitle}>
                                {t("expenses.dailySpend")}
                            </ThemedText>
                            <ThemedText style={[styles.totalAmount, { fontSize: 28 }]}>
                                {formatCurrency(totalDailySpend, currencySymbol)}
                            </ThemedText>
                        </ThemedView>
                    </View>

                    <View style={styles.chartContainer}>
                        <ExpensesPie
                            expenses={expenses}
                            selectedCategory={category}
                            onCategorySelect={(cat) => {
                                setCategory(cat);
                                scrollToChartItems();
                            }}
                            theme={theme}
                        />
                        <View style={styles.chartStats}>
                            <View style={styles.chartButtons}>
                                {availableCategories.map((cat) => {
                                    let btnBgColor = theme.inputBackground;
                                    let btnBorderColor = theme.inputBorder;
                                    let dotColor = slateColor;
                                    let percent = 0;

                                    switch (cat) {
                                        case "personal":
                                            dotColor = personalColor;
                                            percent =
                                                totalYearlySpend > 0 ?
                                                    (personalYearlySpend / totalYearlySpend) * 100
                                                :   0;
                                            break;
                                        case "business":
                                            dotColor = businessColor;
                                            percent =
                                                totalYearlySpend > 0 ?
                                                    (businessYearlySpend / totalYearlySpend) * 100
                                                :   0;
                                            break;
                                        case "family":
                                            dotColor = familyColor;
                                            percent =
                                                totalYearlySpend > 0 ? (familyYearlySpend / totalYearlySpend) * 100 : 0;
                                            break;
                                        case "invest":
                                            dotColor = investColor;
                                            percent =
                                                totalYearlySpend > 0 ? (investYearlySpend / totalYearlySpend) * 100 : 0;
                                            break;
                                        case "entertainment":
                                            dotColor = entertainmentColor;
                                            percent =
                                                totalYearlySpend > 0 ?
                                                    (entertainmentYearlySpend / totalYearlySpend) * 100
                                                :   0;
                                            break;
                                        case "housing":
                                            dotColor = housingColor;
                                            percent =
                                                totalYearlySpend > 0 ?
                                                    (housingYearlySpend / totalYearlySpend) * 100
                                                :   0;
                                            break;
                                        case "taxes":
                                            dotColor = taxesColor;
                                            percent =
                                                totalYearlySpend > 0 ? (taxesYearlySpend / totalYearlySpend) * 100 : 0;
                                            break;
                                        case "travel":
                                            dotColor = travelColor;
                                            percent =
                                                totalYearlySpend > 0 ? (travelYearlySpend / totalYearlySpend) * 100 : 0;
                                            break;
                                        case "pet":
                                            dotColor = petColor;
                                            percent =
                                                totalYearlySpend > 0 ? (petYearlySpend / totalYearlySpend) * 100 : 0;
                                            break;
                                        case "care":
                                            dotColor = careColor;
                                            percent =
                                                totalYearlySpend > 0 ? (careYearlySpend / totalYearlySpend) * 100 : 0;
                                            break;
                                        case "health":
                                            dotColor = healthColor;
                                            percent =
                                                totalYearlySpend > 0 ? (healthYearlySpend / totalYearlySpend) * 100 : 0;
                                            break;
                                        case "donations":
                                            dotColor = donationsColor;
                                            percent =
                                                totalYearlySpend > 0 ?
                                                    (donationsYearlySpend / totalYearlySpend) * 100
                                                :   0;
                                            break;
                                    }

                                    if (percent === 0) return null;

                                    if (category === cat) {
                                        btnBgColor = dotColor + "50";
                                        btnBorderColor = dotColor;
                                    }

                                    return (
                                        <Pressable
                                            key={cat}
                                            onPress={() => {
                                                setCategory(cat);
                                                scrollToChartItems();
                                            }}
                                            style={[
                                                styles.chartButton,
                                                {
                                                    backgroundColor: btnBgColor,
                                                    borderColor: btnBorderColor,
                                                },
                                            ]}
                                        >
                                            <View
                                                style={[
                                                    styles.chartButtonDot,
                                                    {
                                                        backgroundColor: dotColor,
                                                    },
                                                ]}
                                            />
                                            <ThemedText style={styles.chartButtonText}>
                                                {t(`expenses.category.${cat}`)}
                                            </ThemedText>
                                            <ThemedText style={[styles.chartButtonText, styles.chartButtonLabel]}>
                                                {percent.toFixed(1)}%
                                            </ThemedText>
                                        </Pressable>
                                    );
                                })}
                            </View>

                            <View style={styles.chartItems} ref={listSectionRef} collapsable={false}>
                                {expenses.filter((e) => e.active && e.category === category).length === 0 ?
                                    <ThemedText>{t("expenses.noExpensesInPie")}</ThemedText>
                                :   expenses
                                        .filter((e) => e.active && e.category === category)
                                        .map((e) => ({
                                            ...e,
                                            percent:
                                                (e.yearlyTotal /
                                                    (expenses
                                                        .filter((x) => x.active)
                                                        .reduce((sum, x) => sum + x.yearlyTotal, 0) || 1)) *
                                                100,
                                        }))
                                        .sort((a, b) => b.percent - a.percent)
                                        .map((e) => (
                                            <ThemedText key={e.id} style={styles.chartItem}>
                                                <ThemedText style={styles.chartItemText}>{e.name} </ThemedText>
                                                <ThemedText style={styles.chartItemLabel}>
                                                    - {e.percent.toFixed(1)}%
                                                </ThemedText>
                                            </ThemedText>
                                        ))
                                }
                            </View>
                        </View>
                    </View>
                </>
            )}
        </>
    );

    const renderItem = useCallback(
        (props: { item: ExpenseItem }) => (
            <ExpenseItem
                expense={props.item}
                currencySymbol={currencySymbol}
                currencyCode={currencyCode}
                onToggleActive={handleToggleActive}
                onEdit={handleEdit}
                onDelete={confirmDelete}
                frequencyLabel={getFrequencyLabel(props.item.frequency)}
                categoryLabelMap={categoryLabelMap}
                styles={styles}
                t={t}
            />
        ),
        [
            currencySymbol,
            currencyCode,
            handleToggleActive,
            handleEdit,
            confirmDelete,
            getFrequencyLabel,
            categoryLabelMap,
            t,
            styles,
        ],
    );

    return (
        <AuthGate>
            <FlatList
                data={sortedExpenses}
                ref={flatListRef}
                keyExtractor={(expense) => expense.id}
                contentContainerStyle={sortedExpenses.length > 0 ? { backgroundColor: theme.background } : undefined}
                ListHeaderComponent={Header}
                ListFooterComponent={Footer}
                ListFooterComponentStyle={{ backgroundColor: theme.main }}
                renderItem={renderItem}
                ListEmptyComponent={
                    loading ?
                        <ThemedView style={styles.emptyState}>
                            <ThemedText style={styles.emptyStateText}>
                                <Ionicons name="time-outline" size={24} color={theme.inputText} />
                            </ThemedText>
                        </ThemedView>
                    :   <ThemedView style={styles.emptyState}>
                            <ThemedText style={styles.emptyStateText}>
                                {searchQuery.trim().length > 0 ?
                                    t("expenses.noSearchResults")
                                :   t("expenses.addFirstExpense")}
                            </ThemedText>
                        </ThemedView>
                }
            />
        </AuthGate>
    );
}
