// Prikaz web aplikacije Bâtonnage unutar prave iPhone aplikacije.
// Glavna razlika prema Safariju: pokret i orijentaciju (nagib mobitela) odobrava sama aplikacija,
// pa iPhone nikad ne pita – dopuštenje je trajno, za svako pokretanje.
import ExpoModulesCore
import UIKit
import WebKit

final class MotionWebView: ExpoView, WKUIDelegate, WKNavigationDelegate {
  private let webView: WKWebView
  private var currentUrl: String?
  // boja pozadine aplikacije (#140B14): vidi se iza izreza na vrhu i ispod donje trake
  private let pageColor = UIColor(red: 20.0 / 255.0, green: 11.0 / 255.0, blue: 20.0 / 255.0, alpha: 1)

  required init(appContext: AppContext? = nil) {
    let config = WKWebViewConfiguration()
    // trajna pohrana (analize, postavke) kao u pregledniku
    config.websiteDataStore = .default()
    config.allowsInlineMediaPlayback = true
    webView = WKWebView(frame: .zero, configuration: config)
    super.init(appContext: appContext)

    backgroundColor = pageColor
    clipsToBounds = true
    webView.isOpaque = false
    webView.backgroundColor = pageColor
    webView.scrollView.backgroundColor = pageColor
    // stranica sama skrola svoje dijelove; vanjski okvir miruje
    webView.scrollView.contentInsetAdjustmentBehavior = .never
    webView.scrollView.bounces = false
    // povlačenje s ruba za natrag rješava sama aplikacija (bez dvostrukog „natrag”)
    webView.allowsBackForwardNavigationGestures = false
    webView.uiDelegate = self
    webView.navigationDelegate = self
    addSubview(webView)
  }

  // stranica je unutar sigurnog područja (ispod izreza, iznad crte za povratak na početni zaslon)
  override func layoutSubviews() {
    super.layoutSubviews()
    webView.frame = bounds.inset(by: safeAreaInsets)
  }

  override func safeAreaInsetsDidChange() {
    super.safeAreaInsetsDidChange()
    setNeedsLayout()
  }

  func load(_ url: String) {
    guard url != currentUrl, let target = URL(string: url) else { return }
    currentUrl = url
    webView.load(URLRequest(url: target))
  }

  // MARK: - dopuštenja

  // nagib mobitela: uvijek dopušteno, bez ikakvog pitanja
  @available(iOS 15.0, *)
  func webView(
    _ webView: WKWebView,
    requestDeviceOrientationAndMotionPermissionFor origin: WKSecurityOrigin,
    initiatedByFrame frame: WKFrameInfo,
    decisionHandler: @escaping (WKPermissionDecision) -> Void
  ) {
    decisionHandler(.grant)
  }

  // kamera za snimanje etikete: iPhone pita samo jednom (za aplikaciju), stranica ne pita dodatno
  @available(iOS 15.0, *)
  func webView(
    _ webView: WKWebView,
    requestMediaCapturePermissionFor origin: WKSecurityOrigin,
    initiatedByFrame frame: WKFrameInfo,
    type: WKMediaCaptureType,
    decisionHandler: @escaping (WKPermissionDecision) -> Void
  ) {
    decisionHandler(.grant)
  }

  // MARK: - poveznice

  // sve izvan aplikacije (npr. Open Food Facts) otvara se u Safariju
  func webView(
    _ webView: WKWebView,
    decidePolicyFor navigationAction: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    if let target = navigationAction.request.url,
       let scheme = target.scheme, scheme == "http" || scheme == "https",
       let host = target.host, let home = currentUrl.flatMap({ URL(string: $0)?.host }),
       host != home, navigationAction.targetFrame?.isMainFrame ?? true {
      UIApplication.shared.open(target)
      decisionHandler(.cancel)
      return
    }
    decisionHandler(.allow)
  }

  // window.open / target="_blank"
  func webView(
    _ webView: WKWebView,
    createWebViewWith configuration: WKWebViewConfiguration,
    for navigationAction: WKNavigationAction,
    windowFeatures: WKWindowFeatures
  ) -> WKWebView? {
    if let target = navigationAction.request.url {
      UIApplication.shared.open(target)
    }
    return nil
  }

  // ako iOS zbog memorije ugasi sadržaj stranice, učita se ponovno (umjesto praznog ekrana)
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
    webView.reload()
  }

  deinit {
    webView.uiDelegate = nil
    webView.navigationDelegate = nil
  }
}
