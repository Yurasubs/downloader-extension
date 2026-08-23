// ============================================================
// Popup Logic
//
// Reads subtitle data from chrome.storage, renders the list,
// and handles download actions via messages to background.
// ============================================================

import browser from "../utils/browser"
import { getLocaleFlag } from "../utils/languages"
import type { SubtitleItem, EpisodeMetadata, StoredSubtitleData } from "../types"

// ----------------------------------------------------------
// DOM Elements
// ----------------------------------------------------------

const episodePlaceholder = document.getElementById("episode-placeholder")!
const episodeDetails = document.getElementById("episode-details")!
const episodeSeries = document.getElementById("episode-series")!
const episodeTitle = document.getElementById("episode-title")!
const episodeMeta = document.getElementById("episode-meta")!
const subtitleSection = document.getElementById("subtitle-section")!
const subtitleList = document.getElementById("subtitle-list")!
const btnDownloadAll = document.getElementById("btn-download-all") as HTMLButtonElement
const statusIndicator = document.getElementById("status-indicator")!
const statusText = document.getElementById("status-text")!
const filterTabs = document.querySelectorAll(".filter-tab")

// ----------------------------------------------------------
// State
// ----------------------------------------------------------

let currentData: StoredSubtitleData | null = null
let currentFilter: "all" | "subtitle" | "caption" = "all"

// ----------------------------------------------------------
// Render Functions
// ----------------------------------------------------------

function renderEpisodeInfo(episode: EpisodeMetadata) {
    if (!episode.seriesTitle && !episode.episodeTitle && !episode.contentId) {
        episodePlaceholder.style.display = "flex"
        episodeDetails.style.display = "none"
        return
    }

    episodePlaceholder.style.display = "none"
    episodeDetails.style.display = "flex"

    episodeSeries.textContent = episode.seriesTitle || "Unknown Series"
    episodeTitle.textContent = episode.episodeTitle || ""

    const metaParts: string[] = []
    if (episode.seasonNumber) metaParts.push(`Season ${episode.seasonNumber}`)
    if (episode.episodeNumber) metaParts.push(`Episode ${episode.episodeNumber}`)
    if (episode.contentId) metaParts.push(episode.contentId)
    episodeMeta.textContent = metaParts.join(" · ")
}

function renderSubtitleList(subtitles: SubtitleItem[]) {
    const filtered = currentFilter === "all" ? subtitles : subtitles.filter(s => s.type === currentFilter)

    subtitleList.innerHTML = ""

    if (filtered.length === 0) {
        subtitleList.innerHTML = '<div class="empty-state">Tidak ada subtitle untuk filter ini</div>'
        return
    }

    for (const sub of filtered) {
        const item = createSubtitleItem(sub)
        subtitleList.appendChild(item)
    }
}

function createSubtitleItem(sub: SubtitleItem): HTMLElement {
    const item = document.createElement("div")
    item.className = "subtitle-item"
    item.dataset.locale = sub.locale
    item.dataset.type = sub.type

    const flag = getLocaleFlag(sub.locale)

    item.innerHTML = `
    <span class="subtitle-flag">${flag}</span>
    <div class="subtitle-info">
      <div class="subtitle-lang">${sub.languageName}</div>
      <div class="subtitle-detail">
        <span class="subtitle-format-badge ${sub.format}">${sub.format.toUpperCase()}</span>
        <span class="subtitle-type-badge">${sub.type === "caption" ? "Closed Caption" : "Subtitle"}</span>
        <span>${sub.locale}</span>
      </div>
    </div>
    <button class="btn-download-item" title="Download ${sub.languageName}">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
        <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
      </svg>
    </button>
  `

    // Download button handler
    const btn = item.querySelector(".btn-download-item") as HTMLButtonElement
    btn.addEventListener("click", () => downloadSingle(sub, btn))

    return item
}

function updateStatus(count: number) {
    if (count > 0) {
        statusIndicator.className = "status-indicator active"
        statusText.textContent = `${count} subtitle terdeteksi`
        subtitleSection.style.display = "block"
    } else {
        statusIndicator.className = "status-indicator"
        statusText.textContent = "Menunggu data..."
        subtitleSection.style.display = "none"
    }
}

function updateFilterCounts(subtitles: SubtitleItem[]) {
    const allCount = subtitles.length
    const subCount = subtitles.filter(s => s.type === "subtitle").length
    const ccCount = subtitles.filter(s => s.type === "caption").length

    const tabAll = document.getElementById("tab-all")!
    const tabSub = document.getElementById("tab-subtitle")!
    const tabCc = document.getElementById("tab-caption")!

    tabAll.textContent = `Semua (${allCount})`
    tabSub.textContent = `Subtitle (${subCount})`
    tabCc.textContent = `CC (${ccCount})`
}

