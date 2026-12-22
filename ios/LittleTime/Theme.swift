import SwiftUI

/// The PWA's palette (src/index.css :root).
enum Theme {
    static let bg = Color(hex: 0xF5F1E8)
    static let surface = Color(hex: 0xFFFDF8)
    static let ink = Color(hex: 0x2F332C)
    static let inkSoft = Color(hex: 0x5F655A)
    static let sage = Color(hex: 0x66765F)
    static let sageDeep = Color(hex: 0x55644F)
    static let selected = Color(hex: 0xE3E8DC)
    static let line = Color(hex: 0xD8D2C3)
    static let empty = Color(hex: 0xE9E3D4)
    static let moonLit = Color(hex: 0xE3C784)
    static let moonDark = Color(hex: 0x3A3D36)
}

extension Color {
    init(hex: UInt32) {
        self.init(
            red: Double((hex >> 16) & 0xFF) / 255,
            green: Double((hex >> 8) & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255
        )
    }
}
