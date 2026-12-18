import WebKit

// Serve only the web build shipped in the application. The player never gets
// access to a file URL, the Documents directory, or a local HTTP listener.
final class BundledSite: NSObject, WKURLSchemeHandler {
    private let types = [
        "html": "text/html", "js": "text/javascript", "css": "text/css",
        "woff2": "font/woff2", "png": "image/png", "svg": "image/svg+xml",
        "webmanifest": "application/manifest+json"
    ]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.host == "app",
              let root = Bundle.main.resourceURL?.appendingPathComponent("Web", isDirectory: true),
              let type = types[url.pathExtension] else {
            task.didFailWithError(URLError(.badURL))
            return
        }
        let file = root.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let response = URLResponse(url: url, mimeType: type, expectedContentLength: data.count,
                                   textEncodingName: type.hasPrefix("text/") ? "utf-8" : nil)
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {
        // Local reads finish synchronously in start.
    }
}
