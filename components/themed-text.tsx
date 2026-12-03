import { StyleSheet, Text, type TextProps } from "react-native";

import { useThemeColor } from "@/hooks/use-theme-color";

import { lightGreyColor, linkColor, mediumGreyColor, redColor } from "@/constants/theme";
import { baseBold, baseSize } from "@/styles/base";

export type ThemedTextProps = TextProps & {
    lightColor?: string;
    darkColor?: string;
    type?:
        | "default"
        | "title"
        | "defaultSemiBold"
        | "subtitle"
        | "link"
        | "link-danger"
        | "danger"
        | "label"
        | "logo"
        | "app"
        | "alt"
        | "bold";
};

export function ThemedText({ style, lightColor, darkColor, type = "default", ...rest }: ThemedTextProps) {
    const color = useThemeColor({ light: lightColor, dark: darkColor }, "text");

    return (
        <Text
            style={[
                { color },
                type === "default" ? styles.default : undefined,
                type === "title" ? styles.title : undefined,
                type === "defaultSemiBold" ? styles.defaultSemiBold : undefined,
                type === "subtitle" ? styles.subtitle : undefined,
                type === "link" ? styles.link : undefined,
                type === "link-danger" ? styles.linkDanger : undefined,
                type === "app" ? styles.app : undefined,
                type === "danger" ? styles.danger : undefined,
                type === "label" ? styles.label : undefined,
                type === "logo" ? styles.logo : undefined,
                type === "alt" ? styles.alt : undefined,
                type === "bold" ? styles.bold : undefined,
                style,
            ]}
            {...rest}
        />
    );
}

const styles = StyleSheet.create({
    default: {
        ...baseSize,
        lineHeight: 24,
    },
    defaultSemiBold: {
        ...baseSize,
        ...baseBold,
        lineHeight: 24,
    },
    title: {
        ...baseBold,
        fontSize: 32,
        lineHeight: 32,
    },
    subtitle: {
        ...baseBold,
        fontSize: 20,
    },
    link: {
        ...baseSize,
        lineHeight: 30,
        color: linkColor,
        textDecorationLine: "underline",
    },
    linkDanger: {
        ...baseSize,
        lineHeight: 30,
        color: redColor,
        textDecorationLine: "underline",
    },
    app: {
        ...baseSize,
        ...baseBold,
        lineHeight: 30,
        color: linkColor,
    },
    danger: {
        ...baseSize,
        color: redColor,
    },
    label: {
        color: lightGreyColor,
    },
    alt: {
        color: mediumGreyColor,
        fontSize: 13.75,
    },
    bold: {
        ...baseBold,
    },
    logo: {
        fontFamily: "BebasNeue-Regular",
        fontSize: 128,
        paddingTop: 16,
    },
});
