// Izvorni modul: prikaz MotionWebView sa svojstvom `url` (adresa web aplikacije).
import ExpoModulesCore

public final class MotionWebViewModule: Module {
  public func definition() -> ModuleDefinition {
    Name("MotionWebView")

    View(MotionWebView.self) {
      Prop("url") { (view: MotionWebView, url: String) in
        view.load(url)
      }
    }
  }
}
