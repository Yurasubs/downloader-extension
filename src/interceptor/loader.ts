// ============================================================
// Interceptor Loader
// Injects the MAIN world interceptor script into the page
// Runs from ISOLATED world content script context
// ============================================================

import browser from "../utils/browser"

;(() => {
    // Prevent double injection
    if (document.documentElement.hasAttribute("cr-subdl-interceptor")) return

    const script = document.createElement("script")
    script.src = browser.runtime.getURL("index.js")
    script.dataset.crSubDl = "1"
    script.onload = script.onerror = () => script.remove()

    document.documentElement.setAttribute("cr-subdl-interceptor", "1")
    ;(document.head || document.documentElement).appendChild(script)
})()
