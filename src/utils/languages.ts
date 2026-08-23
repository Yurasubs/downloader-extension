// ============================================================
// Language Locale Mapping
// Maps Crunchyroll locale codes to human-readable language names
// ============================================================

const LOCALE_MAP: Record<string, string> = {
    "": "None",
    "en-US": "English (US)",
    "en-GB": "English (UK)",
    "en-IN": "English (India)",
    "es-LA": "Spanish (Latin America)",
    "es-419": "Spanish (Latin America)",
    "es-ES": "Spanish (Spain)",
    "es-MX": "Spanish (Mexico)",
    "pt-BR": "Portuguese (Brazil)",
    "pt-PT": "Portuguese (Portugal)",
    "fr-FR": "French",
    "de-DE": "German",
    "ar-ME": "Arabic",
    "ar-SA": "Arabic (Saudi Arabia)",
    "it-IT": "Italian",
    "ru-RU": "Russian",
    "tr-TR": "Turkish",
    "hi-IN": "Hindi",
    "zh-CN": "Chinese (Simplified)",
    "zh-TW": "Chinese (Traditional)",
    "zh-HK": "Chinese (Hong Kong)",
    "ko-KR": "Korean",
    "ja-JP": "Japanese",
    "id-ID": "Indonesian",
    "ms-MY": "Malay",
    "th-TH": "Thai",
    "vi-VN": "Vietnamese",
    "pl-PL": "Polish",
    "nl-NL": "Dutch",
    "sv-SE": "Swedish",
    "no-NO": "Norwegian",
    "fi-FI": "Finnish",
    "da-DK": "Danish",
    "ro-RO": "Romanian",
    "cs-CZ": "Czech",
    "hu-HU": "Hungarian",
    "uk-UA": "Ukrainian",
    "ta-IN": "Tamil",
    "te-IN": "Telugu",
    "fil-PH": "Filipino",
    "ca-ES": "Catalan"
}

/**
 * Get human-readable language name from locale code.
 * Falls back to the locale code itself if not found.
 */
export function getLanguageName(locale: string): string {
    return LOCALE_MAP[locale] || locale
}

/**
 * Get a short language code for display (e.g., "en" from "en-US")
 */
export function getShortCode(locale: string): string {
    return locale.split("-")[0] || locale
}

/**
 * Get flag emoji for a locale (best-effort mapping)
 */
export function getLocaleFlag(locale: string): string {
    const flagMap: Record<string, string> = {
        "en-US": "🇺🇸",
        "en-GB": "🇬🇧",
        "en-IN": "🇮🇳",
        "es-LA": "🇲🇽",
        "es-419": "🇲🇽",
        "es-ES": "🇪🇸",
        "pt-BR": "🇧🇷",
        "pt-PT": "🇵🇹",
        "fr-FR": "🇫🇷",
        "de-DE": "🇩🇪",
        "ar-ME": "🇸🇦",
        "ar-SA": "🇸🇦",
        "it-IT": "🇮🇹",
        "ru-RU": "🇷🇺",
        "tr-TR": "🇹🇷",
        "hi-IN": "🇮🇳",
        "zh-CN": "🇨🇳",
        "zh-TW": "🇹🇼",
        "ko-KR": "🇰🇷",
        "ja-JP": "🇯🇵",
        "id-ID": "🇮🇩",
        "th-TH": "🇹🇭",
        "vi-VN": "🇻🇳",
        "pl-PL": "🇵🇱",
        "ms-MY": "🇲🇾",
        "nl-NL": "🇳🇱",
        "sv-SE": "🇸🇪",
        "fi-FI": "🇫🇮",
        "ro-RO": "🇷🇴",
        "uk-UA": "🇺🇦"
    }
    return flagMap[locale] || "🌐"
}

export { LOCALE_MAP }
