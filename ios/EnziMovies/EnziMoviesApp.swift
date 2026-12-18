import SwiftUI
import WebKit

@main
struct EnziMoviesApp: App {
    var body: some Scene {
        WindowGroup {
            EnziView()
                .ignoresSafeArea(.container)
                .preferredColorScheme(.dark)
        }
    }
}

private struct EnziView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> BrowserController {
        BrowserController()
    }

    func updateUIViewController(_ controller: BrowserController, context: Context) {}
}

final class BrowserController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        let spinner = UIActivityIndicatorView(style: .large)
        spinner.center = view.center
        spinner.autoresizingMask = [.flexibleWidth, .flexibleHeight, .flexibleTopMargin, .flexibleBottomMargin]
        view.addSubview(spinner)
        spinner.startAnimating()

        guard let rulesURL = Bundle.main.url(forResource: "BlockRules", withExtension: "json"),
              let rules = try? String(contentsOf: rulesURL, encoding: .utf8) else {
            showError("The player filters are missing. Rebuild the iOS bundle.")
            return
        }
        // Install filters before creating the browser so the first request is covered.
        WKContentRuleListStore.default().compileContentRuleList(
            forIdentifier: "EnziPlayer", encodedContentRuleList: rules
        ) { [weak self] list, error in
            spinner.stopAnimating()
            guard let list else {
                self?.showError(error?.localizedDescription ?? "Could not load player filters.")
                return
            }
            self?.startBrowser(filters: list)
        }
    }

    private func startBrowser(filters: WKContentRuleList) {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(BundledSite(), forURLScheme: "enzi")
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        config.allowsInlineMediaPlayback = true
        config.allowsPictureInPictureMediaPlayback = true
        config.userContentController.add(filters)
        config.userContentController.addScriptMessageHandler(MediaSaver(), contentWorld: .page, name: "saveMedia")
        let browser = WKWebView(frame: view.bounds, configuration: config)
        browser.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        browser.isOpaque = false
        browser.backgroundColor = .black
        browser.scrollView.contentInsetAdjustmentBehavior = .never
        browser.allowsLinkPreview = false
        browser.navigationDelegate = self
        browser.uiDelegate = self
        view.addSubview(browser)
        browser.load(URLRequest(url: NavigationPolicy.home))
    }

    private func showError(_ message: String) {
        let label = UILabel(frame: view.bounds.insetBy(dx: 24, dy: 24))
        label.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        label.numberOfLines = 0
        label.textColor = .white
        label.textAlignment = .center
        label.text = message
        view.addSubview(label)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        // A nil target is a new window. Never hand navigations to UIApplication.
        guard let target = action.targetFrame, !action.shouldPerformDownload,
              action.navigationType != .linkActivated,
              NavigationPolicy.allows(action.request.url, mainFrame: target.isMainFrame),
              !target.isMainFrame || action.sourceFrame.isMainFrame else {
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        // Check the final destination again after HTTP redirects.
        let allowed = NavigationPolicy.allows(response.response.url, mainFrame: response.isForMainFrame)
        decisionHandler(allowed && response.canShowMIMEType ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        nil
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        guard frame.isMainFrame, presentedViewController == nil else {
            completionHandler(false)
            return
        }
        let alert = UIAlertController(title: "Enzi Movies", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(alert, animated: true)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.load(URLRequest(url: NavigationPolicy.home))
    }
}

// A custom scheme doesn't have the Home Screen app's service worker cache.
// Store direct downloads in Files so large movies never become JavaScript blobs.
@MainActor
private final class MediaSaver: NSObject, WKScriptMessageHandlerWithReply {
    private var pending: Task<Void, Never>?

    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame,
              message.frameInfo.request.url == NavigationPolicy.home,
              let value = message.body as? String else {
            replyHandler(nil, "Only Enzi can save media.")
            return
        }
        if value == "cancel" {
            pending?.cancel()
            replyHandler(nil, nil)
            return
        }
        guard pending == nil, let url = URL(string: value), url.scheme == "https",
              url.host != nil, url.user == nil, url.password == nil,
              url.pathExtension.lowercased() != "m3u8" else {
            replyHandler(nil, "Choose a direct HTTPS media file.")
            return
        }
        pending = Task {
            defer { pending = nil }
            do {
                let (temp, response) = try await URLSession.shared.download(from: url)
                defer { try? FileManager.default.removeItem(at: temp) }
                try Task.checkCancellation()
                guard let http = response as? HTTPURLResponse, http.statusCode == 200,
                      http.url?.scheme == "https", let type = http.mimeType,
                      type.hasPrefix("video/") || type.hasPrefix("audio/"),
                      !type.contains("mpegurl") else {
                    replyHandler(nil, "This link did not return a complete media file.")
                    return
                }
                let folder = URL.documentsDirectory
                let name = response.suggestedFilename ?? "Video.mp4"
                let filename = (name as NSString).lastPathComponent
                let destination = folder.appendingPathComponent(String(UUID().uuidString.prefix(8)) + "-" + filename)
                try FileManager.default.moveItem(at: temp, to: destination)
                replyHandler(destination.lastPathComponent, nil)
            } catch {
                replyHandler(nil, error.localizedDescription)
            }
        }
    }
}
