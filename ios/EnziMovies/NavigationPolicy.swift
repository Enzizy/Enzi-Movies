import Foundation

enum NavigationPolicy {
    static let home = URL(string: "enzi://app/index.html")!

    // This list applies only to document navigations. Video segments, subtitles
    // and metadata may come from other CDNs and use WebKit's resource filters.
    private static let frameHosts: Set<String> = [
        "embed.vidrift.net", "vidfast.vc", "vidnest.fun", "aether.ist",
        "player.vidlove.cc", "www.youtube-nocookie.com"
    ]

    static func allows(_ url: URL?, mainFrame: Bool) -> Bool {
        guard let url else { return false }
        if mainFrame { return url == home }
        if url.absoluteString == "about:blank" || url.absoluteString == "about:srcdoc" { return true }
        guard url.scheme?.lowercased() == "https", let host = url.host?.lowercased(),
              url.user == nil, url.password == nil, url.port == nil || url.port == 443 else {
            return false
        }
        return frameHosts.contains(host)
    }
}
