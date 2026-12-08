const appName: string = "Nuclidex";
const appVersion: string = "0.1.0";

console.log(`${appName} v${appVersion}`);

const versionElement = document.getElementById("app-version");

if (versionElement) {
    versionElement.textContent = `${appName} v${appVersion}`;
}
