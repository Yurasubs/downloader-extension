// ============================================================
// Background Service Worker
//
// Handles subtitle download requests from the popup.
// Fetches subtitle files and triggers browser downloads.
// ============================================================

import browser from "../utils/browser"
import type { SubtitleItem, EpisodeMetadata } from "../types"

// ----------------------------------------------------------
// File naming
// ----------------------------------------------------------

function sanitizeFilename(name: string): string {
    const invalidChars = new RegExp('[<>:"/\\\\|?*' + String.fromCharCode(0) + "-" + String.fromCharCode(31) + "]", "g")
    return name.replace(invalidChars, "_").replace(/\s+/g, " ").trim()
}

function buildFilename(episode: EpisodeMetadata, subtitle: SubtitleItem): string {
    const parts: string[] = []

    if (episode.seriesTitle) {
        parts.push(sanitizeFilename(episode.seriesTitle))
    }

    if (episode.seasonNumber && episode.episodeNumber) {
        parts.push(`S${episode.seasonNumber.padStart(2, "0")}E${episode.episodeNumber.padStart(2, "0")}`)
    } else if (episode.episodeNumber) {
        parts.push(`E${episode.episodeNumber.padStart(2, "0")}`)
    }

    if (episode.episodeTitle && episode.episodeTitle !== episode.seriesTitle) {
        parts.push(sanitizeFilename(episode.episodeTitle))
    }

    if (parts.length === 0) {
        parts.push(episode.contentId || "subtitle")
    }

    const langTag = subtitle.locale || "und"
    const typeTag = subtitle.type === "caption" ? "CC" : ""
    const suffix = typeTag ? `[${langTag}][${typeTag}]` : `[${langTag}]`

    const ext = subtitle.format === "vtt" ? "vtt" : subtitle.format === "ass" ? "ass" : subtitle.format || "ass"

    return `${parts.join(" - ")} ${suffix}.${ext}`
}

// ----------------------------------------------------------
// Download handler
// MV3 Service Workers do not support URL.createObjectURL.
// We use Data URLs or direct browser.downloads.download URL.
// ----------------------------------------------------------

async function downloadSubtitle(
    subtitle: SubtitleItem,
    episode: EpisodeMetadata
): Promise<{ success: boolean; error?: string }> {
    const filename = buildFilename(episode, subtitle)
    const targetPath = `CrunchyrollSubs/${filename}`

    // Method 1: Try fetching text and converting to Data URL
    try {
        const response = await fetch(subtitle.url)
        if (response.ok) {
            const content = await response.text()
            const mimeType = subtitle.format === "vtt" ? "text/vtt" : "application/octet-stream"
            const base64 = btoa(unescape(encodeURIComponent(content)))
            const dataUrl = `data:${mimeType};base64,${base64}`

            const downloadId = await browser.downloads.download({
                url: dataUrl,
                filename: targetPath,
                saveAs: false
            })

            console.log(`[CR-SubDL] Download started via Data URL: ${filename} (id: ${downloadId})`)
            return { success: true }
        }
    } catch (e) {
        console.warn("[CR-SubDL] Data URL download failed, trying direct URL:", e)
    }

    // Method 2: Fallback to direct URL download
    try {
        const downloadId = await browser.downloads.download({
            url: subtitle.url,
            filename: targetPath,
            saveAs: false
        })

        console.log(`[CR-SubDL] Download started via direct URL: ${filename} (id: ${downloadId})`)
        return { success: true }
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        console.error(`[CR-SubDL] Direct URL download failed:`, error)
        return { success: false, error: message }
    }
}

// ----------------------------------------------------------
// Message listener
// ----------------------------------------------------------

browser.runtime.onMessage.addListener((message: any) => {
    if (message.type === "DOWNLOAD_SUBTITLE") {
        const { subtitle, episode } = message.data
        return downloadSubtitle(subtitle, episode)
    }

    if (message.type === "DOWNLOAD_ALL_SUBTITLES") {
        const { subtitles, episode, filterType } = message.data

        const filtered =
            filterType && filterType !== "all"
                ? subtitles.filter((s: SubtitleItem) => s.type === filterType)
                : subtitles

        return Promise.all(filtered.map((sub: SubtitleItem) => downloadSubtitle(sub, episode))).then(results => {
            const successCount = results.filter(r => r.success).length
            return {
                success: true,
                message: `Downloaded ${successCount}/${filtered.length} subtitles`
            }
        })
    }
})

// ----------------------------------------------------------
// Extension icon badge
// ----------------------------------------------------------

browser.storage.onChanged.addListener((changes: any) => {
    if (changes.currentSubtitleData?.newValue) {
        const data = changes.currentSubtitleData.newValue
        const count = data.subtitles?.length || 0

        if (count > 0) {
            browser.action.setBadgeText({ text: String(count) })
            browser.action.setBadgeBackgroundColor({ color: "#F47521" })
        } else {
            browser.action.setBadgeText({ text: "" })
        }
    }
})

browser.tabs.onActivated.addListener(async () => {
    const data = await browser.storage.local.get("currentSubtitleData")
    if (!data.currentSubtitleData) {
        browser.action.setBadgeText({ text: "" })
    }
})

console.log("[CR-SubDL] Background service worker loaded")
