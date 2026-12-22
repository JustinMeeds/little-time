import Foundation
import XCTest
@testable import LittleTimeCore

final class AccessTests: XCTestCase {
    func testFullAccessChangesNothing() {
        let config = TimerConfig(duration: 37 * 60, visualizer: .moon, activity: .bath)
        XCTAssertEqual(config.limited(to: .full), config)
    }

    func testFreeKeepsWhatItCanSetUpItself() {
        for minutes in TimerConfig.presetMinutes {
            let config = TimerConfig(duration: TimeInterval(minutes * 60), visualizer: .clock, activity: nil)
            XCTAssertEqual(config.limited(to: .free), config)
        }
    }

    func testFreeFallsBackToTheClockWithNoActivity() {
        for visualizer in [VisualizerID.drain, .moon] {
            let config = TimerConfig(duration: 5 * 60, visualizer: visualizer, activity: .bed)
            XCTAssertEqual(
                config.limited(to: .free),
                TimerConfig(duration: 5 * 60, visualizer: .clock, activity: nil)
            )
        }
    }

    func testFreeRoundsCustomLengthsToTheNearestPreset() {
        func minutes(_ m: Int) -> Int {
            let config = TimerConfig(duration: TimeInterval(m * 60), visualizer: .clock, activity: nil)
            return Int(config.limited(to: .free).duration / 60)
        }
        XCTAssertEqual(minutes(4), 3) // tie between 3 and 5: the shorter one
        XCTAssertEqual(minutes(7), 5)
        XCTAssertEqual(minutes(8), 10)
        XCTAssertEqual(minutes(60), 15)
    }

    func testFreeResultIsAlwaysAValidTimer() {
        for m in TimerConfig.minMinutes...TimerConfig.maxMinutes {
            let config = TimerConfig(duration: TimeInterval(m * 60), visualizer: .moon, activity: .car)
            let free = config.limited(to: .free)
            XCTAssertTrue(free.isValid)
            XCTAssertEqual(free.limited(to: .free), free)
        }
    }
}

/// The parts of the app project that have to agree with this package but that
/// the compiler can't check. Reads the files next to the package.
final class AppProjectTests: XCTestCase {
    private let ios = URL(fileURLWithPath: #filePath)
        .deletingLastPathComponent().deletingLastPathComponent()
        .deletingLastPathComponent().deletingLastPathComponent()

    func testEveryActivityHasAPicture() {
        for activity in ActivityID.allCases {
            let svg = ios.appendingPathComponent(
                "LittleTime/Assets.xcassets/Activities/\(activity.imageName).imageset/\(activity.imageName).svg"
            )
            XCTAssertTrue(FileManager.default.fileExists(atPath: svg.path), "missing \(svg.path)")
        }
    }

    func testStoreKitTestFileSellsTheProductTheAppAsksFor() throws {
        struct File: Decodable { let products: [Product] }
        struct Product: Decodable { let productID: String; let type: String }
        let data = try Data(contentsOf: ios.appendingPathComponent("LittleTime.storekit"))
        let products = try JSONDecoder().decode(File.self, from: data).products
        XCTAssertEqual(products.map(\.productID), [Access.productID])
        XCTAssertEqual(products.map(\.type), ["NonConsumable"])
    }
}
