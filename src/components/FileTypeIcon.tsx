import type {CSSProperties} from "react";
import {
    File,
    FileArchive,
    FileAudio,
    FileCode2,
    FileImage,
    FileJson,
    FileSpreadsheet,
    FileText,
    FileType2,
    FileVideo
} from "lucide-react";

function extensionOf(filename: string) {
    const part = filename.split(".").pop()?.toLowerCase() || "file";
    return part === filename.toLowerCase() ? "file" : part.slice(0, 5)
}

function hueFor(value: string) {
    let hash = 2166136261;
    for (const char of value) {
        hash ^= char.charCodeAt(0);
        hash = Math.imul(hash, 16777619)
    }
    return Math.abs(hash) % 360
}

function iconFor(extension: string) {
    if (/^(zip|rar|7z|tar|gz|bz2|xz|apk|xpi|iso)$/.test(extension)) return FileArchive;
    if (/^(mp4|mkv|avi|mov|webm|m4v|mpeg|mpg)$/.test(extension)) return FileVideo;
    if (/^(mp3|wav|flac|aac|ogg|m4a|opus)$/.test(extension)) return FileAudio;
    if (/^(jpg|jpeg|png|gif|webp|svg|bmp|tiff|ico|avif)$/.test(extension)) return FileImage;
    if (/^(js|ts|tsx|jsx|py|java|c|cpp|cs|go|rs|php|rb|sh|css|html)$/.test(extension)) return FileCode2;
    if (/^(json|yaml|yml|xml|toml)$/.test(extension)) return FileJson;
    if (/^(xls|xlsx|csv|ods)$/.test(extension)) return FileSpreadsheet;
    if (/^(pdf|doc|docx|odt|rtf|txt|md|epub)$/.test(extension)) return FileText;
    if (/^(ttf|otf|woff|woff2)$/.test(extension)) return FileType2;
    return File;
}

export function FileTypeIcon({filename}: { filename: string }) {
    const extension = extensionOf(filename), Icon = iconFor(extension), hue = hueFor(extension);
    return <span className="file-type-icon"
                 style={{"--file-hue": hue} as CSSProperties}><Icon/><small>{extension.toUpperCase()}</small></span>
}
