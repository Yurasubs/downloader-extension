// ============================================================
// Content Script (ISOLATED World)
//
// Bridges data between the MAIN world interceptor and the
// extension's popup/background. Listens for CustomEvents
// from the interceptor and stores data via chrome.storage.
// ============================================================

import browser from "../utils/browser"
import { getLanguageName } from "../utils/languages"
import type {
    SubtitleEventDetail,
    EpisodeEventDetail,
    SubtitleItem,
    EpisodeMetadata,
    StoredSubtitleData
} from "../types"

// ----------------------------------------------------------
// State
// ----------------------------------------------------------

let currentSubtitles: SubtitleItem[] = []
let currentEpisode: EpisodeMetadata = {
    seriesTitle: "",
    seasonNumber: "",
    episodeNumber: "",
    episodeTitle: "",
    contentId: ""
}

// ----------------------------------------------------------
// Inject the MAIN world interceptor IMMEDIATELY
// ----------------------------------------------------------

function injectInterceptor() {
    if (document.documentElement.hasAttribute("cr-subdl-interceptor")) return

    try {
        const script = document.createElement("script")
        script.src = browser.runtime.getURL("index.js")
        script.dataset.crSubDl = "1"
        script.onload = script.onerror = () => script.remove()

        document.documentElement.setAttribute("cr-subdl-interceptor", "1")
        ;(document.head || document.documentElement).appendChild(script)
        console.log("[CR-SubDL] Injected interceptor script into page")
    } catch (e) {
        console.warn("[CR-SubDL] Interceptor injection failed:", e)
    }
}

injectInterceptor()

// ----------------------------------------------------------
// Listen for CustomEvents from the interceptor
// ----------------------------------------------------------

window.addEventListener("cr-subtitle-dl:subtitles", ((event: CustomEvent<SubtitleEventDetail>) => {
    const detail = event.detail
    if (!detail) return

    const items: SubtitleItem[] = []

    // Process subtitles
    if (detail.subtitles) {
        for (const [locale, sub] of Object.entries(detail.subtitles)) {
            items.push({
                locale,
                languageName: getLanguageName(locale),
                format: sub.format || "ass",
                url: sub.url,
                type: "subtitle"
            })
        }
    }

    // Process captions (closed captions)
    if (detail.captions) {
        for (const [locale, cap] of Object.entries(detail.captions)) {
            items.push({
                locale,
                languageName: getLanguageName(locale),
                format: cap.format || "vtt",
                url: cap.url,
                type: "caption"
            })
        }
    }

    if (items.length > 0) {
        currentSubtitles = items

        if (detail.contentId && !currentEpisode.contentId) {
            currentEpisode.contentId = detail.contentId
        }

        saveToStorage()
        notifyPopup()
    }

    console.log(`[CR-SubDL] Detected ${items.length} subtitle tracks`)
}) as EventListener)

window.addEventListener("cr-subtitle-dl:episode", ((event: CustomEvent<EpisodeEventDetail>) => {
    const detail = event.detail
    if (!detail) return

    currentEpisode = {
        seriesTitle: detail.seriesTitle || currentEpisode.seriesTitle,
        seasonNumber: detail.seasonNumber || currentEpisode.seasonNumber,
        episodeNumber: detail.episodeNumber || currentEpisode.episodeNumber,
        episodeTitle: detail.episodeTitle || currentEpisode.episodeTitle,
        contentId: detail.contentId || currentEpisode.contentId
    }

    saveToStorage()
    console.log("[CR-SubDL] Episode metadata updated:", currentEpisode)
}) as EventListener)

// ----------------------------------------------------------
// Storage & Communication
// ----------------------------------------------------------

async function saveToStorage() {
    const data: StoredSubtitleData = {
        subtitles: currentSubtitles,
        episode: currentEpisode,
        timestamp: Date.now()
    }

    await browser.storage.local.set({ currentSubtitleData: data })
}

function notifyPopup() {
    browser.runtime
        .sendMessage({
            type: "SUBTITLE_DATA_DETECTED",
            data: {
                subtitles: currentSubtitles,
                episode: currentEpisode
            }
        })
        .catch(() => {
            // Popup might not be open
        })
}

// ----------------------------------------------------------
// Handle messages from popup/background
// ----------------------------------------------------------

browser.runtime.onMessage.addListener((message: any) => {
    if (message.type === "GET_CURRENT_SUBTITLES") {
        if (currentSubtitles.length > 0) {
            const data: StoredSubtitleData = {
                subtitles: currentSubtitles,
                episode: currentEpisode,
                timestamp: Date.now()
            }
            return Promise.resolve({ type: "SUBTITLE_DATA_RESPONSE", data })
        }

        // Fallback to storage
        return browser.storage.local.get("currentSubtitleData").then(res => {
            return { type: "SUBTITLE_DATA_RESPONSE", data: res.currentSubtitleData || null }
        })
    }
})

// ----------------------------------------------------------
// Initialize & Episode Extraction from DOM
// ----------------------------------------------------------

function extractEpisodeFromPage() {
    const url = window.location.href
    const watchMatch = url.match(/\/watch\/([A-Z0-9]+)/i)

    if (watchMatch) {
        currentEpisode.contentId = watchMatch[1]

        const updateFromDOM = () => {
            const titleEl = document.querySelector(
                'h1[class*="heading"], [data-t="episode-title"], .erc-current-media-info h1, h1.title, .vilos-title-text, h1'
            )
            const seriesEl = document.querySelector(
                'a[class*="heading"], [data-t="series-title"], .erc-current-media-info a, .show-title-link, a.title'
            )

            let docTitle = document.title || ""
            if (docTitle.includes(" - Crunchyroll")) {
                docTitle = docTitle.replace(" - Crunchyroll", "").trim()
            }

            if (titleEl?.textContent?.trim()) {
                currentEpisode.episodeTitle = titleEl.textContent.trim()
            } else if (docTitle) {
                currentEpisode.episodeTitle = docTitle
            }

            if (seriesEl?.textContent?.trim()) {
                currentEpisode.seriesTitle = seriesEl.textContent.trim()
            }

            if (currentSubtitles.length > 0) {
                saveToStorage()
            }
        }

        updateFromDOM()
        setTimeout(updateFromDOM, 1000)
        setTimeout(updateFromDOM, 2500)
    }
}

if (window.location.hostname.includes("crunchyroll.com")) {
    extractEpisodeFromPage()
}
