import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { useAuth } from "@/hooks/use-auth";
import { useAvailableCurrencies } from "@/hooks/use-currency";

import { supabase } from "@/utils/supabase";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";

import { linkColor, whiteColor } from "@/constants/theme";
import {
    baseBold,
    baseCorner,
    baseFlex,
    baseHorizontal,
    baseLarge,
    baseMini,
    baseSemiBold,
    baseTitle,
    baseVertical,
} from "@/styles/base";

export function CurrencyPickerModal({
    visible,
    onClose,
    currentSymbol,
    theme,
    onSelect,
}: Readonly<CurrencyPickerModalProps>) {
    const { t } = useTranslation();
    const { refreshUser } = useAuth();
    const availableCurrencies = useAvailableCurrencies();

    const [saving, setSaving] = useState(false);

    const handleSelect = async (currency: CurrencyItem) => {
        if (onSelect) {
            onSelect(currency);
            onClose();
            return;
        }
        setSaving(true);
        try {
            const { error } = await supabase.auth.updateUser({
                data: {
                    currency_symbol: currency.symbol,
                    currency_code: currency.code,
                },
            });

            if (error) {
                Alert.alert("Error", `Failed to update currency: ${error.message}`);
                return;
            }

            await refreshUser();
            onClose();
        } catch (e) {
            console.error("Currency update error:", e);
            const msg = e instanceof Error ? e.message : "An unexpected error occurred.";
            Alert.alert("Error", msg);
        } finally {
            setSaving(false);
        }
    };

    const styles = useMemo(
        () =>
            StyleSheet.create({
                container: {
                    flex: 1,
                    paddingTop: 60,
                },
                header: {
                    ...baseFlex("space-between", "center"),
                    paddingHorizontal: 20,
                    paddingBottom: 32,
                },
                list: {
                    flex: 1,
                    paddingTop: 8,
                    paddingHorizontal: 20,
                },
                currencyItem: {
                    ...baseFlex("space-between", "center"),
                    ...baseCorner,
                    ...baseHorizontal,
                    ...baseVertical,
                    marginBottom: 8,
                },
                currencyItemSelected: {
                    backgroundColor: linkColor,
                },
                currencyInfo: {
                    ...baseFlex("space-between", "center"),
                    gap: 16,
                },
                currencySymbol: {
                    ...baseTitle,
                    width: 40,
                    height: 40,
                },
                currencyName: {
                    ...baseSemiBold,
                },
                currencyCode: {
                    ...baseMini,
                    opacity: 0.7,
                    marginTop: 2,
                },
                checkmark: {
                    ...baseLarge,
                    ...baseBold,
                    color: whiteColor,
                },
                selectedText: {
                    color: whiteColor,
                },
            }),
        [theme],
    );

    return (
        <Modal visible={visible} animationType="fade" presentationStyle="pageSheet" onRequestClose={onClose}>
            <ThemedView style={styles.container}>
                <ThemedView style={styles.header}>
                    <ThemedText type="title">{t("currency.selectCurrency")}</ThemedText>
                    <Pressable onPress={onClose} disabled={saving}>
                        <ThemedText type="danger">{t("currency.close")}</ThemedText>
                    </Pressable>
                </ThemedView>

                <ScrollView style={styles.list}>
                    {availableCurrencies.map((currency) => {
                        const isSelected = currency.symbol === currentSymbol;
                        return (
                            <Pressable
                                key={currency.code}
                                style={[styles.currencyItem, isSelected && styles.currencyItemSelected]}
                                onPress={() => handleSelect(currency)}
                                disabled={saving}
                            >
                                <View style={styles.currencyInfo}>
                                    <ThemedText style={[styles.currencySymbol, isSelected && styles.selectedText]}>
                                        {currency.symbol}
                                    </ThemedText>
                                    <View>
                                        <ThemedText style={[styles.currencyName, isSelected && styles.selectedText]}>
                                            {currency.name}
                                        </ThemedText>
                                        <ThemedText style={[styles.currencyCode, isSelected && styles.selectedText]}>
                                            {currency.code}
                                        </ThemedText>
                                    </View>
                                </View>
                                {isSelected && <ThemedText style={styles.checkmark}>✓</ThemedText>}
                            </Pressable>
                        );
                    })}
                </ScrollView>
            </ThemedView>
        </Modal>
    );
}
