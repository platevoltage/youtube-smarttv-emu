const { execSync } = require("child_process");
const fs = require("fs");

/**
 * VMP-sign the packaged Electron app for Castlabs Widevine.
 *
 * Runs as electron-builder's `afterPack` hook so it executes on all platforms.
 * (electron-builder's `afterSign` does not run for Linux because no OS
 * code-signing occurs there.)
 *
 * VMP signing is required for macOS/Windows Widevine; Linux does not use VMP.
 */
function run(cmd) {
  execSync(cmd, { stdio: "inherit" });
}

function commandExists(cmd) {
  const probe = process.platform === "win32" ? `where ${cmd}` : `command -v ${cmd}`;
  try {
    execSync(probe, { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

module.exports = async function (context) {
  const { appOutDir, electronPlatformName } = context;

  if (electronPlatformName === "linux") {
    // Castlabs EVS/VMP signing supports macOS and Windows app packages only.
    // Widevine VMP is not enforced on Linux, so no VMP signing step is needed.
    console.log(`[VMP] Skipping Widevine VMP signing on Linux (${appOutDir}).`);
    return;
  }

  if (!fs.existsSync(appOutDir)) {
    console.error(`[VMP] appOutDir not found: ${appOutDir}`);
    process.exit(1);
  }

  console.log(`[VMP] Signing Widevine package (${electronPlatformName}): ${appOutDir}`);

  try {
    if (commandExists("evs-vmp")) {
      run(`evs-vmp sign-pkg "${appOutDir}"`);
    } else {
      // Fallback for environments where EVS is installed as a Python module only.
      run(`python3 -m castlabs_evs.vmp sign-pkg "${appOutDir}"`);
    }
    console.log("[VMP] Widevine signed successfully.");
  } catch (error) {
    console.error("[VMP] Failed to sign Widevine:", error);
    process.exit(1);
  }
};
