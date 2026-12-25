import Testing
@testable import WatchShopping

struct ShoppingLanguageTests {
    @Test func snapshotLanguageWinsOverWatchPreference() {
        let language = ShoppingLanguage(snapshotLanguage: "en", preferredLanguage: "de-DE")
        #expect(language.chooseStore == "Choose a store")
        #expect(language.storeSummary(0) == "0 items left")
        #expect(language.storeSummary(1) == "1 item left")
        #expect(language.storeSummary(6) == "6 items left")
        #expect(language.remaining(6) == "6 left")
        #expect(language.status(isReachable: false) == "Last saved list")
        #expect(language.status(isReachable: true) == "iPhone connected")
        #expect(language.itemState(isChecked: true) == "Checked")
        #expect(language.itemState(isChecked: false) == "Unchecked")
    }

    @Test func oldSnapshotsAndInitialViewsUseTheWatchLanguage() {
        let english = ShoppingLanguage(snapshotLanguage: nil, preferredLanguage: "en-GB")
        #expect(english.title == "Shopping list")
        #expect(english.empty == "No shopping list")
        #expect(english.other == "Other")
        #expect(ShoppingLanguage(snapshotLanguage: nil, preferredLanguage: "fr-FR") == .de)
        let german = ShoppingLanguage(snapshotLanguage: "de", preferredLanguage: "en-US")
        #expect(german.storeSummary(1) == "1 Artikel offen")
        #expect(german.remaining(6) == "6 offen")
    }
}
