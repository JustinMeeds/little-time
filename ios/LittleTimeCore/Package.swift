// swift-tools-version:6.0
// The timer's pure logic, kept free of UIKit/SwiftUI so it builds and tests
// with plain `swift test` on macOS or Linux. The app target compiles these
// same files directly (see ios/README.md), so there is one copy of the rules.
import PackageDescription

let package = Package(
    name: "LittleTimeCore",
    platforms: [.iOS(.v18), .macOS(.v14)],
    products: [
        .library(name: "LittleTimeCore", targets: ["LittleTimeCore"]),
    ],
    targets: [
        .target(name: "LittleTimeCore"),
        .testTarget(name: "LittleTimeCoreTests", dependencies: ["LittleTimeCore"]),
    ]
)
