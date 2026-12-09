import AppKit
import GameController
import ApplicationServices

// PadSeek: PS5 DualSense -> seek keys on macOS.
// Left stick  left/right  = 5s back/forward  (one Arrow key press)
// Right stick left/right  = 10s back/forward (two Arrow key presses)

let kLeftArrow: CGKeyCode = 123
let kRightArrow: CGKeyCode = 124

final class StickRepeater {
    let presses: Int
    var direction = 0          // -1 left, 0 center, 1 right
    var timer: Timer?
    let fire: (Int, Int) -> Void

    init(presses: Int, fire: @escaping (Int, Int) -> Void) {
        self.presses = presses
        self.fire = fire
    }

    func update(x: Float) {
        let newDir: Int
        if x > 0.6 { newDir = 1 }
        else if x < -0.6 { newDir = -1 }
        else if abs(x) < 0.35 { newDir = 0 }
        else { return } // hysteresis zone, keep state
        guard newDir != direction else { return }
        direction = newDir
        timer?.invalidate()
        timer = nil
        guard newDir != 0 else { return }
        fire(newDir, presses)
        // Hold to keep seeking: repeat after 0.5s, then every 0.35s
        timer = Timer.scheduledTimer(withTimeInterval: 0.5, repeats: false) { [weak self] _ in
            guard let self = self, self.direction != 0 else { return }
            self.fire(self.direction, self.presses)
            self.timer = Timer.scheduledTimer(withTimeInterval: 0.35, repeats: true) { [weak self] _ in
                guard let self = self, self.direction != 0 else { return }
                self.fire(self.direction, self.presses)
            }
        }
    }

    func reset() { direction = 0; timer?.invalidate(); timer = nil }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    var statusItem: NSStatusItem!
    var statusLine: NSMenuItem!
    var enabledItem: NSMenuItem!
    var enabled = true
    lazy var left = StickRepeater(presses: 1) { [weak self] d, n in self?.seek(d, n) }
    lazy var right = StickRepeater(presses: 2) { [weak self] d, n in self?.seek(d, n) }

    func applicationDidFinishLaunching(_ notification: Notification) {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        statusItem.button?.title = "🎮"

        let menu = NSMenu()
        statusLine = NSMenuItem(title: "Waiting for controller…", action: nil, keyEquivalent: "")
        menu.addItem(statusLine)
        menu.addItem(.separator())
        menu.addItem(NSMenuItem(title: "Left stick: ±5s   Right stick: ±10s", action: nil, keyEquivalent: ""))
        enabledItem = NSMenuItem(title: "Enabled", action: #selector(toggle), keyEquivalent: "e")
        enabledItem.target = self
        enabledItem.state = .on
        menu.addItem(enabledItem)
        let ax = NSMenuItem(title: "Open Accessibility Settings", action: #selector(openAX), keyEquivalent: "")
        ax.target = self
        menu.addItem(ax)
        menu.addItem(.separator())
        menu.addItem(NSMenuItem(title: "Quit PadSeek", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        statusItem.menu = menu

        // Needed so keystrokes can be sent to other apps.
        let opts = [kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary
        _ = AXIsProcessTrustedWithOptions(opts)

        // Receive controller input even when PadSeek is not the frontmost app.
        GCController.shouldMonitorBackgroundEvents = true

        NotificationCenter.default.addObserver(self, selector: #selector(connected(_:)), name: .GCControllerDidConnect, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(disconnected(_:)), name: .GCControllerDidDisconnect, object: nil)
        GCController.startWirelessControllerDiscovery(completionHandler: nil)
        GCController.controllers().forEach(attach)
    }

    @objc func connected(_ n: Notification) {
        if let c = n.object as? GCController { attach(c) }
    }

    @objc func disconnected(_ n: Notification) {
        left.reset(); right.reset()
        refreshStatus()
    }

    func attach(_ c: GCController) {
        guard let pad = c.extendedGamepad else { return }
        pad.leftThumbstick.valueChangedHandler = { [weak self] _, x, _ in self?.left.update(x: x) }
        pad.rightThumbstick.valueChangedHandler = { [weak self] _, x, _ in self?.right.update(x: x) }
        refreshStatus()
    }

    func refreshStatus() {
        if let c = GCController.controllers().first(where: { $0.extendedGamepad != nil }) {
            statusLine.title = "Connected: \(c.vendorName ?? "Controller")"
            statusItem.button?.title = enabled ? "🎮" : "⏸"
        } else {
            statusLine.title = "Waiting for controller…"
            statusItem.button?.title = "🎮?"
        }
    }

    func seek(_ dir: Int, _ presses: Int) {
        guard enabled else { return }
        if !AXIsProcessTrusted() {
            statusLine.title = "Grant Accessibility permission"
            return
        }
        let key = dir > 0 ? kRightArrow : kLeftArrow
        for i in 0..<presses {
            DispatchQueue.main.asyncAfter(deadline: .now() + .milliseconds(40 * i)) {
                let src = CGEventSource(stateID: .hidSystemState)
                CGEvent(keyboardEventSource: src, virtualKey: key, keyDown: true)?.post(tap: .cghidEventTap)
                CGEvent(keyboardEventSource: src, virtualKey: key, keyDown: false)?.post(tap: .cghidEventTap)
            }
        }
    }

    @objc func toggle() {
        enabled.toggle()
        enabledItem.state = enabled ? .on : .off
        left.reset(); right.reset()
        refreshStatus()
    }

    @objc func openAX() {
        NSWorkspace.shared.open(URL(string: "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility")!)
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
