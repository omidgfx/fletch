import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dist = path.join(root, "dist");
for (const file of ["README.md", ".env.example", "metadata.json", "schema.sql"]) {
    fs.copyFileSync(path.join(root, file), path.join(dist, file));
}
fs.cpSync(path.join(root, "firefox-extension"), path.join(dist, "firefox-extension"), {recursive: true});
if (fs.existsSync(path.join(root, "releases"))) {
    fs.rmSync(path.join(dist, "releases"), {recursive: true, force: true});
    fs.cpSync(path.join(root, "releases"), path.join(dist, "releases"), {recursive: true});
}
fs.writeFileSync(path.join(dist, "run.sh"), "#!/data/data/com.termux/files/usr/bin/sh\nNODE_ENV=production node server.cjs\n");
fs.chmodSync(path.join(dist, "run.sh"), 0o755);
fs.writeFileSync(path.join(dist, "run.cmd"), "@echo off\r\nset NODE_ENV=production\r\nnode server.cjs\r\n");
console.log("Self-contained runtime written to dist/ (Node.js 22.13+ is the only runtime requirement).\n");
