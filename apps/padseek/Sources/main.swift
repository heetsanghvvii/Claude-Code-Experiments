import AppKit
import GameController
import ApplicationServices

// PadSeek: PS5 DualSense -> media + mouse control on macOS.
//
// L1 + R1 together   : turn PadSeek ON / OFF (starts OFF)
// Options            : switch Media mode <-> Mouse mode
//
// Media mode
//   D-pad left/right : Left/Right arrow (seek back/forward, hold to repeat)
//   D-pad up/down    : Up/Down arrow (volume in most players)
//   X                : Space (play / pause)
//
// Mouse mode
//   Left stick       : move cursor
//   Right stick      : scroll
//   X                : left click (hold to drag)
//   Square           : right click

enum Key: CGKeyCode { case left = 123, right = 124, down = 125, up = 126, space = 49 }
enum Mode { case media, mouse }

final class KeyRepeater {
    var timer: Timer?
    func start(_ action: @escaping () -> Void) {
        stop()
        action()
        timer = Timer.scheduledTimer(withTimeInterval: 0.45, repeats: false) { [weak self] _ in
            action()
            self?.timer = Timer.scheduledTimer(withTimeInterval: 0.3, repeats: true) { _ in action() }
        }
    }
    func stop() { timer?.invalidate(); timer = nil }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    var statusItem: NSStatusItem!
    var statusLine: NSMenuItem!
    var modeLine: NSMenuItem!

    var active = false
    var mode: Mode = .media
    var pad: GCExtendedGamepad?
    var controller: GCController?
    var repeaters: [Key: KeyRepeater] = [:]
    var mouseTimer: Timer?
    var leftDown = false
    var rightDown = false
    var scrollAccum: Double = 0

