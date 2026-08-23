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
// Helper: Reset episode data if contentId changed
// ----------------------------------------------------------

function checkAndResetForContentId(newContentId: string) {
    if (newContentId && newContentId !== currentEpisode.contentId) {
        console.log(
            `[CR-SubDL] Content ID changed from ${currentEpisode.contentId} to ${newContentId}. Resetting state.`
        )
        currentSubtitles = []
        currentEpisode = {
            seriesTitle: "",
            seasonNumber: "",
            episodeNumber: "",
            episodeTitle: "",
            contentId: newContentId
        }
    }
}

// ----------------------------------------------------------
// Listen for CustomEvents from the interceptor
// ----------------------------------------------------------

window.addEventListener("cr-subtitle-dl:subtitles", ((event: CustomEvent<SubtitleEventDetail>) => {
    const detail = event.detail
    if (!detail) return

    if (detail.contentId) {
        checkAndResetForContentId(detail.contentId)
    }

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
        if (detail.contentId) {
            currentEpisode.contentId = detail.contentId
        }

        saveToStorage()
        notifyPopup()
    }

    console.log(`[CR-SubDL] Detected ${items.length} subtitle tracks for ${currentEpisode.contentId}`)
}) as EventListener)

window.addEventListener("cr-subtitle-dl:episode", ((event: CustomEvent<EpisodeEventDetail>) => {
    const detail = event.detail
    if (!detail) return

    if (detail.contentId && detail.contentId !== currentEpisode.contentId) {
        checkAndResetForContentId(detail.contentId)
    }

    currentEpisode = {
        seriesTitle: detail.seriesTitle || currentEpisode.seriesTitle,
        seasonNumber: detail.seasonNumber || currentEpisode.seasonNumber,
        episodeNumber: detail.episodeNumber || currentEpisode.episodeNumber,
        episodeTitle: detail.episodeTitle || currentEpisode.episodeTitle,
        contentId: detail.contentId || currentEpisode.contentId
    }

    saveToStorage()
    notifyPopup()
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
        const data: StoredSubtitleData = {
            subtitles: currentSubtitles,
            episode: currentEpisode,
            timestamp: Date.now()
        }
        return Promise.resolve({ type: "SUBTITLE_DATA_RESPONSE", data })
    }
})

// ----------------------------------------------------------
// DOM Extraction & SPA Navigation Observer
// ----------------------------------------------------------

function extractEpisodeFromPage() {
    const url = window.location.href
    const watchMatch = url.match(/\/watch\/([A-Z0-9]+)/i)

    if (watchMatch) {
        const contentId = watchMatch[1]
        checkAndResetForContentId(contentId)

        const updateFromDOM = () => {
            // Find episode title
            const titleEl = document.querySelector(
                'h1[class*="heading"], [data-t="episode-title"], .erc-current-media-info h1, h1.title, .vilos-title-text, h1'
            )
            // Find series title
            const seriesEl = document.querySelector(
                'a[class*="show-title"], a[class*="series"], a[class*="heading"], [data-t="series-title"], .erc-current-media-info a, .show-title-link'
            )

            let docTitle = document.title || ""
            if (docTitle.includes(" - Crunchyroll")) {
                docTitle = docTitle.replace(" - Crunchyroll", "").trim()
            }

            const titleText = titleEl?.textContent?.trim() || docTitle
            const seriesText = seriesEl?.textContent?.trim() || ""

            if (titleText) {
                currentEpisode.episodeTitle = titleText
            }
            if (seriesText) {
                currentEpisode.seriesTitle = seriesText
            }

            // Extract season/episode numbers from title strings
            const epMatch = (titleText + " " + docTitle).match(/S(\d+)\s*E(\d+)|E(?:pisode)?\s*(\d+)/i)
            if (epMatch) {
                if (epMatch[1]) currentEpisode.seasonNumber = epMatch[1]
                if (epMatch[2]) currentEpisode.episodeNumber = epMatch[2]
                else if (epMatch[3]) currentEpisode.episodeNumber = epMatch[3]
            }

            saveToStorage()
            notifyPopup()
        }

        updateFromDOM()
        setTimeout(updateFromDOM, 1000)
        setTimeout(updateFromDOM, 2500)
    }
}

// Observe SPA navigation
let lastUrl = window.location.href

setInterval(() => {
    if (window.location.href !== lastUrl) {
        lastUrl = window.location.href
        const watchMatch = lastUrl.match(/\/watch\/([A-Z0-9]+)/i)
        if (watchMatch) {
            checkAndResetForContentId(watchMatch[1])
            extractEpisodeFromPage()
        }
    }
}, 500)

if (window.location.hostname.includes("crunchyroll.com")) {
    extractEpisodeFromPage()
}
