// ============================================================
// Manifest V2 Generator (Firefox legacy)
// ============================================================

import { readFile, writeFile, mkdir, cp } from "fs/promises"
import { resolve, dirname } from "path"

const packagePath = resolve("package.json")
const manifestPath = resolve("dist", "manifest.json")

async function generateManifest() {
    const packageraw = await readFile(packagePath, "utf-8")
    const packagejson = JSON.parse(packageraw)
    const version = packagejson.version || "1.0.0"

    const manifest = {
        manifest_version: 2,
        name: "Crunchyroll Subtitle Downloader",
        version: version,
        description: "Download subtitles (ASS/VTT) from Crunchyroll episodes",
        homepage_url: "https://github.com/Yurasubs/downloader-extension",

        permissions: [
            "storage",
            "activeTab",
            "downloads",
            "*://*.crunchyroll.com/*",
            "*://cr-play-service.prd.crunchyrollsvc.com/*",
            "*://*.vrv.co/*",
            "<all_urls>"
        ],

        browser_specific_settings: {
            gecko: {
                id: "{a1b2c3d4-5678-9012-abcd-ef0123456789}",
                strict_min_version: "109.0"
            }
        },

        icons: {
            "16": "icons/icon_16.png",
            "32": "icons/icon_32.png",
            "48": "icons/icon_48.png",
            "128": "icons/icon_128.png"
        },

        browser_action: {
            default_popup: "popup/popup.html",
            default_icon: {
                "16": "icons/icon_16.png",
                "32": "icons/icon_32.png",
                "48": "icons/icon_48.png",
                "128": "icons/icon_128.png"
            },
            default_title: "CR Subtitle Downloader"
        },

        background: {
            scripts: ["background/index.js"],
            persistent: false
        },

        web_accessible_resources: ["index.js"],

        content_scripts: [
            {
                matches: ["*://*.crunchyroll.com/*"],
                js: ["content/index.js"],
                run_at: "document_start",
                all_frames: true
            }
        ]
    }

    await mkdir(dirname(manifestPath), { recursive: true })
    await writeFile(manifestPath, JSON.stringify(manifest, null, 2), "utf-8")
    console.log(`✅ manifest.json (MV2) generated, version ${version}`)

    // Copy static assets
    try {
        await cp("public", "dist", { recursive: true })
        console.log("✅ Copied public folder into dist")
    } catch {
        console.warn("⚠️  No public folder found, skipping")
    }

    // Copy popup HTML and CSS
    await mkdir(resolve("dist", "popup"), { recursive: true })
    await cp("src/popup/popup.html", "dist/popup/popup.html")
    await cp("src/popup/popup.css", "dist/popup/popup.css")
    console.log("✅ Copied popup HTML and CSS into dist")

    // Copy content script directory structure
    await mkdir(resolve("dist", "content"), { recursive: true })
    await mkdir(resolve("dist", "background"), { recursive: true })
}

generateManifest().catch(console.error)
