import Foundation
import WebKit

let home = NavigationPolicy.home
precondition(NavigationPolicy.allows(home, mainFrame: true))
precondition(!NavigationPolicy.allows(home, mainFrame: false))
for url in ["https://vidfast.vc/movie/961", "https://vidnest.fun/tv/1/1/1",
            "https://embed.vidrift.net/embed/movie/961", "https://www.youtube-nocookie.com/embed/video"] {
    precondition(NavigationPolicy.allows(URL(string: url), mainFrame: false), url)
    precondition(!NavigationPolicy.allows(URL(string: url), mainFrame: true), url)
}
for url in ["shopee://product/123", "tiktok://video/123", "itms-apps://apps.apple.com/app/123",
            "https://www.tiktok.com/", "https://shopee.ph/", "https://vidfast.vc.evil.example/",
            "https://vidfast.vc@shop.example/", "https://vidfast.vc:8080/", "http://vidfast.vc/",
            "file:///private/test", "enzi://app/other", "javascript:alert(1)"] {
    precondition(!NavigationPolicy.allows(URL(string: url), mainFrame: false), url)
    precondition(!NavigationPolicy.allows(URL(string: url), mainFrame: true), url)
}
print("Navigation policy passed")

let rules = try String(contentsOfFile: "ios/EnziMovies/BlockRules.json", encoding: .utf8)
WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "EnziBuildTest",
                                                      encodedContentRuleList: rules) { list, error in
    guard list != nil else { fatalError("Invalid WebKit rules: \(String(describing: error))") }
    print("WebKit accepted the content filters")
    exit(0)
}
RunLoop.main.run(until: Date().addingTimeInterval(30))
fatalError("Timed out compiling filters")
