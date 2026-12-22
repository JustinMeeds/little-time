import Foundation
import XCTest
@testable import LittleTimeCore

/// Port of the PWA's `src/timer/engine.test.ts`. If a rule changes, change it in both.
final class TimerEngineTests: XCTestCase {
    typealias E = TimerEngine
    let config = TimerConfig(duration: 5 * 60, visualizer: .clock, activity: .bath)
    let t0 = Date(timeIntervalSince1970: 1_700_000_000)

    func at(_ seconds: TimeInterval) -> Date { t0.addingTimeInterval(seconds) }

    func testFullWhenReady() {
        let s = E.ready(config)
        XCTAssertEqual(E.progress(s, now: t0), 1)
        XCTAssertEqual(E.remaining(s, now: t0), config.duration)
    }

    func testStartsFromTheTapNotFromEnteringReady() {
        let running = E.start(E.ready(config), now: at(30))
        XCTAssertEqual(running, .running(config, startedAt: at(30), endsAt: at(30 + 300)))
        XCTAssertEqual(E.progress(running, now: at(30)), 1)
    }

    func testHalfAtMidpoint() {
        let running = E.start(E.ready(config), now: t0)
        XCTAssertEqual(E.progress(running, now: at(150)), 0.5, accuracy: 1e-9)
        XCTAssertEqual(E.remaining(running, now: at(150)), 150, accuracy: 1e-9)
    }

    func testNeverNegativeAfterTheEnd() {
        let running = E.start(E.ready(config), now: t0)
        XCTAssertEqual(E.remaining(running, now: at(300 + 100)), 0)
        XCTAssertEqual(E.progress(running, now: at(300 + 100)), 0)
    }

    func testCompletesWhenClockPassesEndsAt() {
        let running = E.start(E.ready(config), now: t0)
        XCTAssertFalse(E.isElapsed(running, now: at(299.999)))
        XCTAssertTrue(E.isElapsed(running, now: at(300)))
        XCTAssertEqual(E.reconcile(running, now: at(300)), .complete(config, chimePlayed: false))
    }

    func testRecoversFromEndsAtAfterBeingAway() {
        let running = E.start(E.ready(config), now: t0)
        let back = E.reconcile(running, now: at(240))
        XCTAssertEqual(back, running)
        XCTAssertEqual(E.remaining(back, now: at(240)), 60, accuracy: 1e-9)
    }

    func testPauseFreezesRemainder() {
        let paused = E.pause(E.start(E.ready(config), now: t0), now: at(60))
        XCTAssertEqual(paused, .paused(config, startedAt: t0, remaining: 240))
        XCTAssertEqual(E.remaining(paused, now: at(600)), 240)
        XCTAssertFalse(E.isElapsed(paused, now: at(600)))
    }

    func testResumeDerivesFreshEndsAt() {
        let paused = E.pause(E.start(E.ready(config), now: t0), now: at(60))
        let resumed = E.resume(paused, now: at(600))
        XCTAssertEqual(resumed, .running(config, startedAt: t0, endsAt: at(840)))
    }

    func testStalePersistedTimerIsCompleteAndChimesOnce() {
        let stale = E.start(E.ready(config), now: at(-3600))
        let restored = E.reconcile(stale, now: t0)
        XCTAssertEqual(restored, .complete(config, chimePlayed: false))
        let chimed = E.markChimePlayed(restored)
        XCTAssertEqual(chimed, .complete(config, chimePlayed: true))
        XCTAssertEqual(E.markChimePlayed(chimed), chimed)
        XCTAssertEqual(E.reconcile(chimed, now: at(3600)), chimed)
    }

    func testRestartReturnsToReadyFull() {
        let again = E.restart(E.pause(E.start(E.ready(config), now: t0), now: at(90)))
        XCTAssertEqual(again, .ready(config))
    }

    func testIgnoresTransitionsThatDoNotApply() {
        let s = E.ready(config)
        XCTAssertEqual(E.pause(s, now: t0), s)
        XCTAssertEqual(E.resume(s, now: t0), s)
        XCTAssertEqual(E.start(.setup, now: t0), .setup)
        XCTAssertEqual(E.complete(.setup), .setup)
    }

    func testBackwardsClockNeverExceedsDuration() {
        let running = E.start(E.ready(config), now: t0)
        let earlier = at(-3600)
        XCTAssertEqual(E.remaining(running, now: earlier), config.duration)
        XCTAssertEqual(E.progress(running, now: earlier), 1)
        XCTAssertEqual(E.reconcile(running, now: earlier), running)
        XCTAssertEqual(E.pause(running, now: at(-600)), .paused(config, startedAt: t0, remaining: 300))
    }

    func testFormatting() {
        XCTAssertEqual(E.formatRemaining(222), "3:42")
        XCTAssertEqual(E.formatRemaining(221.001), "3:42")
        XCTAssertEqual(E.formatRemaining(0), "0:00")
        XCTAssertEqual(E.formatRemaining(-0.5), "0:00")
        XCTAssertEqual(E.formatDuration(60), "1 minute")
        XCTAssertEqual(E.formatDuration(300), "5 minutes")
    }
}

final class DescribeProgressTests: XCTestCase {
    /// Same boundaries as the PWA's `describe.ts`.
    func testCoarseWording() {
        XCTAssertEqual(TimerEngine.describeProgress(1), "All of the time is left")
        XCTAssertEqual(TimerEngine.describeProgress(0.71), "Lots of time left")
        XCTAssertEqual(TimerEngine.describeProgress(0.7), "Some time left")
        XCTAssertEqual(TimerEngine.describeProgress(0.35), "A little time left")
        XCTAssertEqual(TimerEngine.describeProgress(0.001), "A little time left")
        XCTAssertEqual(TimerEngine.describeProgress(0), "No time left")
    }
}

final class PersistenceTests: XCTestCase {
    var defaults: UserDefaults!
    var store: Persistence!
    let config = TimerConfig(duration: 300, visualizer: .moon, activity: nil)

    override func setUp() {
        defaults = UserDefaults(suiteName: "LittleTimeCoreTests-\(UUID().uuidString)")
        store = Persistence(defaults: defaults)
    }

    func testRunningTimerRoundTrips() {
        let state = TimerState.running(config, startedAt: Date(timeIntervalSince1970: 10), endsAt: Date(timeIntervalSince1970: 310))
        store.saveTimer(state)
        XCTAssertEqual(store.loadTimer(), state)
    }

    func testSetupClearsTheStoredTimer() {
        store.saveTimer(.ready(config))
        store.saveTimer(.setup)
        XCTAssertNil(defaults.data(forKey: Persistence.timerKey))
        XCTAssertEqual(store.loadTimer(), .setup)
    }

    func testGarbageLoadsAsSetupAndDefaults() {
        defaults.set(Data("not json".utf8), forKey: Persistence.timerKey)
        defaults.set(Data("{}".utf8), forKey: Persistence.settingsKey)
        XCTAssertEqual(store.loadTimer(), .setup)
        XCTAssertEqual(store.loadSettings(), Settings())
    }

    func testOutOfRangeDurationIsRejected() {
        let bad = TimerConfig(duration: 999 * 60, visualizer: .clock, activity: nil)
        store.saveTimer(.ready(bad))
        XCTAssertEqual(store.loadTimer(), .setup)
        store.saveDraft(bad)
        XCTAssertEqual(store.loadDraft(fallback: config), config)
    }
}
