import {useCallback, useEffect, useState} from "react";

export interface AppRoute {
    page: "downloads" | "settings" | "about";
    section: string
}

function parse(): AppRoute {
    const parts = window.location.pathname.split("/").filter(Boolean);
    if (parts[0] === "settings") return {page: "settings", section: parts[1] || "general"};
    if (parts[0] === "about") return {page: "about", section: parts[1] || "about"};
    return {page: "downloads", section: ""};
}

export function useAppRoute() {
    const [route, setRoute] = useState<AppRoute>(() => parse());
    useEffect(() => {
        const change = () => setRoute(parse());
        window.addEventListener("popstate", change);
        return () => window.removeEventListener("popstate", change)
    }, []);
    const navigate = useCallback((path: string) => {
        if (window.location.pathname !== path) history.pushState({}, "", path);
        setRoute(parse());
        window.scrollTo({top: 0, behavior: "smooth"})
    }, []);
    return {route, navigate};
}
