import SwiftUI

private struct ShoppingLanguageKey: EnvironmentKey {
    static let defaultValue = ShoppingLanguage(snapshotLanguage: nil)
}

private extension EnvironmentValues {
    var shoppingLanguage: ShoppingLanguage {
        get { self[ShoppingLanguageKey.self] }
        set { self[ShoppingLanguageKey.self] = newValue }
    }
}

struct ContentView: View {
    @StateObject private var store: ShoppingWatchStore
    @State private var selectedStoreID: String?

    init(store: ShoppingWatchStore = ShoppingWatchStore()) {
        _store = StateObject(wrappedValue: store)
    }

    var body: some View {
        NavigationStack {
            if !store.hasLoadedSnapshot {
                LoadingShoppingListView()
            } else if store.snapshot.selectableStores.isEmpty {
                EmptyShoppingListView()
            } else if let selectedStore {
                ShoppingListView(
                    shoppingStore: selectedStore,
                    isReachable: store.isReachable,
                    onToggle: { itemID in
                        store.toggle(itemID: itemID, in: selectedStore.id)
                    },
                    onChooseAnotherStore: { selectedStoreID = nil },
                )
            } else {
                StoreSelectionView(
                    stores: store.snapshot.selectableStores,
                    onSelect: { selectedStoreID = $0 },
                )
            }
        }
        .environment(\.shoppingLanguage, store.snapshot.displayLanguage)
    }

    private var selectedStore: ShoppingStore? {
        guard let selectedStoreID else { return nil }
        return store.snapshot.selectableStores.first { $0.id == selectedStoreID }
    }
}

private struct LoadingShoppingListView: View {
    @Environment(\.shoppingLanguage) private var language

    var body: some View {
        VStack(spacing: 8) {
            ProgressView()
            Text(language.loading)
                .font(.headline)
            Text(language.openApp)
                .font(.caption)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
        }
        .padding()
        .navigationTitle(language.title)
    }
}

private struct StoreSelectionView: View {
    @Environment(\.shoppingLanguage) private var language
    let stores: [ShoppingStore]
    let onSelect: (String) -> Void

    var body: some View {
        List {
            Section {
                ForEach(stores) { shoppingStore in
                    let summary = language.storeSummary(shoppingStore.openCount)
                    Button {
                        onSelect(shoppingStore.id)
                    } label: {
                        HStack {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(shoppingStore.name)
                                    .font(.headline)
                                Text(summary)
                                    .font(.caption2)
                                    .foregroundStyle(.secondary)
                            }

                            Spacer(minLength: 0)
                            Image(systemName: "chevron.right")
                                .font(.caption.weight(.semibold))
                                .foregroundStyle(.secondary)
                        }
                        .padding(.vertical, 4)
                    }
                    .buttonStyle(.plain)
                    .watchGlass()
                    .accessibilityLabel("\(shoppingStore.name), \(summary)")
                }
            } header: {
                Text(language.chooseStore)
            }
        }
        .navigationTitle(language.shopping)
    }
}

private struct ShoppingListView: View {
    @Environment(\.shoppingLanguage) private var language
    let shoppingStore: ShoppingStore
    let isReachable: Bool
    let onToggle: (String) -> Void
    let onChooseAnotherStore: () -> Void

    var body: some View {
        List {
            progressSection
            categorySections
        }
        .navigationTitle(shoppingStore.name)
    }

    private var progressSection: some View {
        Section {
            Button(language.stores, action: onChooseAnotherStore)
                .accessibilityLabel(language.switchStore)

            ShoppingProgressView(
                snapshot: snapshot,
                isReachable: isReachable,
            )
        }
    }

    private var categorySections: some View {
        ForEach(snapshot.categoryGroups) { group in
            ShoppingCategorySection(group: group, onToggle: onToggle)
        }
    }

    private var snapshot: ShoppingSnapshot {
        ShoppingSnapshot(
            language: language.rawValue,
            storeName: shoppingStore.name,
            updatedAt: .now,
            items: shoppingStore.items,
        )
    }
}

private struct ShoppingCategorySection: View {
    let group: ShoppingCategoryGroup
    let onToggle: (String) -> Void

    var body: some View {
        Section {
            ForEach(group.items) { item in
                ShoppingItemRow(item: item) {
                    onToggle(item.id)
                }
            }
        } header: {
            HStack(spacing: 6) {
                Capsule()
                    .fill(group.accentColor)
                    .frame(width: 4, height: 14)
                    .accessibilityHidden(true)
                Text(group.title)
                    .font(.headline)
                    .foregroundStyle(group.accentColor)
            }
        }
    }
}

private extension View {
    func watchGlass() -> some View {
        if #available(watchOS 26.0, *) {
            return AnyView(glassEffect(.regular, in: .capsule))
        } else {
            return AnyView(background(.ultraThinMaterial, in: Capsule()))
        }
    }
}

private struct ShoppingProgressView: View {
    @Environment(\.shoppingLanguage) private var language
    let snapshot: ShoppingSnapshot
    let isReachable: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(language.remaining(snapshot.openCount))
                    .font(.headline)
                Spacer()
                Text("\(snapshot.checkedCount)/\(snapshot.items.count)")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }

            ProgressView(value: snapshot.progress)
                .tint(.accentColor)

            HStack(spacing: 4) {
                SyncStatusView(isReachable: isReachable)
                Text(language.status(isReachable: isReachable))
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            }
        }
    }
}

private struct ShoppingItemRow: View {
    @Environment(\.shoppingLanguage) private var language
    let item: ShoppingItem
    let onToggle: () -> Void

    var body: some View {
        Button(action: onToggle) {
            HStack(spacing: 8) {
                Capsule()
                    .fill(item.categoryColor.map(Color.fromHex) ?? .secondary)
                    .frame(width: 3)
                    .accessibilityHidden(true)

                Image(systemName: item.isChecked ? "checkmark.circle.fill" : "circle")
                    .foregroundStyle(item.isChecked ? .green : .secondary)

                VStack(alignment: .leading, spacing: 2) {
                    Text(item.name)
                        .font(.body)
                        .foregroundStyle(item.isChecked ? .secondary : .primary)
                        .strikethrough(item.isChecked)
                        .lineLimit(2)

                    if !item.quantityLabel.isEmpty {
                        Text(item.quantityLabel)
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                    }
                }

                Spacer(minLength: 0)
            }
        }
        .buttonStyle(.plain)
        .accessibilityLabel(item.accessibilityLabel)
        .accessibilityValue(language.itemState(isChecked: item.isChecked))
    }
}

private struct SyncStatusView: View {
    let isReachable: Bool

    var body: some View {
        Image(systemName: isReachable ? "iphone.and.arrow.forward" : "iphone.slash")
            .foregroundStyle(isReachable ? .green : .secondary)
            .accessibilityHidden(true)
    }
}

private struct EmptyShoppingListView: View {
    @Environment(\.shoppingLanguage) private var language

    var body: some View {
        VStack(spacing: 8) {
            Image(systemName: "cart")
                .font(.title2)
                .foregroundStyle(.secondary)
            Text(language.empty)
                .font(.headline)
            Text(language.syncHint)
                .font(.caption)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
        }
        .padding()
        .navigationTitle(language.title)
    }
}

struct ContentView_Previews: PreviewProvider {
    static var previews: some View {
        ContentView(
            store: ShoppingWatchStore(
                snapshot: .preview,
                activatesSession: false,
            ),
        )
    }
}
