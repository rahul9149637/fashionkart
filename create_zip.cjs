const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

// Use a glob to find the actual path
const downloadsDir = 'c:\\Users\\rahul\\Downloads';
const entries = fs.readdirSync(downloadsDir);
const projectDir = entries.find(e => e.includes('fashionkart') && e.includes('premium'));

if (!projectDir) {
  console.error('Project directory not found!');
  process.exit(1);
}

const srcPath = path.join(downloadsDir, projectDir);
const destPath = path.join(downloadsDir, 'fashionkart-premium-ecommerce.zip');
const tempDir = path.join(process.env.TEMP || 'C:\\temp', 'fk_zip_temp');

console.log('Source:', srcPath);
console.log('Dest:', destPath);

// Cleanup
if (fs.existsSync(destPath)) fs.unlinkSync(destPath);
if (fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });

// Robocopy to temp (exit codes 0-7 are success for robocopy)
try {
  execSync(
    `robocopy "${srcPath}" "${tempDir}" /E /XD node_modules .git dist /XF .env .env.local /NFL /NDL /NJH /NJS /NC /NS /NP`,
    { stdio: 'inherit' }
  );
} catch (e) {
  // robocopy returns non-zero on success, check if temp dir exists
  if (!fs.existsSync(tempDir)) {
    console.error('Robocopy failed');
    process.exit(1);
  }
}

// Use PowerShell's Compress-Archive from Node (avoids the CWD issue)
execSync(
  `powershell -Command "Compress-Archive -Path '${tempDir}\\*' -DestinationPath '${destPath}' -Force"`,
  { stdio: 'inherit' }
);

// Cleanup temp
fs.rmSync(tempDir, { recursive: true, force: true });

const stats = fs.statSync(destPath);
console.log(`\nZIP created: ${destPath}`);
console.log(`Size: ${(stats.size / (1024 * 1024)).toFixed(2)} MB`);
