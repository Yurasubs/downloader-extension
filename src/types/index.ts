// ============================================================
// Crunchyroll Subtitle Downloader — Type Definitions
// ============================================================

/** Subtitle entry from Crunchyroll Play API response */
export interface CrunchySubtitle {
    format: string
    language: string
    url: string
}

/** Caption entry (closed captions) from Crunchyroll Play API */
export interface CrunchyCaption {
    format: string
    language: string
    url: string
}

/** HardSub entry from Crunchyroll Play API */
export interface CrunchyHardSub {
    hlang: string
    url: string
    quality: string
}

/** Play stream response from cr-play-service */
export interface CrunchyPlayStream {
    assetId: string
    audioLocale: string
    bifs: string
    burnedInLocale: string
    captions: Record<string, CrunchyCaption>
    hardSubs: Record<string, CrunchyHardSub>
    playbackType: string
    subtitles: Record<string, CrunchySubtitle>
    token: string
    url: string
    versions: CrunchyVersion[]
}

/** Version info for different audio dubs */
export interface CrunchyVersion {
    audio_locale: string
    guid: string
    is_premium_only: boolean
    media_guid: string
    original: boolean
    season_guid: string
    variant: string
}

// ============================================================
// Episode Metadata (from /content/v2/cms/ or page intercept)
// ============================================================

export interface EpisodeMetadata {
    seriesTitle: string
    seasonNumber: string
    episodeNumber: string
    episodeTitle: string
    contentId: string
}

// ============================================================
// Extension Internal Types
// ============================================================

/** A downloadable subtitle item shown in the popup */
export interface SubtitleItem {
    locale: string
    languageName: string
    format: string
    url: string
    type: "subtitle" | "caption"
}

/** Data stored in chrome.storage.local per episode */
export interface StoredSubtitleData {
    subtitles: SubtitleItem[]
    episode: EpisodeMetadata
    timestamp: number
}

// ============================================================
// Message Types (between components)
// ============================================================

export type MessageType =
    | "SUBTITLE_DATA_DETECTED"
    | "DOWNLOAD_SUBTITLE"
    | "DOWNLOAD_ALL_SUBTITLES"
    | "GET_CURRENT_SUBTITLES"
    | "SUBTITLE_DATA_RESPONSE"

export interface SubtitleDetectedMessage {
    type: "SUBTITLE_DATA_DETECTED"
    data: {
        subtitles: SubtitleItem[]
        episode: EpisodeMetadata
    }
}

export interface DownloadSubtitleMessage {
    type: "DOWNLOAD_SUBTITLE"
    data: {
        subtitle: SubtitleItem
        episode: EpisodeMetadata
    }
}

export interface DownloadAllSubtitlesMessage {
    type: "DOWNLOAD_ALL_SUBTITLES"
    data: {
        subtitles: SubtitleItem[]
        episode: EpisodeMetadata
        filterType?: "subtitle" | "caption" | "all"
    }
}

export interface GetCurrentSubtitlesMessage {
    type: "GET_CURRENT_SUBTITLES"
}

export interface SubtitleDataResponseMessage {
    type: "SUBTITLE_DATA_RESPONSE"
    data: StoredSubtitleData | null
}

export type ExtensionMessage =
    | SubtitleDetectedMessage
    | DownloadSubtitleMessage
    | DownloadAllSubtitlesMessage
    | GetCurrentSubtitlesMessage
    | SubtitleDataResponseMessage

// ============================================================
// CustomEvent detail for MAIN → ISOLATED world communication
// ============================================================

export interface SubtitleEventDetail {
    subtitles: Record<string, CrunchySubtitle>
    captions: Record<string, CrunchyCaption>
    audioLocale: string
    contentId: string
    versions: CrunchyVersion[]
}

export interface EpisodeEventDetail {
    seriesTitle: string
    seasonNumber: string
    episodeNumber: string
    episodeTitle: string
    contentId: string
}
