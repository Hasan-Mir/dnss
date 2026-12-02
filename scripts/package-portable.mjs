import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tauriDir = path.join(rootDir, 'packages', 'gui', 'src-tauri');
const releaseDir = path.join(tauriDir, 'target', 'release');
const exePath = path.join(releaseDir, 'dnss.exe');

if (process.platform !== 'win32') {
    console.log('Skipping Windows portable packaging on non-Windows host.');
    process.exit(0);
}

if (!fs.existsSync(exePath)) {
    console.error(`Missing release binary: ${exePath}`);
    console.error('Run `npm run build:desktop` or `tauri build` first.');
    process.exit(1);
}

const tauriConf = JSON.parse(
    fs.readFileSync(path.join(tauriDir, 'tauri.conf.json'), 'utf8')
);
const rawTag = process.env.GITHUB_REF_NAME?.trim();
const version = rawTag || `v${tauriConf.version}`;
const bundleName = `DNSS_${version}_x64-portable`;

const portableRoot = path.join(releaseDir, 'bundle', 'portable');
const stageDir = path.join(portableRoot, bundleName);
const zipPath = path.join(portableRoot, `${bundleName}.zip`);

fs.rmSync(stageDir, { recursive: true, force: true });
fs.rmSync(zipPath, { force: true });
fs.mkdirSync(stageDir, { recursive: true });

fs.copyFileSync(exePath, path.join(stageDir, 'DNSS.exe'));
fs.writeFileSync(path.join(stageDir, 'portable.flag'), '', 'utf8');

const readme = `DNSS Portable (${version})
==================================

1. Portable Data:
   Because \`portable.flag\` is present next to \`DNSS.exe\`, all settings and
   custom DNS profiles are stored in the \`dnss-data\` folder beside \`DNSS.exe\`.

2. Administrator Privileges:
   Switching system DNS requires elevated privileges. Either:
   - Right-click \`DNSS.exe\` and choose "Run as administrator", OR
   - Run \`DNSS.exe --install-service\` once in an elevated terminal to
     install the DnssService background service.
`;
fs.writeFileSync(path.join(stageDir, 'README.txt'), readme, 'utf8');

execFileSync(
    'powershell',
    [
        '-NoProfile',
        '-Command',
        `Compress-Archive -Path '${stageDir.replace(/'/g, "''")}\\*' -DestinationPath '${zipPath.replace(/'/g, "''")}' -CompressionLevel Optimal`,
    ],
    { stdio: 'inherit' }
);

console.log(`Portable folder: ${stageDir}`);
console.log(`Portable zip:    ${zipPath}`);
