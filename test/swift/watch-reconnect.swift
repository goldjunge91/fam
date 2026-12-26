import Foundation

private enum WCSessionActivationState { case inactive, activated }
private protocol WCSessionDelegate: AnyObject {
  func sessionWatchStateDidChange(_ session: WCSession)
}
extension WCSessionDelegate {
  func sessionWatchStateDidChange(_ session: WCSession) {}
}

private final class WCSession {
  static let `default` = WCSession()
  static func isSupported() -> Bool { true }
  var isWatchAppInstalled = false
  var isPaired = true
  var activationState = WCSessionActivationState.activated
  weak var delegate: WCSessionDelegate?
  var snapshots: [String] = []
  func activate() {}
  func updateApplicationContext(_ context: [String: String]) throws {
    if isPaired && isWatchAppInstalled, let json = context["snapshot"] {
      snapshots.append(json)
    }
  }
}

// INSERT_SENDER

extension WatchSnapshotTransfer {
  func drain() { queue.sync {} }
}

private let sender = WatchSnapshotTransfer.shared
private let watch = WCSession.default
func verify(_ expected: [String], _ label: String) {
  sender.drain()
  if watch.snapshots != expected {
    print("Watch FEHLGESCHLAGEN", label)
    exit(1)
  }
}
sender.publish("old")
sender.publish("latest")
verify([], "fehlende Installation")
watch.isWatchAppInstalled = true
watch.delegate?.sessionWatchStateDidChange(watch)
verify(["latest"], "erneuter Versand ohne neue Eingabe")
watch.isPaired = false
watch.delegate?.sessionWatchStateDidChange(watch)
sender.publish("next")
verify(["latest"], "entkoppelt")
watch.isPaired = true
watch.activationState = .inactive
watch.delegate?.sessionWatchStateDidChange(watch)
verify(["latest"], "inaktiv")
watch.activationState = .activated
sender.session(watch, activationDidCompleteWith: .activated, error: nil)
verify(["latest", "next"], "erneute Aktivierung")
watch.delegate?.sessionWatchStateDidChange(WCSession())
verify(["latest", "next"], "fremde Sitzung")
print("Watch BESTANDEN · sechs Zustände")
