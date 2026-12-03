import { Platform, StyleSheet } from "react-native";

import {
    businessColor,
    careColor,
    donationsColor,
    entertainmentColor,
    familyColor,
    greenColor,
    healthColor,
    housingColor,
    investColor,
    linkColor,
    mediumGreyColor,
    personalColor,
    petColor,
    slateColor,
    taxesColor,
    travelColor,
    whiteColor,
} from "@/constants/theme";
import {
    baseBlank,
    baseBold,
    baseBorder,
    baseButton,
    baseButtonText,
    baseCard,
    baseCenter,
    baseCorner,
    baseEmpty,
    baseEmptyText,
    baseFamily,
    baseFieldset,
    baseFlex,
    baseGap,
    baseHeight,
    baseHorizontal,
    baseIcon,
    baseIcons,
    baseInput,
    baseLabel,
    baseMedium,
    baseMini,
    baseOpacity,
    basePadding,
    baseRadius,
    baseSelect,
    baseSemiBold,
    baseSeparation,
    baseSize,
    baseSmall,
    baseSpace,
} from "@/styles/base";

export const getExpensesStyles = (theme: any) =>
    StyleSheet.create({
        fieldset: {
            ...baseFieldset,
        },
        heading: {
            marginBottom: 16,
        },
        label: {
            ...baseLabel(theme),
        },
        input: {
            ...baseInput(theme),
            ...basePadding,
        },
        amountRow: {
            ...baseFlex("flex-start", "center"),
            ...baseInput(theme),
        },
        amountInput: {
            ...baseSize,
            ...basePadding,
            flex: 1,
            color: theme.inputText,
        },
        currencyButton: {
            ...baseFlex("center", "center"),
            gap: 6,
            borderLeftWidth: StyleSheet.hairlineWidth,
            borderLeftColor: theme.inputBorder,
            paddingHorizontal: 12,
            minHeight: 44,
        },
        currencyText: {
            ...baseSmall,
        },
        previewAmountWrapper: {
            ...baseFlex("flex-start", "center"),
            ...baseSpace,
            flexWrap: "wrap",
        },
        previewAmount: {
            paddingLeft: 2,
        },
        categoryGroup: {
            ...baseFlex("center"),
            ...baseGap,
            flexWrap: "wrap",
        },
        categoryOption: {
            ...baseFlex("center", "center"),
            ...baseInput(theme),
            flex: 1,
            minWidth: 150,
        },
        categoryActive: {
            borderColor: linkColor,
            backgroundColor: theme.selectedTab,
        },
        select: {
            ...baseInput(theme),
            ...baseSelect,
        },
        selectInput: {
            ...baseInput(theme),
            ...baseFamily,
            borderWidth: 0,
            color: theme.inputText,
            height: Platform.select({
                ios: 216,
                default: 44,
            }),
            paddingHorizontal: Platform.select({
                ios: 0,
                default: 12,
            }),
            paddingVertical: Platform.select({
                ios: 0,
                default: 10,
            }),
        },
        selectInputAndroid: { height: 56, color: theme.inputText },
        selectOption: {
            ...baseSize,
            color: theme.inputText,
        },
        selectIcon: {
            position: "absolute",
            right: 12,
            top: "50%",
            marginTop: -9,
            pointerEvents: "none",
        },
        buttons: {
            ...baseFlex("center"),
            ...baseGap,
            marginTop: 8,
        },
        button: {
            ...baseButton(),
        },
        buttonSuccess: {
            backgroundColor: whiteColor,
            borderColor: greenColor,
        },
        buttonText: {
            ...baseButtonText,
        },
        buttonSuccessText: {
            color: greenColor,
        },
        expenseHeader: {
            ...baseFlex("space-between", "center"),
            ...baseSpace,
            ...baseHorizontal,
            paddingBottom: 16,
            backgroundColor: theme.background,
        },
        expenseTitle: {
            ...baseFlex("center", "center"),
            ...baseBlank,
        },
        expenseNumber: {
            ...baseSize,
            ...baseOpacity,
        },
        expenseSearch: {
            ...baseFlex("center"),
            ...baseHorizontal,
            position: "relative",
            paddingBottom: 16,
            backgroundColor: theme.background,
        },
        searchInput: {
            flex: 1,
            paddingRight: 32,
        },
        searchIcon: {
            position: "absolute",
            top: 23,
            right: 28,
            marginTop: -11,
        },
        modalButtons: { ...baseFlex("center"), ...baseGap },
        modalTrigger: {
            ...baseFlex("center", "center"),
            ...baseInput(theme),
            ...baseSpace,
            ...basePadding,
        },
        modalTriggerText: {
            ...baseSemiBold,
            ...baseSmall,
            color: theme.label,
            paddingRight: 4,
        },
        expenseAmounts: {
            ...baseFlex("center"),
            ...baseSpace,
        },
        expenseCard: {
            ...baseCard(theme),
            position: "relative",
        },
        expenseWrapper: {
            ...baseFlex("space-between", "flex-start"),
            ...baseGap,
        },
        expenseInfo: {
            flex: 1,
        },
        expenseLabel: {
            ...baseMini,
            opacity: 0.7,
        },
        expenseAmount: {
            ...baseSemiBold,
            ...baseMini,
        },
        expenseMeta: {
            ...baseFlex("flex-start", "center"),
            ...baseSpace,
            marginTop: 6,
        },
        badge: {
            ...baseBorder,
            ...baseCorner,
            ...baseCenter,
            paddingHorizontal: 10,
            opacity: 0.75,
            height: 21,
        },
        badgePersonal: {
            backgroundColor: personalColor + "50",
            borderColor: personalColor,
        },
        badgeBusiness: {
            backgroundColor: businessColor + "50",
            borderColor: businessColor,
        },
        badgeFamily: {
            backgroundColor: familyColor + "50",
            borderColor: familyColor,
        },
        badgeInvest: {
            backgroundColor: investColor + "50",
            borderColor: investColor,
        },
        badgeEntertainment: {
            backgroundColor: entertainmentColor + "50",
            borderColor: entertainmentColor,
        },
        badgeHousing: {
            backgroundColor: housingColor + "50",
            borderColor: housingColor,
        },
        badgeTaxes: {
            backgroundColor: taxesColor + "50",
            borderColor: taxesColor,
        },
        badgeTravel: {
            backgroundColor: travelColor + "50",
            borderColor: travelColor,
        },
        badgePet: {
            backgroundColor: petColor + "50",
            borderColor: petColor,
        },
        badgeCare: {
            backgroundColor: careColor + "50",
            borderColor: careColor,
        },
        badgeHealth: {
            backgroundColor: healthColor + "50",
            borderColor: healthColor,
        },
        badgeDonations: {
            backgroundColor: donationsColor + "50",
            borderColor: donationsColor,
        },
        badgeText: {
            ...baseSemiBold,
            fontSize: 11,
            lineHeight: 12,
            color: theme.text,
            opacity: 0.9,
        },
        expenseIcons: {
            ...baseIcons,
        },
        expenseIcon: {
            ...baseIcon,
        },
        expenseTotal: {
            ...baseFlex("space-between", "center"),
            paddingTop: 12,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: theme.dividerColor,
        },
        expensePeriod: {
            ...baseMini,
            color: slateColor,
        },
        expenseYearly: { ...baseFlex("center", "center") },
        expenseYearlyLabel: {
            ...baseMini,
            opacity: 0.8,
            color: theme.text,
        },
        expenseYearlyValue: { ...baseSemiBold, ...baseMini, color: theme.text },
        expenseMonthly: {
            ...baseFlex("center", "center"),
        },
        expenseMonthlyLabel: {
            ...baseMini,
            opacity: 0.8,
            color: mediumGreyColor,
        },
        expenseMonthlyValue: { ...baseSemiBold, ...baseMini, color: mediumGreyColor },
        totalSection: {
            ...baseBorder,
            ...baseSpace,
            ...baseRadius,
            ...baseHorizontal,
            backgroundColor: theme.background,
            margin: 16,
            paddingVertical: 20,
            flex: 1,
            borderColor: theme.inputBorder,
        },
        totalTitle: {
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: theme.dividerColor,
            paddingBottom: 12,
        },
        totalContent: { display: "flex", alignItems: "center" },
        totalLabel: { minWidth: 150 },
        totalDetails: {
            ...baseFlex("space-between", "center"),
            ...baseHorizontal,
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 16,
        },
        totalDots: {
            width: 10,
            height: 10,
            borderRadius: 25,
            marginRight: 8,
            opacity: 0.75,
        },
        totalInline: {
            paddingLeft: 8,
        },
        totalInlineYearly: {
            ...baseBold,
        },
        totalInlineMonthly: {
            ...baseSemiBold,
            color: mediumGreyColor,
        },

        totalPeriod: {
            marginHorizontal: 0,
            marginTop: 0,
            marginBottom: 0,
            minWidth: 175,
            alignSelf: "stretch",
        },
        totalAmount: {
            ...baseBold,
            lineHeight: 40,
        },
        chartContainer: {
            ...baseFlex("center", "flex-start"),
            ...baseHorizontal,
            backgroundColor: theme.background,
            flexWrap: "wrap",
            paddingVertical: 32,
            rowGap: 24,
            columnGap: 64,
        },
        chartStats: {
            ...baseSeparation,
            width: "100%",
            maxWidth: 900,
            minWidth: 300,
            marginVertical: 8,
            flex: 1,
        },
        chartButtons: {
            ...baseFlex("center"),
            ...baseGap,
            flexWrap: "wrap",
        },
        chartButton: {
            ...baseFlex("space-between", "center"),
            ...baseRadius,
            ...baseBorder,
            ...baseHeight,
            flex: 1,
            flexBasis: 250,
            paddingHorizontal: 18,
        },
        chartButtonDot: {
            width: 12,
            height: 12,
            borderRadius: 25,
            opacity: 0.75,
        },
        chartButtonText: { ...baseSemiBold },
        chartButtonLabel: {
            ...baseSmall,
            color: theme.statLabel,
        },
        chartItems: {
            ...baseFlex("center", "center"),
            flexWrap: "wrap",
            rowGap: 10,
            columnGap: 8,
        },
        chartItem: {
            ...baseRadius,
            paddingHorizontal: 12,
            paddingTop: 3,
            paddingBottom: 4,
            opacity: 0.75,
            backgroundColor: theme.dividerColor,
            borderColor: theme.borderColor,
        },
        chartItemText: {
            ...baseSemiBold,
        },
        chartItemLabel: {
            ...baseMini,
            color: theme.statLabel,
        },
        emptyState: {
            ...baseEmpty,
        },
        emptyStateText: {
            ...baseEmptyText(theme),
        },
        infoOverlay: {
            ...baseCorner,
            ...baseBlank,
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: theme.cardBackground,
            padding: 12,
        },
        infoTitle: {
            ...baseFlex("space-between", "flex-start"),
            marginBottom: 12,
        },
        infoRow: {
            ...baseFlex("space-between"),
        },
        infoLabel: {
            ...baseSemiBold,
            ...baseMini,
            color: slateColor,
        },
        infoValue: {
            ...baseMini,
            ...baseOpacity,
            ...baseMedium,
        },
    });
