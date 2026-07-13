import {useEffect, useMemo, useState} from "react";
import {applyTheme, type ThemeMode, THEMES} from "../lib/themes";

export function useTheme() {
    const preferredDark = typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    const [themeId, setThemeId] = useState(() => localStorage.getItem("fletch.theme") || "signal");
    const [mode, setMode] = useState<ThemeMode>(() => (localStorage.getItem("fletch.mode") as ThemeMode) || (preferredDark ? "dark" : "light"));
    const theme = useMemo(() => THEMES.find((item) => item.id === themeId) || THEMES[0], [themeId]);

    useEffect(() => {
        applyTheme(theme, mode);
        localStorage.setItem("fletch.theme", theme.id);
        localStorage.setItem("fletch.mode", mode);
    }, [theme, mode]);

    return {
        theme,
        themeId: theme.id,
        mode,
        setThemeId,
        setMode,
        toggleMode: () => setMode((value) => value === "dark" ? "light" : "dark"),
    };
}
