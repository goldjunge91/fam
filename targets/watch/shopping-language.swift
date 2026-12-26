import Foundation

enum ShoppingLanguage: String {
    case de, en

    // Older snapshots and the initial loading screen have no iPhone language yet.
    init(snapshotLanguage: String?, preferredLanguage: String? = Locale.preferredLanguages.first) {
        let code = Locale(identifier: snapshotLanguage ?? preferredLanguage ?? "de").language.languageCode
        self = code == "en" ? .en : .de
    }

    var title: String { self == .en ? "Shopping list" : "Einkaufsliste" }
    var loading: String { self == .en ? "Loading shopping list" : "Einkaufsliste wird geladen" }
    var openApp: String { self == .en ? "Open the app on your iPhone." : "Bitte öffne die App auf dem iPhone." }
    var empty: String { self == .en ? "No shopping list" : "Keine Einkaufsliste" }
    var syncHint: String {
        self == .en ? "The list syncs from your iPhone." : "Die Liste wird vom iPhone synchronisiert."
    }
    var shopping: String { self == .en ? "Shopping" : "Einkaufen" }
    var chooseStore: String { self == .en ? "Choose a store" : "Markt auswählen" }
    var stores: String { self == .en ? "Stores" : "Märkte" }
    var switchStore: String { self == .en ? "Choose another store" : "Anderen Markt auswählen" }
    var other: String { self == .en ? "Other" : "Sonstiges" }

    func storeSummary(_ count: Int) -> String {
        if self == .de { return "\(count) Artikel offen" }
        return count == 1 ? "1 item left" : "\(count) items left"
    }

    func remaining(_ count: Int) -> String {
        self == .en ? "\(count) left" : "\(count) offen"
    }

    func status(isReachable: Bool) -> String {
        if self == .en { return isReachable ? "iPhone connected" : "Last saved list" }
        return isReachable ? "iPhone verbunden" : "Letzter lokaler Stand"
    }

    func itemState(isChecked: Bool) -> String {
        if self == .en { return isChecked ? "Checked" : "Unchecked" }
        return isChecked ? "Erledigt" : "Offen"
    }
}
