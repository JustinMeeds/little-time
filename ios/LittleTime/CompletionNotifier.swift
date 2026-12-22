import UserNotifications

/// The one thing the PWA can't do: chime when the phone is locked or the app
/// is in the background. A single local notification is scheduled for
/// `endsAt` whenever a timer runs, and removed on pause, restart or end.
final class CompletionNotifier: NSObject, UNUserNotificationCenterDelegate {
    private let id = "little-time.complete"
    private var center: UNUserNotificationCenter { .current() }

    func install() { center.delegate = self }

    /// Asked when the parent taps Ready, while the adult still holds the phone.
    /// Returns once it has been answered, whatever the answer.
    @MainActor
    func requestPermissionIfNeeded() async {
        let status = await center.notificationSettings().authorizationStatus
        guard status == .notDetermined else { return }
        _ = try? await center.requestAuthorization(options: [.alert, .sound])
    }

    func schedule(at date: Date, withSound: Bool) {
        cancel()
        let interval = date.timeIntervalSinceNow
        guard interval > 0.5 else { return }
        let content = UNMutableNotificationContent()
        content.title = "All done"
        content.body = "Little Time has finished."
        content.sound = withSound ? UNNotificationSound(named: UNNotificationSoundName("chime.wav")) : nil
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: interval, repeats: false)
        center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
    }

    func cancel() {
        center.removePendingNotificationRequests(withIdentifiers: [id])
        center.removeDeliveredNotifications(withIdentifiers: [id])
    }

    // In the foreground the app shows All done and plays the chime itself.
    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification
    ) async -> UNNotificationPresentationOptions {
        []
    }
}
