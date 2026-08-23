// ============================================================
// Crunchyroll Fetch Interceptor (MAIN World Content Script)
//
// Runs in the page's context (MAIN world) to intercept
// fetch() and XHR calls to Crunchyroll's play service API.
// Extracts subtitle/caption data and dispatches CustomEvents
// for the content script (ISOLATED world) to pick up.
// ============================================================

;(() => {
    // Prevent double-injection
    const MARKER = "__CR_SUBTITLE_DL_INJECTED__"
    if ((window as any)[MARKER]) return

    const CONTENT_API_PATTERN = "/content/v2/cms/"
    const OBJECTS_API_PATTERN = "/objects/"

    const EVENT_SUBTITLE = "cr-subtitle-dl:subtitles"
    const EVENT_EPISODE = "cr-subtitle-dl:episode"

    // ----------------------------------------------------------
    // Helpers
    // ----------------------------------------------------------

    function isPotentialSubUrl(url: string): boolean {
        const u = url.toLowerCase()
        return (
            u.includes("cr-play-service") ||
            u.includes("/play") ||
            u.includes("/playback") ||
            u.includes("/cms/v2/") ||
            u.includes("/streams") ||
            u.includes("/objects/")
        )
    }

    function isContentApiUrl(url: string): boolean {
        return url.includes(CONTENT_API_PATTERN) || url.includes(OBJECTS_API_PATTERN)
    }

    function extractContentId(url: string): string {
        const match = url.match(/(?:\/v\d+\/|\/watch\/|\/objects\/|\/cms\/v2\/)([A-Z0-9]+)/i)
        return match?.[1] || ""
    }

    function dispatchSubtitleEvent(data: any) {
        window.dispatchEvent(
            new CustomEvent(EVENT_SUBTITLE, {
                detail: JSON.parse(JSON.stringify(data))
            })
        )
    }

    function dispatchEpisodeEvent(data: any) {
        window.dispatchEvent(
            new CustomEvent(EVENT_EPISODE, {
                detail: JSON.parse(JSON.stringify(data))
            })
        )
    }

    function inspectAndProcess(body: any, url: string) {
        if (!body || typeof body !== "object") return

        // Look for subtitles and captions anywhere in response
        const subs = body.subtitles || body.meta?.subtitles || body.streams?.subtitles || body.data?.subtitles
        const caps = body.captions || body.meta?.captions || body.streams?.captions || body.data?.captions
        const audioLoc = body.audioLocale || body.audio_locale || body.meta?.audio_locale || body.meta?.audioLocale

        if (subs || caps) {
            const contentId = extractContentId(url)
            console.log("[CR-SubDL] Subtitle data detected:", {
                subtitles: Object.keys(subs || {}),
                captions: Object.keys(caps || {}),
                audioLocale: audioLoc,
                contentId
            })

            dispatchSubtitleEvent({
                subtitles: subs || {},
                captions: caps || {},
                audioLocale: audioLoc || "",
                contentId,
                versions: body.versions || body.meta?.versions || []
            })
        }

        // Check for episode data
        processContentResponse(body)
    }

    function processContentResponse(body: any) {
        try {
            if (!body || typeof body !== "object") return

            const items = body.data || body.items || []
            if (!Array.isArray(items) || items.length === 0) return

            for (const item of items) {
                if (item.type === "episode" || item.__class__ === "episode") {
                    const meta = item.episode_metadata || item
                    dispatchEpisodeEvent({
                        seriesTitle: meta.series_title || item.series_title || "",
                        seasonNumber: String(meta.season_number || item.season_number || ""),
                        episodeNumber: String(meta.episode_number || meta.episode || item.episode_number || ""),
                        episodeTitle: item.title || meta.title || "",
                        contentId: item.id || ""
                    })
                    break
                }
            }
        } catch (error) {
            console.warn("[CR-SubDL] Failed to process content response:", error)
        }
    }

    // ----------------------------------------------------------
    // Intercept fetch()
    // ----------------------------------------------------------

    const nativeFetch = window.fetch

    if (typeof nativeFetch === "function") {
        ;(window as any).fetch = function (...args: Parameters<typeof fetch>) {
            const request = args[0]
            const url =
                typeof request === "string" ? request : request instanceof Request ? request.url : String(request)

            const response = nativeFetch.apply(this, args)

            if (isPotentialSubUrl(url) || isContentApiUrl(url)) {
                response.then(async res => {
                    try {
                        const cloned = res.clone()
                        const body = await cloned.json()
                        inspectAndProcess(body, url)
                    } catch {
                        // ignore non-json
                    }
                })
            }

            return response
        }
    }

    // ----------------------------------------------------------
    // Intercept XMLHttpRequest
    // ----------------------------------------------------------

    const XHR = window.XMLHttpRequest

    if (typeof XHR === "function") {
        const prototype = XHR.prototype
        const nativeOpen = prototype.open

        if (typeof nativeOpen === "function") {
            prototype.open = function (method: string, input: string | URL, ...args: any[]) {
                const result = (nativeOpen as any).call(this, method, input, ...args)
                const url = String(input)

                if (isPotentialSubUrl(url) || isContentApiUrl(url)) {
                    this.addEventListener("load", function () {
                        try {
                            let body: any
                            if (this.responseType === "" || this.responseType === "text") {
                                body = JSON.parse(this.responseText)
                            } else if (this.responseType === "json") {
                                body = this.response
                            }

                            if (body) {
                                inspectAndProcess(body, url)
                            }
                        } catch {
                            // ignore parse errors
                        }
                    })
                }

                return result
            }
        }
    }

    // ----------------------------------------------------------
    // Also try to extract episode info from the page URL & DOM
    // ----------------------------------------------------------

    function extractEpisodeFromUrl() {
        const url = window.location.href
        const watchMatch = url.match(/\/watch\/([A-Z0-9]+)(?:\/([^?#]+))?/i)
        if (watchMatch) {
            const contentId = watchMatch[1]
            const slug = watchMatch[2] || ""
            const parts = slug ? slug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase()) : ""

            const updateEpisodeInfo = () => {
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

                const titleText = titleEl?.textContent?.trim() || parts || docTitle
                const seriesText = seriesEl?.textContent?.trim() || ""

                let seasonNum = ""
                let epNum = ""
                const epMatch = (titleText + " " + docTitle).match(/S(\d+)\s*E(\d+)|E(?:pisode)?\s*(\d+)/i)
                if (epMatch) {
                    seasonNum = epMatch[1] || ""
                    epNum = epMatch[2] || epMatch[3] || ""
                }

                dispatchEpisodeEvent({
                    seriesTitle: seriesText,
                    seasonNumber: seasonNum,
                    episodeNumber: epNum,
                    episodeTitle: titleText,
                    contentId: contentId
                })
            }

            updateEpisodeInfo()
            setTimeout(updateEpisodeInfo, 1000)
            setTimeout(updateEpisodeInfo, 2500)
        }
    }

    // Run on page load and navigation
    extractEpisodeFromUrl()

    // Watch for SPA navigation
    const pushState = history.pushState
    const replaceState = history.replaceState

    history.pushState = function (...args) {
        const result = pushState.apply(this, args)
        extractEpisodeFromUrl()
        return result
    }

    history.replaceState = function (...args) {
        const result = replaceState.apply(this, args)
        extractEpisodeFromUrl()
        return result
    }

    window.addEventListener("popstate", extractEpisodeFromUrl)

    ;(window as any)[MARKER] = true
    console.log("[CR-SubDL] Crunchyroll Subtitle Downloader interceptor loaded")
})()
