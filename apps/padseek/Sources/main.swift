import AppKit
import GameController
import ApplicationServices

// PadSeek: PS5 DualSense -> media + mouse control on macOS.
//
// Options + Create   : turn PadSeek ON / OFF together (starts OFF)
// Options alone      : switch Media mode <-> Mouse mode (on release)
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

// Dynamic-Island-style popup, like the iPhone AirPods-connected card:
// the black notch grows down into a rounded card showing the mode, then
// shrinks back into the notch. Without a notch it drops from the top centre.
final class NotchPanel: NSPanel {
    override func constrainFrameRect(_ r: NSRect, to s: NSScreen?) -> NSRect { r }
}

final class ModeHUD {
    let panel: NotchPanel
    let bg = NSView()
    let content = NSView()
    let icon = NSTextField(labelWithString: "")
    let title = NSTextField(labelWithString: "")
    let subtitle = NSTextField(labelWithString: "")
    let dot = NSView()
    var hideWork: DispatchWorkItem?
    var notchRect = NSRect.zero

    init() {
        panel = NotchPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                           backing: .buffered, defer: true)
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = true
        panel.level = .screenSaver
        panel.ignoresMouseEvents = true
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        bg.wantsLayer = true
        bg.layer?.backgroundColor = NSColor.black.cgColor
        bg.layer?.cornerRadius = 22
        bg.layer?.maskedCorners = [.layerMinXMinYCorner, .layerMaxXMinYCorner]
        panel.contentView = bg
        content.autoresizingMask = [.minYMargin]
        bg.addSubview(content)
        icon.font = .systemFont(ofSize: 30)
        title.font = .systemFont(ofSize: 15, weight: .semibold)
        title.textColor = .white
        subtitle.font = .systemFont(ofSize: 12)
        subtitle.textColor = NSColor(white: 0.65, alpha: 1)
        dot.wantsLayer = true
        dot.layer?.cornerRadius = 6
        [icon, title, subtitle, dot].forEach(content.addSubview)
    }

    func show(icon i: String, text: String, detail: String, color: NSColor) {
        guard let sc = NSScreen.screens.first(where: { NSMouseInRect(NSEvent.mouseLocation, $0.frame, false) }) ?? NSScreen.main
        else { return }
        let f = sc.frame
        var notchW: CGFloat = 160, notchH: CGFloat = 0
        if #available(macOS 12.0, *), sc.safeAreaInsets.top > 0,
           let l = sc.auxiliaryTopLeftArea, let r = sc.auxiliaryTopRightArea {
            notchW = f.width - l.width - r.width
            notchH = sc.safeAreaInsets.top
        }
        let w = max(notchW + 140, 330), cardH: CGFloat = 64, h = notchH + cardH
        let open = NSRect(x: f.midX - w / 2, y: f.maxY - h, width: w, height: h)
        notchRect = NSRect(x: f.midX - notchW / 2, y: f.maxY - max(notchH, 1), width: notchW, height: max(notchH, 1))

        // Lay out the card at full size, below the notch.
        content.frame = NSRect(x: 0, y: 0, width: w, height: cardH)
        icon.stringValue = i
        icon.frame = NSRect(x: 18, y: 14, width: 40, height: 38)
        title.stringValue = text
        title.frame = NSRect(x: 64, y: 32, width: w - 110, height: 20)
        subtitle.stringValue = detail
        subtitle.frame = NSRect(x: 64, y: 13, width: w - 110, height: 17)
        dot.layer?.backgroundColor = color.cgColor
        dot.frame = NSRect(x: w - 34, y: 26, width: 12, height: 12)

        hideWork?.cancel()
        if !panel.isVisible { panel.setFrame(notchRect, display: false) }
        content.alphaValue = 0
        panel.alphaValue = 1
        panel.orderFrontRegardless()
        NSAnimationContext.runAnimationGroup({ ctx in
            ctx.duration = 0.32
            ctx.timingFunction = CAMediaTimingFunction(controlPoints: 0.2, 1.25, 0.4, 1) // slight bounce
            panel.animator().setFrame(open, display: true)
        }, completionHandler: { [weak self] in
            NSAnimationContext.runAnimationGroup { $0.duration = 0.15; self?.content.animator().alphaValue = 1 }
        })

        let work = DispatchWorkItem { [weak self] in
            guard let self = self else { return }
            NSAnimationContext.runAnimationGroup({ ctx in
                ctx.duration = 0.12
                self.content.animator().alphaValue = 0
            }, completionHandler: {
                NSAnimationContext.runAnimationGroup({ ctx in
                    ctx.duration = 0.28
                    ctx.timingFunction = CAMediaTimingFunction(name: .easeIn)
                    self.panel.animator().setFrame(self.notchRect, display: true)
                }, completionHandler: { self.panel.orderOut(nil) })
            })
        }
        hideWork = work
        DispatchQueue.main.asyncAfter(deadline: .now() + 2.0, execute: work)
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate {
    let hud = ModeHUD()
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
    var comboFired = false

    func applicationDidFinishLaunching(_ notification: Notification) {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        let menu = NSMenu()
        statusLine = NSMenuItem(title: "Waiting for controller…", action: nil, keyEquivalent: "")
        modeLine = NSMenuItem(title: "", action: nil, keyEquivalent: "")
        menu.addItem(statusLine)
        menu.addItem(modeLine)
        menu.addItem(.separator())
        for line in ["Options + Create together: turn on / off",
                     "Options alone: switch Media / Mouse",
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

        // Options = buttonMenu, Create = buttonOptions on a DualSense.
        // Options + Create together toggles on/off. Options alone switches mode,
        // but only on release and only if Create wasn't part of the press.
        let create = p.buttonOptions
        create?.preferredSystemGestureState = .disabled  // stop Create taking screenshots
        p.buttonHome?.preferredSystemGestureState = .disabled
        p.buttonMenu.preferredSystemGestureState = .disabled

        p.buttonMenu.pressedChangedHandler = { [weak self] _, _, pressed in
            guard let self = self else { return }
            if pressed {
                self.comboFired = false
                if create?.isPressed == true { self.comboFired = true; self.toggleActive() }
            } else if !self.comboFired && self.active {
                self.releaseAll()
                self.mode = (self.mode == .media) ? .mouse : .media
                self.refresh()
                self.announce()
            }
        }
        create?.pressedChangedHandler = { [weak self] _, _, pressed in
            guard let self = self, pressed, self.pad?.buttonMenu.isPressed == true, !self.comboFired else { return }
            self.comboFired = true
            self.toggleActive()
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
        announce()
    }

    func announce() {
        if !active {
            hud.show(icon: "🎮", text: "PadSeek off", detail: "Press Options + Create to turn on", color: .gray)
        } else if mode == .media {
            hud.show(icon: "🎬", text: "Media mode", detail: "D-pad seeks  ·  X plays / pauses", color: .systemBlue)
        } else {
            hud.show(icon: "🖱️", text: "Mouse mode", detail: "Left stick moves  ·  X clicks", color: .systemGreen)
        }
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
            title = "🎮 off"; modeLine.title = "OFF (press Options + Create to start)"
            light = GCColor(red: 0.2, green: 0.2, blue: 0.2)
        } else if mode == .media {
            title = "🎮 Media"; modeLine.title = "ON: Media mode"
            light = GCColor(red: 0, green: 0.4, blue: 1)
        } else {
            title = "🎮 Mouse"; modeLine.title = "ON: Mouse mode"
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
