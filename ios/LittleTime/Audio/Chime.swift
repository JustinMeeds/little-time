import AVFoundation

/// Plays the bundled chime.wav (the PWA's Web Audio chime, rendered by
/// ios/scripts/make-assets.py). The same file is the notification sound.
@MainActor
final class Chime {
    private var player: AVAudioPlayer?

    /// Call on the child's tap so the first play is instant.
    func prepare() {
        guard player == nil, let url = Bundle.main.url(forResource: "chime", withExtension: "wav") else { return }
        // Ambient: respects the silent switch and mixes with other audio.
        // Open question in docs/ios-scope.md: should the chime override silent?
        try? AVAudioSession.sharedInstance().setCategory(.ambient)
        player = try? AVAudioPlayer(contentsOf: url)
        player?.prepareToPlay()
    }

    func play() {
        prepare()
        player?.currentTime = 0
        player?.play()
    }
}
