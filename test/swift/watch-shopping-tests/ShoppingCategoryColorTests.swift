import Foundation
import SwiftUI
import Testing
@testable import WatchShopping

struct ShoppingCategoryColorTests {
    @Test func keepsCategoryColorAfterCheckingAndSavingAnItem() throws {
        let json = """
        {"id":"1","name":"Apples","quantityLabel":"1 kg","category":"Fruit & vegetables",
         "categoryColor":"#748C5B","isChecked":false}
        """
        let decoder = JSONDecoder()
        var item = try decoder.decode(ShoppingItem.self, from: Data(json.utf8))
        #expect(item.categoryColor == "#748C5B")

        item.isChecked.toggle()
        let saved = try JSONEncoder().encode(item)
        let restored = try decoder.decode(ShoppingItem.self, from: saved)
        #expect(restored.categoryColor == "#748C5B")
        let group = ShoppingCategoryGroup(title: restored.category, items: [restored])
        #expect(group.accentColor == Color(red: 116.0 / 255, green: 140.0 / 255, blue: 91.0 / 255))
    }

    @Test func usesSecondaryColorForMissingOrNullCategoryColor() throws {
        let json = """
        [
          {"id":"1","name":"Apples","quantityLabel":"1 kg","category":"Fruit","isChecked":false},
          {"id":"2","name":"Pears","quantityLabel":"2 kg","category":"Fruit","categoryColor":null,"isChecked":false}
        ]
        """
        let items = try JSONDecoder().decode([ShoppingItem].self, from: Data(json.utf8))
        #expect(items.allSatisfy { $0.categoryColor == nil })
        let group = ShoppingCategoryGroup(title: "Fruit", items: items)
        #expect(group.accentColor == .secondary)
    }
}
