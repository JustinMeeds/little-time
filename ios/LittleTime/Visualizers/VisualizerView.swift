import SwiftUI

/// One large shape driven by progress 1 → 0. No numbers, nothing to poke.
/// The three shapes are ports of src/components/visualizers/*.tsx, drawn
/// on the same 200 × 200 grid and scaled to fit.
struct VisualizerView: View {
    let kind: VisualizerID
    let progress: Double

    var body: some View {
        Group {
            switch kind {
            case .clock: ClockVisualizer(progress: progress)
            case .drain: DrainVisualizer(progress: progress)
            case .moon: MoonVisualizer(progress: progress)
            }
        }
        .aspectRatio(1, contentMode: .fit)
        .accessibilityHidden(true)
    }
}

/// Maps the 200-unit design grid onto whatever square we're given.
struct Grid200 {
    let rect: CGRect
    var k: CGFloat { min(rect.width, rect.height) / 200 }
    func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint {
        CGPoint(x: rect.minX + x * k, y: rect.minY + y * k)
    }
}

/// A centred circle on the same grid, so a thumbnail keeps the proportions.
struct Disc: Shape {
    let radius: CGFloat
    func path(in rect: CGRect) -> Path {
        let g = Grid200(rect: rect)
        let c = g.p(100, 100), r = radius * g.k
        return Path(ellipseIn: CGRect(x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r))
    }
}

// MARK: Clock

struct ClockVisualizer: View {
    let progress: Double
    var body: some View {
        ZStack {
            Disc(radius: 96).stroke(Theme.line, lineWidth: 3)
            Disc(radius: 84).fill(Theme.empty)
            ClockSector(progress: progress).fill(Theme.sage)
        }
    }
}

/// The remaining wedge: from the elapsed angle clockwise round to 12 o'clock.
struct ClockSector: Shape {
    var progress: Double
    var animatableData: Double {
        get { progress }
        set { progress = newValue }
    }

    func path(in rect: CGRect) -> Path {
        let g = Grid200(rect: rect)
        let center = g.p(100, 100)
        let r = 84 * g.k
        var path = Path()
        guard progress > 0 else { return path }
        if progress >= 1 { return Path(ellipseIn: CGRect(x: center.x - r, y: center.y - r, width: 2 * r, height: 2 * r)) }
        // SwiftUI angles: 0 = 3 o'clock, -90° = 12 o'clock. Screen y points down,
        // so `clockwise: false` draws visually clockwise.
        let elapsed = Angle.degrees(-90 + (1 - progress) * 360)
        path.move(to: center)
        path.addArc(center: center, radius: r, startAngle: elapsed, endAngle: .degrees(270), clockwise: false)
        path.closeSubpath()
        return path
    }
}

// MARK: Drain

struct DrainVisualizer: View {
    let progress: Double
    var body: some View {
        ZStack {
            Vessel().fill(Theme.empty)
            DrainFill(progress: progress)
                .fill(Theme.sage)
                .clipShape(Vessel())
            Vessel().stroke(Theme.line, lineWidth: 3)
        }
    }
}

/// A soft, slightly bellied vessel: open rim, rounded base.
struct Vessel: Shape {
    func path(in rect: CGRect) -> Path {
        let g = Grid200(rect: rect)
        var p = Path()
        p.move(to: g.p(46, 26))
        p.addCurve(to: g.p(26, 138), control1: g.p(38, 60), control2: g.p(22, 100))
        p.addCurve(to: g.p(100, 182), control1: g.p(30, 172), control2: g.p(64, 182))
        p.addCurve(to: g.p(174, 138), control1: g.p(136, 182), control2: g.p(170, 172))
        p.addCurve(to: g.p(154, 26), control1: g.p(178, 100), control2: g.p(162, 60))
        p.closeSubpath()
        return p
    }
}

/// Everything below the falling surface line.
struct DrainFill: Shape {
    var progress: Double
    var animatableData: Double {
        get { progress }
        set { progress = newValue }
    }

    func path(in rect: CGRect) -> Path {
        guard progress > 0 else { return Path() }
        let g = Grid200(rect: rect)
        let top: CGFloat = 26, bottom: CGFloat = 182
        let surface = top + (1 - progress) * (bottom - top)
        return Path(CGRect(origin: g.p(0, surface), size: CGSize(width: 200 * g.k, height: (bottom - surface) * g.k)))
    }
}

// MARK: Moon

struct MoonVisualizer: View {
    let progress: Double
    var body: some View {
        ZStack {
            Disc(radius: 89).fill(Theme.moonLit.opacity(0.18))
            Disc(radius: 82).fill(Theme.moonDark)
            MoonLit(progress: progress).fill(Theme.moonLit)
            Disc(radius: 82).stroke(Theme.moonDark.opacity(0.6), lineWidth: 2)
        }
    }
}

/// A waning moon lit from the left. Illuminated fraction k gives a terminator
/// ellipse with x-radius R·(2k−1): positive bulges right, negative left.
struct MoonLit: Shape {
    var progress: Double
    var animatableData: Double {
        get { progress }
        set { progress = newValue }
    }

    func path(in rect: CGRect) -> Path {
        let g = Grid200(rect: rect)
        let c = g.p(100, 100)
        let r = 82 * g.k
        guard progress > 0 else { return Path() }
        if progress >= 1 { return Path(ellipseIn: CGRect(x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r)) }
        let a = r * (2 * progress - 1)
        var p = Path()
        // Left limb, top to bottom.
        p.addArc(center: c, radius: r, startAngle: .degrees(-90), endAngle: .degrees(90), clockwise: true)
        // Terminator back to the top: half an ellipse of x-radius |a|.
        // Sampled, because Path has no elliptical arc.
        let steps = 48
        for i in 1...steps {
            let t = Double(i) / Double(steps) // 0 at bottom, 1 at top
            let theta = Double.pi * t
            let y = c.y + r * CGFloat(cos(theta))
            let x = c.x + a * CGFloat(sin(theta))
            p.addLine(to: CGPoint(x: x, y: y))
        }
        p.closeSubpath()
        return p
    }
}

#Preview("Visualizers") {
    HStack {
        ForEach([1.0, 0.6, 0.25], id: \.self) { p in
            VStack {
                VisualizerView(kind: .clock, progress: p)
                VisualizerView(kind: .drain, progress: p)
                VisualizerView(kind: .moon, progress: p)
            }
        }
    }
    .padding()
    .background(Theme.bg)
}
