import { StyleSheet } from "react-native";

import { orangeColor, redColor, slateColor, whiteColor } from "@/constants/theme";
import {
    baseBlank,
    baseBlur,
    baseButton,
    baseButtonText,
    baseCard,
    baseCardError,
    baseCenter,
    baseCorner,
    baseEmpty,
    baseEmptyText,
    baseFamily,
    baseFieldset,
    baseFlex,
    baseGap,
    baseGreen,
    baseHeight,
    baseHorizontal,
    baseIcon,
    baseIcons,
    baseInput,
    baseLabel,
    baseList,
    baseMedium,
    baseMini,
    baseOpacity,
    basePadding,
    baseRadius,
    baseRed,
    baseSemiBold,
    baseSize,
    baseSmall,
    baseSpace,
} from "@/styles/base";

export const getDebtsStyles = (theme: any, screenWidth = 0) =>
    StyleSheet.create({
        container: {
            paddingBottom: 24,
        },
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
            flex: 1,
        },
        dateWrapper: {
            ...baseFlex("center"),
            ...baseGap,
            display: "flex",
        },
        dateWrapperMobile: {
            width: screenWidth < 579 ? "100%" : "auto",
        },
        dateWrapperFallback: {
            ...baseFlex("center"),
            ...baseGap,
        },
        dateInput: {
            ...baseInput(theme, 42),
            ...baseFamily,
            ...basePadding,
            borderStyle: "solid",
            paddingLeft: 12,
            paddingRight: 12,
            flex: 1,
        },
        cancel: {
            ...baseCenter,
            ...baseRadius,
            ...baseHeight,
            backgroundColor: redColor,
            color: whiteColor,
            width: 44,
            borderWidth: 0,
        },
        modal: { ...baseBlur, flex: 1, justifyContent: "center" },
        datepicker: {
            ...baseCorner,
            ...baseCenter,
            backgroundColor: theme.inputBackground,
            margin: 24,
            padding: 16,
            height: 300,
        },
        dateButtons: {
            ...baseFlex("center"),
            ...baseGap,
            marginTop: 16,
        },
        saveButton: {
            ...baseButton(),
            ...baseGreen,
        },
        cancelButton: {
            ...baseButton(0),
            ...baseRed,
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
            borderColor: orangeColor,
        },
        buttonText: { ...baseButtonText },
        buttonSuccessText: { color: orangeColor },
        list: { ...baseList },
        header: {
            marginBottom: 12,
        },
        debtHeader: {
            ...baseFlex("space-between", "center"),
            ...baseSpace,
            ...baseHorizontal,
            paddingBottom: 16,
            backgroundColor: theme.background,
        },
        debtTitle: {
            ...baseFlex("center", "center"),
            ...baseBlank,
        },
        debtNumber: {
            ...baseSize,
            ...baseOpacity,
        },
        debtTotal: {
            ...baseCard(theme),
        },
        debtTotalAmount: {
            ...baseFlex("space-between", "center"),
        },
        debtTotalAmountText: {
            ...baseSmall,
            ...baseOpacity,
        },
        debtTotalAmountNumber: {
            ...baseSmall,
            ...baseOpacity,
            ...baseSemiBold,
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
        item: {
            ...baseCard(theme),
            position: "relative",
        },
        itemHeader: {
            ...baseFlex("space-between", "flex-start"),
            ...baseGap,
        },
        itemTitle: {
            flex: 1,
        },
        itemLabel: {
            ...baseSemiBold,
            ...baseSmall,
            opacity: 0.7,
            marginTop: 4,
        },
        itemIcons: {
            ...baseIcons,
        },
        itemIcon: {
            ...baseIcon,
        },
        itemAmount: {
            ...baseFlex("space-between"),
            ...baseBlank,
            flexWrap: "wrap",
            paddingTop: 12,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: theme.dividerColor,
        },
        itemPayment: {
            ...baseFlex("center", "center"),
            ...baseBlank,
        },
        itemPaymentText: {
            ...baseMini,
            color: slateColor,
        },
        itemRemaining: {
            ...baseSemiBold,
            ...baseMini,
            ...baseOpacity,
        },
        paymentSection: {
            ...baseFlex("center"),
            ...baseGap,
            flexWrap: "wrap",
        },
        paymentInput: {
            ...baseInput(theme),
            ...basePadding,
            backgroundColor: theme.inputSpecial,
            flex: 11,
            minWidth: 200,
        },
        paymentMetaRow: {
            ...baseFlex("center"),
            ...baseGap,
        },
        paymentMetaRowMobile: {
            width: screenWidth < 579 ? "100%" : "auto",
        },
        paymentDateButton: {
            ...baseInput(theme),
            ...basePadding,
            ...baseFlex("center", "center"),
            ...baseSpace,
            backgroundColor: theme.inputSpecial,
            flex: 1,
            minHeight: 44,
        },
        paymentDateText: {
            ...baseSemiBold,
            ...baseMini,
        },
        paymentButtons: {
            ...baseFlex(),
            ...baseGap,
            flex: 1,
            minWidth: 200,
            maxHeight: 44,
        },
        emptyState: {
            ...baseEmpty,
        },
        emptyStateText: {
            ...baseEmptyText(theme),
        },
        itemNoNextPayment: {
            ...baseCardError,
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
