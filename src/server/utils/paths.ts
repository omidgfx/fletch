import fs from "node:fs";
import path from "node:path";
import type {DownloadRecord} from "../../types/models";

export function normalizeDirectory(value: unknown): string {
    if (!value) return "";
    const input = String(value).trim().replace(/\\/g, "/");
    if (!input) return "";
    if (path.posix.isAbsolute(input) || /^[A-Za-z]:/.test(input)) {
        throw new Error("Download subdirectory must be relative");
    }
    const normalized = path.posix.normalize(input).replace(/^\.\//, "");
    if (normalized === ".." || normalized.startsWith("../")) {
        throw new Error("Directory traversal is not allowed");
    }
    return normalized === "." ? "" : normalized;
}

export function sanitizeFilename(value: string): string {
    const decoded = value.trim() || "download.bin";
    const base = path.basename(decoded).replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_");
    const compact = base.replace(/\s+/g, " ").replace(/[. ]+$/g, "").slice(0, 220);
    return compact || "download.bin";
}

export function filenameFromUrl(url: string): string {
    try {
        const parsed = new URL(url);
        const base = decodeURIComponent(parsed.pathname.split("/").pop() || "");
        return sanitizeFilename(base || "download.bin");
    } catch {
        return "download.bin";
    }
}

export function validateDownloadUrl(value: string): string {
    const trimmed = value.trim();
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new Error("Only HTTP and HTTPS links are supported");
    }
    return url.toString();
}

export function candidateFilename(base: string, index: number): string {
    if (index === 0) return base;
    const extension = path.extname(base);
    const stem = path.basename(base, extension);
    return `${stem} (${index})${extension}`;
}

export function outputPaths(item: Pick<DownloadRecord, "storageRoot" | "directory" | "filename" | "id">): {
    directoryPath: string;
    finalPath: string;
    tempPath: string;
} {
    const root = path.resolve(item.storageRoot);
    const directoryPath = path.resolve(root, item.directory);
    const relative = path.relative(root, directoryPath);
    if (relative.startsWith("..") || path.isAbsolute(relative)) throw new Error("Unsafe output directory");
    return {
        directoryPath,
        finalPath: path.join(directoryPath, item.filename),
        tempPath: path.join(directoryPath, `.fletch-${item.id}.part`),
    };
}

export async function pathExists(filename: string): Promise<boolean> {
    try {
        await fs.promises.access(filename);
        return true;
    } catch {
        return false;
    }
}
