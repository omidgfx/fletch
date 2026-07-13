import {useEffect, useRef, useState} from "react";

function collectLinks(transfer: DataTransfer): string[] {
    const values: string[] = [];
    const uriList = transfer.getData("text/uri-list");
    if (uriList) values.push(...uriList.split(/\r?\n/).filter((line) => !line.startsWith("#")));
    const plain = transfer.getData("text/plain");
    if (plain) values.push(...plain.match(/https?:\/\/[^\s<>"']+/gi) || []);
    const html = transfer.getData("text/html");
    if (html) {
        const document = new DOMParser().parseFromString(html, "text/html");
        values.push(...[...document.querySelectorAll("a[href]")].map((anchor) => (anchor as HTMLAnchorElement).href));
    }
    return [...new Set(values.map((value) => value.trim()).filter((value) => /^https?:\/\//i.test(value)))];
}

export function useLinkDrop(onLinks: (links: string[]) => void) {
    const [dragging, setDragging] = useState(false);
    const depth = useRef(0);
    useEffect(() => {
        const enter = (event: DragEvent) => {
            event.preventDefault();
            depth.current += 1;
            setDragging(true);
        };
        const over = (event: DragEvent) => {
            event.preventDefault();
            if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
        };
        const leave = (event: DragEvent) => {
            event.preventDefault();
            depth.current = Math.max(0, depth.current - 1);
            if (!depth.current) setDragging(false);
        };
        const drop = (event: DragEvent) => {
            event.preventDefault();
            depth.current = 0;
            setDragging(false);
            const links = event.dataTransfer ? collectLinks(event.dataTransfer) : [];
            if (links.length) onLinks(links);
        };
        window.addEventListener("dragenter", enter);
        window.addEventListener("dragover", over);
        window.addEventListener("dragleave", leave);
        window.addEventListener("drop", drop);
        return () => {
            window.removeEventListener("dragenter", enter);
            window.removeEventListener("dragover", over);
            window.removeEventListener("dragleave", leave);
            window.removeEventListener("drop", drop);
        };
    }, [onLinks]);
    return dragging;
}
