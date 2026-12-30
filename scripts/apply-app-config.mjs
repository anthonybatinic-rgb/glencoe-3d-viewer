import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const app = JSON.parse(readFileSync(join(root, "app-config.json"), "utf8"));

const capPath = join(root, "capacitor.config.json");
const cap = JSON.parse(readFileSync(capPath, "utf8"));
cap.appId = app.appId;
cap.appName = app.appName;
writeFileSync(capPath, JSON.stringify(cap, null, 2) + "\n");

const gradle = join(root, "android/app/build.gradle");
if (existsSync(gradle)) {
  let text = readFileSync(gradle, "utf8");
  text = text.replace(/applicationId\s+"[^"]+"/, `applicationId "${app.appId}"`);
  text = text.replace(/versionCode\s+\d+/, `versionCode ${app.versionCode}`);
  text = text.replace(/versionName\s+"[^"]+"/, `versionName "${app.versionName}"`);
  writeFileSync(gradle, text);
}

const strings = join(root, "android/app/src/main/res/values/strings.xml");
if (existsSync(strings)) {
  let text = readFileSync(strings, "utf8");
  text = text.replace(/<string name="app_name">[^<]*<\/string>/, `<string name="app_name">${app.appName}</string>`);
  text = text.replace(/<string name="title_activity_main">[^<]*<\/string>/, `<string name="title_activity_main">${app.appName}</string>`);
  text = text.replace(/<string name="package_name">[^<]*<\/string>/, `<string name="package_name">${app.appId}</string>`);
  text = text.replace(/<string name="custom_url_scheme">[^<]*<\/string>/, `<string name="custom_url_scheme">${app.appId}</string>`);
  writeFileSync(strings, text);
}

const plist = join(root, "ios/App/App/Info.plist");
if (existsSync(plist)) {
  let text = readFileSync(plist, "utf8");
  text = text.replace(
    /<key>CFBundleDisplayName<\/key>\s*<string>[^<]*<\/string>/,
    `<key>CFBundleDisplayName</key>\n\t<string>${app.appName}</string>`
  );
  writeFileSync(plist, text);
}

const pbx = join(root, "ios/App/App.xcodeproj/project.pbxproj");
if (existsSync(pbx)) {
  let text = readFileSync(pbx, "utf8");
  text = text.replace(/PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g, `PRODUCT_BUNDLE_IDENTIFIER = ${app.appId};`);
  text = text.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${app.versionName};`);
  text = text.replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${app.iosBuildNumber};`);
  writeFileSync(pbx, text);
}

console.log(`Applied ${app.appId} / ${app.appName}`);