// ----------------------------------------------------------
// Download Actions
// ----------------------------------------------------------

async function downloadSingle(sub: SubtitleItem, btn: HTMLButtonElement) {
    if (!currentData) return

    btn.classList.add("downloading")
    btn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" class="spin"><path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/></svg>`

    try {
        const response: any = await browser.runtime.sendMessage({
            type: "DOWNLOAD_SUBTITLE",
            data: {
                subtitle: sub,
                episode: currentData.episode
            }
        })

        if (response?.success) {
            btn.classList.remove("downloading")
            btn.classList.add("done")
            btn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>`

            setTimeout(() => {
                btn.classList.remove("done")
                btn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>`
            }, 3000)
        } else {
            throw new Error(response?.error || "Download failed")
        }
    } catch (error) {
        btn.classList.remove("downloading")
        btn.classList.add("error")
        btn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z"/></svg>`

        setTimeout(() => {
            btn.classList.remove("error")
            btn.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>`
        }, 3000)

        console.error("[CR-SubDL] Download error:", error)
    }
}

async function downloadAll() {
    if (!currentData || currentData.subtitles.length === 0) return

    btnDownloadAll.disabled = true
    btnDownloadAll.textContent = "Downloading..."

    try {
        const response: any = await browser.runtime.sendMessage({
            type: "DOWNLOAD_ALL_SUBTITLES",
            data: {
                subtitles: currentData.subtitles,
                episode: currentData.episode,
                filterType: currentFilter
            }
        })

        btnDownloadAll.textContent = response?.message || "Done!"
        setTimeout(() => {
            btnDownloadAll.disabled = false
            btnDownloadAll.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" width="16" height="16">
          <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z" fill="currentColor"/>
        </svg>
        Download Semua
      `
        }, 3000)
    } catch {
        btnDownloadAll.textContent = "Error!"
        btnDownloadAll.disabled = false
        setTimeout(() => {
            btnDownloadAll.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" width="16" height="16">
          <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z" fill="currentColor"/>
        </svg>
        Download Semua
      `
        }, 3000)
    }
}

// ----------------------------------------------------------
// Event Listeners
// ----------------------------------------------------------

// Filter tabs
filterTabs.forEach(tab => {
    tab.addEventListener("click", () => {
        filterTabs.forEach(t => t.classList.remove("active"))
        tab.classList.add("active")
        currentFilter = (tab as HTMLElement).dataset.filter as any
        if (currentData) renderSubtitleList(currentData.subtitles)
    })
})

// Download all button
btnDownloadAll.addEventListener("click", downloadAll)

// Listen for real-time updates from content script
browser.runtime.onMessage.addListener((message: any) => {
    if (message.type === "SUBTITLE_DATA_DETECTED") {
        currentData = {
            subtitles: message.data.subtitles,
            episode: message.data.episode,
            timestamp: Date.now()
        }
        render()
    }
})

// ----------------------------------------------------------
// Render & Init
// ----------------------------------------------------------

function render() {
    if (!currentData || currentData.subtitles.length === 0) {
        updateStatus(0)
        renderEpisodeInfo({
            seriesTitle: "",
            seasonNumber: "",
            episodeNumber: "",
            episodeTitle: "",
            contentId: ""
        })
        return
    }

    renderEpisodeInfo(currentData.episode)
    renderSubtitleList(currentData.subtitles)
    updateFilterCounts(currentData.subtitles)
    updateStatus(currentData.subtitles.length)
}

// Load data on popup open
async function init() {
    try {
        const storage = await browser.storage.local.get("currentSubtitleData")
        if (storage.currentSubtitleData && (storage.currentSubtitleData as StoredSubtitleData).subtitles?.length > 0) {
            currentData = storage.currentSubtitleData as StoredSubtitleData
            render()
        }

        const tabs = await browser.tabs.query({ active: true, currentWindow: true })
        if (tabs[0]?.id) {
            const res: any = await browser.tabs
                .sendMessage(tabs[0].id, { type: "GET_CURRENT_SUBTITLES" })
                .catch(() => null)
            if (res?.data && res.data.subtitles?.length > 0) {
                currentData = res.data as StoredSubtitleData
                render()
            }
        }
    } catch (error) {
        console.error("[CR-SubDL] Failed to load stored data:", error)
        statusText.textContent = "Error loading data"
        statusIndicator.className = "status-indicator error"
    }
}

init()