    func applicationDidFinishLaunching(_ notification: Notification) {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        let menu = NSMenu()
        statusLine = NSMenuItem(title: "Waiting for controller…", action: nil, keyEquivalent: "")
        modeLine = NSMenuItem(title: "", action: nil, keyEquivalent: "")
        menu.addItem(statusLine)
        menu.addItem(modeLine)
        menu.addItem(.separator())
        for line in ["L1 + R1: turn on / off",
                     "Options: switch Media / Mouse",
                     "Media: D-pad seek & volume, X play/pause",
                     "Mouse: left stick move, right stick scroll, X click, □ right click"] {
            menu.addItem(NSMenuItem(title: line, action: nil, keyEquivalent: ""))
        }
        menu.addItem(.separator())
        let ax = NSMenuItem(title: "Open Accessibility Settings", action: #selector(openAX), keyEquivalent: "")
        ax.target = self
        menu.addItem(ax)
        menu.addItem(NSMenuItem(title: "Quit PadSeek", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        statusItem.menu = menu

        let opts = [kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary
        _ = AXIsProcessTrustedWithOptions(opts)

        GCController.shouldMonitorBackgroundEvents = true
        NotificationCenter.default.addObserver(self, selector: #selector(connected(_:)), name: .GCControllerDidConnect, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(disconnected(_:)), name: .GCControllerDidDisconnect, object: nil)
        GCController.startWirelessControllerDiscovery(completionHandler: nil)
        GCController.controllers().forEach(attach)

        mouseTimer = Timer.scheduledTimer(withTimeInterval: 1.0 / 120.0, repeats: true) { [weak self] _ in self?.mouseTick() }
        refresh()
    }

    // MARK: Controller wiring

    @objc func connected(_ n: Notification) { if let c = n.object as? GCController { attach(c) } }

    @objc func disconnected(_ n: Notification) {
        if (n.object as? GCController) === controller { controller = nil; pad = nil }
        releaseAll()
        active = false  // safety: always come back Off after a disconnect
        refresh()
    }

    func attach(_ c: GCController) {
        guard let p = c.extendedGamepad else { return }
        controller = c
        pad = p

        let combo: GCControllerButtonValueChangedHandler = { [weak self] _, _, _ in
            guard let self = self, let p = self.pad else { return }
            if p.leftShoulder.isPressed && p.rightShoulder.isPressed { self.toggleActive() }
        }
        p.leftShoulder.pressedChangedHandler = { b, v, pressed in if pressed { combo(b, v, pressed) } }
        p.rightShoulder.pressedChangedHandler = { b, v, pressed in if pressed { combo(b, v, pressed) } }

        p.buttonMenu.pressedChangedHandler = { [weak self] _, _, pressed in
            guard let self = self, pressed, self.active else { return }
            self.releaseAll()
            self.mode = (self.mode == .media) ? .mouse : .media
            self.refresh()
        }

        p.dpad.left.pressedChangedHandler = dpadHandler(.left)
        p.dpad.right.pressedChangedHandler = dpadHandler(.right)
        p.dpad.up.pressedChangedHandler = dpadHandler(.up)
        p.dpad.down.pressedChangedHandler = dpadHandler(.down)

        // X (cross) = buttonA, Square = buttonX
        p.buttonA.pressedChangedHandler = { [weak self] _, _, pressed in
            guard let self = self, self.active else { return }
            switch self.mode {
            case .media: if pressed { self.tap(.space) }
            case .mouse: self.mouseButton(left: true, down: pressed)
            }
        }
        p.buttonX.pressedChangedHandler = { [weak self] _, _, pressed in
            guard let self = self, self.active, self.mode == .mouse else { return }
            self.mouseButton(left: false, down: pressed)
        }
        refresh()
    }

    func dpadHandler(_ key: Key) -> GCControllerButtonValueChangedHandler {
        return { [weak self] _, _, pressed in
            guard let self = self else { return }
            let r = self.repeaters[key] ?? KeyRepeater()
            self.repeaters[key] = r
            if pressed && self.active && self.mode == .media {
                r.start { [weak self] in self?.tap(key) }
            } else {
                r.stop()
            }
        }
    }

    func toggleActive() {
        active.toggle()
        releaseAll()
        if active { mode = .media }
        refresh()
    }

    func releaseAll() {
        repeaters.values.forEach { $0.stop() }
        if leftDown { mouseButton(left: true, down: false) }
        if rightDown { mouseButton(left: false, down: false) }
    }

    // MARK: Output

    func trusted() -> Bool {
        if AXIsProcessTrusted() { return true }
        statusLine.title = "Grant Accessibility permission, then relaunch"
        return false
    }

    func tap(_ key: Key) {
        guard trusted() else { return }
        let src = CGEventSource(stateID: .hidSystemState)
        CGEvent(keyboardEventSource: src, virtualKey: key.rawValue, keyDown: true)?.post(tap: .cghidEventTap)
        CGEvent(keyboardEventSource: src, virtualKey: key.rawValue, keyDown: false)?.post(tap: .cghidEventTap)
    }

    func cursor() -> CGPoint { CGEvent(source: nil)?.location ?? .zero }

    func mouseButton(left: Bool, down: Bool) {
        guard trusted() else { return }
        let type: CGEventType = left ? (down ? .leftMouseDown : .leftMouseUp) : (down ? .rightMouseDown : .rightMouseUp)
        if left { leftDown = down } else { rightDown = down }
        CGEvent(mouseEventSource: nil, mouseType: type, mouseCursorPosition: cursor(),
                mouseButton: left ? .left : .right)?.post(tap: .cghidEventTap)
    }

    func mouseTick() {
        guard active, mode == .mouse, let p = pad, AXIsProcessTrusted() else { return }

        // Cursor: curved response, fine control near center, fast at the edge.
        let x = Double(p.leftThumbstick.xAxis.value), y = Double(p.leftThumbstick.yAxis.value)
        let mag = min(1, (x * x + y * y).squareRoot())
        if mag > 0.12 {
            let speed = pow((mag - 0.12) / 0.88, 2) * 22.0
            var pt = cursor()
            pt.x += CGFloat(x / mag * speed)
            pt.y -= CGFloat(y / mag * speed)
            pt = clampToDisplays(pt)
            CGEvent(mouseEventSource: nil, mouseType: leftDown ? .leftMouseDragged : .mouseMoved,
                    mouseCursorPosition: pt, mouseButton: .left)?.post(tap: .cghidEventTap)
        }

        // Scroll with right stick.
        let sy = Double(p.rightThumbstick.yAxis.value), sx = Double(p.rightThumbstick.xAxis.value)
        if abs(sy) > 0.15 || abs(sx) > 0.15 {
            let dy = Int32(sy * abs(sy) * 14), dx = Int32(-sx * abs(sx) * 14)
            CGEvent(scrollWheelEvent2Source: nil, units: .pixel, wheelCount: 2,
                    wheel1: dy, wheel2: dx, wheel3: 0)?.post(tap: .cghidEventTap)
        }
    }

    // Keep the point on a real display. Uses CG (top-left origin) display bounds,
    // which match CGEvent coordinates, and snaps to the nearest display so the
    // cursor never lands in the gaps between screens of different sizes.
    func clampToDisplays(_ p: CGPoint) -> CGPoint {
        var ids = [CGDirectDisplayID](repeating: 0, count: 16)
        var count: UInt32 = 0
        guard CGGetActiveDisplayList(16, &ids, &count) == .success, count > 0 else { return p }
        var best = p, bestDist = Double.infinity
        for id in ids.prefix(Int(count)) {
            let b = CGDisplayBounds(id)
            let c = CGPoint(x: min(max(p.x, b.minX), b.maxX - 1), y: min(max(p.y, b.minY), b.maxY - 1))
            let d = Double(hypot(c.x - p.x, c.y - p.y))
            if d < bestDist { bestDist = d; best = c }
            if d == 0 { break }
        }
        return best
    }

    // MARK: UI

    func refresh() {
        if let c = controller {
            statusLine.title = "Connected: \(c.vendorName ?? "Controller")"
        } else {
            statusLine.title = "Waiting for controller…"
        }
        let title: String
        let light: GCColor
        if !active {
            title = "🎮 off"; modeLine.title = "OFF (press L1 + R1 to start)"
            light = GCColor(red: 0.2, green: 0.2, blue: 0.2)
        } else if mode == .media {
            title = "🎮 ▶︎"; modeLine.title = "ON: Media mode"
            light = GCColor(red: 0, green: 0.4, blue: 1)
        } else {
            title = "🎮 🖱"; modeLine.title = "ON: Mouse mode"
            light = GCColor(red: 0, green: 1, blue: 0.3)
        }
        statusItem.button?.title = controller == nil ? "🎮?" : title
        controller?.light?.color = light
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
