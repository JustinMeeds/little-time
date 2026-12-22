import Foundation
import Observation
import StoreKit

/// The one-time "Full Access" unlock, same shape as Little Look's: a StoreKit 2
/// non-consumable, bought only from Parent Settings. What it unlocks is decided
/// in LittleTimeCore/Access.swift, not here.
///
/// StoreKit's entitlements are the source of truth. The UserDefaults flag only
/// lets the right screen show at launch, before StoreKit answers. Everything
/// fails soft: with no store or no product, the app stays a free timer.
@MainActor
@Observable
final class PurchaseManager {
    private static let cacheKey = "littletime.fullAccess"

    private var entitled: Bool
    private var product: Product?
    private(set) var isWorking = false
    /// One calm sentence for the parent, or nil.
    private(set) var message: String?

    @ObservationIgnored private var updatesTask: Task<Void, Never>?

    init() {
        entitled = UserDefaults.standard.bool(forKey: Self.cacheKey)
    }

    /// In the parent's own currency, or nil while the store can't be reached.
    var price: String? { product?.displayPrice }

    var access: Access {
        #if DEBUG
        // Launch argument for screenshots and layout checks, e.g.
        // `-littletime.debugAccess full`. Not compiled into Release.
        switch UserDefaults.standard.string(forKey: "littletime.debugAccess") {
        case "full": return .full
        case "free": return .free
        default: break
        }
        #endif
        return entitled ? .full : .free
    }

    /// Call once at launch.
    func start() async {
        listenForTransactions()
        await refreshEntitlements()
        await loadProduct()
    }

    /// Also called when Parent Settings opens, in case launch was offline.
    func loadProduct() async {
        guard product == nil else { return }
        product = try? await Product.products(for: [Access.productID]).first
    }

    func purchase() async {
        guard let product, !isWorking else { return }
        message = nil
        isWorking = true
        defer { isWorking = false }
        do {
            switch try await product.purchase() {
            case let .success(.verified(transaction)):
                setEntitled(true)
                await transaction.finish()
            case .success(.unverified):
                // Never treat an unverified transaction as unlocked.
                message = "That purchase couldn’t be verified."
            case .pending:
                message = "Your purchase is waiting for approval."
            case .userCancelled:
                break
            @unknown default:
                break
            }
        } catch {
            message = "Something went wrong with the purchase. Please try again."
        }
    }

    func restore() async {
        guard !isWorking else { return }
        message = nil
        isWorking = true
        defer { isWorking = false }
        do {
            try await AppStore.sync()
            await refreshEntitlements()
            if !entitled { message = "No previous purchase was found to restore." }
        } catch StoreKitError.userCancelled {
            // Closing Apple's sign-in sheet isn't an error.
        } catch {
            message = "Couldn’t restore purchases. Please try again."
        }
    }

    private func refreshEntitlements() async {
        var found = false
        for await result in Transaction.currentEntitlements {
            if case let .verified(transaction) = result,
               transaction.productID == Access.productID,
               transaction.revocationDate == nil {
                found = true
            }
        }
        setEntitled(found)
    }

    /// Purchases finished elsewhere: Ask to Buy approvals, other devices, refunds.
    private func listenForTransactions() {
        updatesTask?.cancel()
        updatesTask = Task { [weak self] in
            for await update in Transaction.updates {
                guard let self else { return }
                guard case let .verified(transaction) = update else { continue }
                await self.refreshEntitlements()
                if self.entitled { self.message = nil }
                await transaction.finish()
            }
        }
    }

    private func setEntitled(_ value: Bool) {
        if entitled != value { entitled = value }
        UserDefaults.standard.set(value, forKey: Self.cacheKey)
    }
}
