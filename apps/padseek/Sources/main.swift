import AppKit
import GameController
import ApplicationServices
import CoreHaptics
import AudioToolbox

// PadSeek: PS5 DualSense -> media + mouse control on macOS.
//
// Options + Create   : turn PadSeek ON / OFF together (starts OFF)
// Options alone      : switch Media mode <-> Mouse mode (on release)
// L1 / R1            : volume down / up (hold to repeat)
// Touchpad           : slide = move cursor, press = click
// Triangle           : leave fullscreen (Esc), otherwise back (Cmd+[)
// R1 + R2 held       : left stick left/right = switch app, up/down = switch window
//
// Media mode
//   D-pad left/right : Left/Right arrow (seek back/forward, hold to repeat)
//   D-pad up/down    : Up/Down arrow (volume in most players)
//   X                : Space (play / pause)
//   Circle           : F (fullscreen)
//
// Mouse mode
//   Left stick       : move cursor
//   Right stick      : scroll
//   X                : left click (hold to drag)
//   Square           : right click


// Simple log for troubleshooting: ~/Library/Logs/PadSeek.log
func plog(_ msg: String) {
    let url = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Logs/PadSeek.log")
    let line = "\(Date()) \(msg)\n"
    if let h = try? FileHandle(forWritingTo: url) { h.seekToEndOfFile(); h.write(line.data(using: .utf8)!); try? h.close() }
    else { try? line.write(to: url, atomically: true, encoding: .utf8) }
}

enum Key: CGKeyCode { case left = 123, right = 124, down = 125, up = 126, space = 49, f = 3 }
enum Mode { case media, mouse }
enum StickDir { case left, right, up, down }

final class KeyRepeater {
    var timer: Timer?
    func start(every interval: TimeInterval = 0.3, _ action: @escaping () -> Void) {
        stop()
        action()
        timer = Timer.scheduledTimer(withTimeInterval: 0.45, repeats: false) { [weak self] _ in
            action()
            self?.timer = Timer.scheduledTimer(withTimeInterval: interval, repeats: true) { _ in action() }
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

// Apple-style island: concave "ears" where it meets the top of the screen
// (like the real notch) and big continuous (squircle) bottom corners.
final class IslandView: NSView {
    static let ear: CGFloat = 10
    override func draw(_ dirty: NSRect) {
        let b = bounds, f = IslandView.ear
        let R = min(30, (b.height - f) / 2), k: CGFloat = 0.45
        let p = NSBezierPath()
        p.move(to: NSPoint(x: b.minX, y: b.maxY))
        p.curve(to: NSPoint(x: b.minX + f, y: b.maxY - f),
                controlPoint1: NSPoint(x: b.minX + f, y: b.maxY), controlPoint2: NSPoint(x: b.minX + f, y: b.maxY))
        p.line(to: NSPoint(x: b.minX + f, y: b.minY + R))
        p.curve(to: NSPoint(x: b.minX + f + R, y: b.minY),
                controlPoint1: NSPoint(x: b.minX + f, y: b.minY + R * k), controlPoint2: NSPoint(x: b.minX + f + R * k, y: b.minY))
        p.line(to: NSPoint(x: b.maxX - f - R, y: b.minY))
        p.curve(to: NSPoint(x: b.maxX - f, y: b.minY + R),
                controlPoint1: NSPoint(x: b.maxX - f - R * k, y: b.minY), controlPoint2: NSPoint(x: b.maxX - f, y: b.minY + R * k))
        p.line(to: NSPoint(x: b.maxX - f, y: b.maxY - f))
        p.curve(to: NSPoint(x: b.maxX, y: b.maxY),
                controlPoint1: NSPoint(x: b.maxX - f, y: b.maxY), controlPoint2: NSPoint(x: b.maxX - f, y: b.maxY))
        p.close()
        NSColor(deviceRed: 0, green: 0, blue: 0, alpha: 1).setFill()  // pure black, same as the notch
        p.fill()
    }
}

final class ModeHUD {
    let panel: NotchPanel
    let bg = IslandView()
    let content = NSView()
    let iconBG = NSView()
    let icon = NSImageView()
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
        panel.hasShadow = false  // shadow adds a grey halo + light rim that makes it look not-black
        panel.appearance = NSAppearance(named: .darkAqua)
        panel.level = .screenSaver
        panel.ignoresMouseEvents = true
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        panel.contentView = bg
        bg.addSubview(content)
        iconBG.wantsLayer = true
        iconBG.layer?.cornerRadius = 20
        icon.imageScaling = .scaleProportionallyUpOrDown
        title.font = .systemFont(ofSize: 15, weight: .semibold)
        title.textColor = .white
        subtitle.font = .systemFont(ofSize: 12)
        subtitle.textColor = NSColor(white: 0.65, alpha: 1)
        dot.wantsLayer = true
        dot.layer?.cornerRadius = 6
        [iconBG, icon, title, subtitle, dot].forEach(content.addSubview)
    }

    func show(symbol: String, text: String, detail: String, color: NSColor) {
        guard let sc = NSScreen.screens.first(where: { NSMouseInRect(NSEvent.mouseLocation, $0.frame, false) }) ?? NSScreen.main
        else { return }
        let sf = sc.frame
        var notchW: CGFloat = 160, notchH: CGFloat = 0, mid = sf.midX
        if #available(macOS 12.0, *), sc.safeAreaInsets.top > 0,
           let l = sc.auxiliaryTopLeftArea, let r = sc.auxiliaryTopRightArea {
            notchW = r.minX - l.maxX          // real notch edges, not screen centre
            mid = sf.minX + (l.maxX + r.minX) / 2
            notchH = sc.safeAreaInsets.top
        }
        let f = IslandView.ear
        let w = max(notchW + 160, 340) + f * 2, cardH: CGFloat = 70, h = notchH + cardH
        let open = NSRect(x: mid - w / 2, y: sf.maxY - h, width: w, height: h)
        notchRect = NSRect(x: mid - notchW / 2 - f, y: sf.maxY - max(notchH, 1), width: notchW + f * 2, height: max(notchH, 1))

        // Card content lives in the strip below the notch; it is placed once the
        // island has finished growing (and is invisible while it grows).
        let contentFrame = NSRect(x: f, y: 0, width: w - f * 2, height: cardH)
        let cw = w - f * 2
        let cfg = NSImage.SymbolConfiguration(pointSize: 17, weight: .semibold)
        icon.image = NSImage(systemSymbolName: symbol, accessibilityDescription: text)?.withSymbolConfiguration(cfg)
        icon.contentTintColor = color
        iconBG.layer?.backgroundColor = color.withAlphaComponent(0.22).cgColor
        iconBG.frame = NSRect(x: 26, y: 16, width: 40, height: 40)
        icon.frame = iconBG.frame.insetBy(dx: 9, dy: 9)
        title.stringValue = text
        title.frame = NSRect(x: 78, y: 34, width: cw - 130, height: 20)
        subtitle.stringValue = detail
        subtitle.frame = NSRect(x: 78, y: 15, width: cw - 130, height: 17)
        dot.layer?.backgroundColor = color.cgColor
        dot.frame = NSRect(x: cw - 40, y: 30, width: 10, height: 10)
        dot.layer?.cornerRadius = 5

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
            self?.content.frame = contentFrame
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
        if CommandLine.arguments.contains("--hud-demo") {  // test hook: keep it up
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { [weak self] in
                self?.content.frame = contentFrame; self?.content.alphaValue = 1
            }
            return
        }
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
    let volumeRepeater = KeyRepeater()
    var pendingR1: DispatchWorkItem?  // R1 waits a moment, in case it's the start of R1 + R2
    var switching = false             // R1 + R2 held: left stick switches apps / windows
    var cmdHeld = false               // Cmd is down, so the macOS app switcher is on screen
    var stickDir: StickDir?
    var nextStep: TimeInterval = 0
    var testing = false
    var touchLast: (x: Float, y: Float)?  // finger position on the touchpad, nil = not touching
    var touchFreezeUntil: TimeInterval = 0
    var moveRemainder = CGPoint.zero
    var lastMove: (time: TimeInterval, to: CGPoint) = (-1, .zero)
    var clickCount: Int64 = 0
    var lastClick: (time: TimeInterval, at: CGPoint) = (0, .zero)
    var lastEscape: TimeInterval = -100
    let phone = PhoneRemote()
    lazy var phoneWindow = PhoneWindow(phone)
    var phoneItem: NSMenuItem!
    var phoneOffItem: NSMenuItem!
    var phoneForgetItem: NSMenuItem!
    var phoneSwitchEnd: DispatchWorkItem?  // set while the phone has the app switcher open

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
                     "L1 / R1: volume down / up",
                     "Touchpad: slide to move the mouse, press to click",
                     "△: leave fullscreen, or go back a page",
                     "Hold R1 + R2, left stick ←→: switch app, ↑↓: switch window",
                     "Media: D-pad seek & volume, X play/pause, ○ fullscreen",
                     "Mouse: left stick move, right stick scroll, X click, □ right click"] {
            menu.addItem(NSMenuItem(title: line, action: nil, keyEquivalent: ""))
        }
        menu.addItem(.separator())
        phoneItem = NSMenuItem(title: "", action: #selector(phoneShow), keyEquivalent: "")
        phoneForgetItem = NSMenuItem(title: "Forget all phones", action: #selector(phoneForget), keyEquivalent: "")
        phoneOffItem = NSMenuItem(title: "Turn phone remote off", action: #selector(phoneOff), keyEquivalent: "")
        for i in [phoneItem!, phoneForgetItem!, phoneOffItem!] { i.target = self; menu.addItem(i) }
        menu.addItem(.separator())
        let ax = NSMenuItem(title: "Open Accessibility Settings", action: #selector(openAX), keyEquivalent: "")
        ax.target = self
        menu.addItem(ax)
        menu.addItem(NSMenuItem(title: "Quit PadSeek", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        statusItem.menu = menu

        let opts = [kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary
        let ok = AXIsProcessTrustedWithOptions(opts)
        plog("launch, accessibility trusted = \(ok), controllers = \(GCController.controllers().count)")

        GCController.shouldMonitorBackgroundEvents = true
        NotificationCenter.default.addObserver(self, selector: #selector(connected(_:)), name: .GCControllerDidConnect, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(disconnected(_:)), name: .GCControllerDidDisconnect, object: nil)
        GCController.startWirelessControllerDiscovery(completionHandler: nil)
        GCController.controllers().forEach(attach)

        // Test hook: `PadSeek --hud-demo` shows the popup without a controller.
        if CommandLine.arguments.contains("--hud-demo") {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self] in
                self?.active = true; self?.announce()
            }
        }

        // Test hook: `PadSeek --switch-test` runs volume and app switching without a controller.
        if CommandLine.arguments.contains("--switch-test") { runSwitchTest() }

        // Test hook: `PadSeek --touch-test` runs the touchpad and Triangle without a controller.
        if CommandLine.arguments.contains("--touch-test") { runTouchTest() }

        phone.onCommand = { [weak self] in self?.phoneCommand($0) }
        phone.onPhoneGone = { [weak self] in self?.releaseAll() }
        phone.onChange = { [weak self] in self?.phoneChanged() }
        if UserDefaults.standard.bool(forKey: "phoneOn") { phone.start() }
        phoneChanged()
        // `PadSeek --phone` opens the code to scan straight away.
        if CommandLine.arguments.contains("--phone") { phoneShow() }

        mouseTimer = Timer.scheduledTimer(withTimeInterval: 1.0 / 120.0, repeats: true) { [weak self] _ in self?.mouseTick() }
        refresh()
    }

    func applicationWillTerminate(_ notification: Notification) { releaseAll() }

    // MARK: Controller wiring

    @objc func connected(_ n: Notification) { if let c = n.object as? GCController { attach(c) } }

    @objc func disconnected(_ n: Notification) {
        if (n.object as? GCController) === controller { controller = nil; pad = nil }
        releaseAll()
        active = false  // safety: always come back Off after a disconnect
        refresh()
    }

    func attach(_ c: GCController) {
        plog("controller seen: \(c.vendorName ?? "?") type=\(type(of: c.physicalInputProfile)) extended=\(c.extendedGamepad != nil) create=\(c.extendedGamepad?.buttonOptions != nil)")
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
            plog("Options \(pressed ? "down" : "up")")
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
            plog("Create \(pressed ? "down" : "up")")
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
        // Circle = buttonB: fullscreen in Media mode ("f" works in YouTube, Netflix, VLC, most web players)
        p.buttonB.pressedChangedHandler = { [weak self] _, _, pressed in
            guard let self = self, pressed, self.active, self.mode == .media else { return }
            self.tap(.f)
        }
        p.buttonX.pressedChangedHandler = { [weak self] _, _, pressed in
            guard let self = self, self.active, self.mode == .mouse else { return }
            self.mouseButton(left: false, down: pressed)
        }
        // Triangle = buttonY: back, in both modes.
        p.buttonY.pressedChangedHandler = { [weak self] _, _, pressed in
            guard let self = self, pressed, self.active, !self.switching else { return }
            self.goBack()
        }
        // Touchpad press = left click, in both modes.
        (p as? GCDualSenseGamepad)?.touchpadButton.pressedChangedHandler = { [weak self] _, _, pressed in
            guard let self = self, self.active else { return }
            self.touchClick(pressed)
        }
        // L1 = volume down, R1 = volume up (hold to keep going), in both modes.
        p.leftShoulder.pressedChangedHandler = { [weak self] _, _, pressed in self?.volumeButton(up: false, pressed: pressed) }
        p.rightShoulder.pressedChangedHandler = { [weak self] _, _, pressed in self?.volumeButton(up: true, pressed: pressed) }
        refresh()
    }

    // MARK: Touchpad

    func touchClick(_ down: Bool) {
        // Pressing the pad wobbles the finger, so hold the cursor still for a moment.
        if down { touchFreezeUntil = ProcessInfo.processInfo.systemUptime + 0.15 }
        mouseButton(left: true, down: down)
    }

    // x / y are -1...1 across the pad, and exactly 0,0 when no finger is on it.
    func touchTick(x: Float, y: Float) {
        guard active, !switching, x != 0 || y != 0 else { touchLast = nil; moveRemainder = .zero; return }
        defer { touchLast = (x, y) }
        guard let last = touchLast, ProcessInfo.processInfo.systemUptime > touchFreezeUntil else { return }
        // The pad is wider than tall, so scale y to keep diagonal movement true.
        let dx = Double(x - last.x), dy = Double(y - last.y) * 0.55
        let dist = (dx * dx + dy * dy).squareRoot()
        guard dist > 0, dist < 0.4, AXIsProcessTrusted() else { return }  // a big jump is a new touch, not a slide
        let gain = 450 + min(dist / 0.03, 1) * 1100  // slow = precise, fast = across the screen
        moveRemainder.x += CGFloat(dx * gain)
        moveRemainder.y -= CGFloat(dy * gain)
        let mx = moveRemainder.x.rounded(.towardZero), my = moveRemainder.y.rounded(.towardZero)
        guard mx != 0 || my != 0 else { return }
        moveRemainder.x -= mx; moveRemainder.y -= my
        moveCursor(dx: mx, dy: my)
    }

    func moveCursor(dx: CGFloat, dy: CGFloat) {
        var pt = cursor()
        pt.x += dx
        pt.y += dy
        pt = clampToDisplays(pt)
        lastMove = (ProcessInfo.processInfo.systemUptime, pt)
        CGEvent(mouseEventSource: nil, mouseType: leftDown ? .leftMouseDragged : .mouseMoved,
                mouseCursorPosition: pt, mouseButton: .left)?.post(tap: .cghidEventTap)
    }

    // MARK: Back (Triangle)

    // In fullscreen: Esc leaves the video. Otherwise Cmd+[ goes back (browsers, Finder, most apps).
    // If the window itself is fullscreen Esc changes nothing, so a second press goes back.
    func goBack() {
        guard trusted() else { return }
        let now = ProcessInfo.processInfo.systemUptime
        let full = frontWindow().map { w -> Bool in
            var v: CFTypeRef?
            AXUIElementCopyAttributeValue(w, "AXFullScreen" as CFString, &v)
            return (v as? Bool) ?? false
        } ?? false
        let escape = full && now - lastEscape > 3
        if testing { plog("test back, fullscreen=\(full), sends \(escape ? "Esc" : "Cmd+[")") }
        if escape { lastEscape = now; chord(53, []) } else { lastEscape = -100; chord(33, .maskCommand) }
    }

    func frontWindow() -> AXUIElement? {
        guard let pid = NSWorkspace.shared.frontmostApplication?.processIdentifier else { return nil }
        let app = AXUIElementCreateApplication(pid)
        AXUIElementSetMessagingTimeout(app, 0.3)
        var v: CFTypeRef?
        guard AXUIElementCopyAttributeValue(app, kAXFocusedWindowAttribute as CFString, &v) == .success, let w = v else { return nil }
        return (w as! AXUIElement)
    }

    // Needs the page from the test server in front: click = next page, click = fullscreen, back, back.
    func runTouchTest() {
        func at(_ t: Double, _ f: @escaping () -> Void) { DispatchQueue.main.asyncAfter(deadline: .now() + t, execute: f) }
        func click(_ t: Double) { at(t) { self.touchClick(true) }; at(t + 0.08) { self.touchClick(false) } }
        testing = true
        active = true
        at(1.0) {
            if let w = self.frontWindow() {
                var p: CFTypeRef?, s: CFTypeRef?, pos = CGPoint.zero, size = CGSize.zero
                AXUIElementCopyAttributeValue(w, kAXPositionAttribute as CFString, &p)
                AXUIElementCopyAttributeValue(w, kAXSizeAttribute as CFString, &s)
                if let p = p, let s = s {
                    AXValueGetValue(p as! AXValue, .cgPoint, &pos); AXValueGetValue(s as! AXValue, .cgSize, &size)
                }
                let c = self.cursor()
                self.moveCursor(dx: pos.x + size.width / 2 - c.x, dy: pos.y + size.height / 2 - c.y)
            }
            plog("test start, front=\(NSWorkspace.shared.frontmostApplication?.localizedName ?? "?")")
        }
        at(1.5) { plog("test touch from \(self.cursor())") }
        for i in 0..<40 { at(1.6 + Double(i) / 120) { self.touchTick(x: 0.1 + Float(i) * 0.01, y: 0.1) } }
        at(2.2) { self.touchTick(x: 0, y: 0); plog("test touch to \(self.cursor())") }
        click(2.5)
        click(4.5)
        at(7.5) { self.goBack() }
        at(10.0) { self.goBack() }
        at(12.0) { self.active = false; self.testing = false; plog("test end") }
    }

    // MARK: Volume (L1 / R1)

    func volumeButton(up: Bool, pressed: Bool) {
        let wasPending = pendingR1 != nil
        pendingR1?.cancel(); pendingR1 = nil
        volumeRepeater.stop()
        guard active, !switching else { return }
        if !up {
            if pressed { volumeRepeater.start(every: 0.1) { [weak self] in self?.volumeStep(up: false) } }
        } else if pressed {
            guard (pad?.rightTrigger.value ?? 0) < 0.3 else { return }  // R2 already down: this is the combo
            let work = DispatchWorkItem { [weak self] in
                guard let self = self else { return }
                self.pendingR1 = nil
                self.volumeRepeater.start(every: 0.1) { [weak self] in self?.volumeStep(up: true) }
            }
            pendingR1 = work
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.2, execute: work)
        } else if wasPending {
            volumeStep(up: true)  // quick tap
        }
    }

    // TVs and monitors over HDMI often have no volume macOS can change.
    func macCanSetVolume() -> Bool {
        var dev = AudioDeviceID(0), size = UInt32(MemoryLayout<AudioDeviceID>.size)
        var addr = AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyDefaultOutputDevice,
                                              mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
        guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &addr, 0, nil, &size, &dev) == noErr else { return true }
        addr.mSelector = kAudioHardwareServiceDeviceProperty_VirtualMainVolume
        addr.mScope = kAudioDevicePropertyScopeOutput
        var settable = DarwinBoolean(false)
        return AudioObjectHasProperty(dev, &addr) && AudioObjectIsPropertySettable(dev, &addr, &settable) == noErr && settable.boolValue
    }

    // The same event the keyboard's volume keys send, so macOS shows its own volume display.
    // If macOS can't change this speaker's volume, use the video player's volume (Up / Down arrow).
    func volumeStep(up: Bool, anyMode: Bool = false) {
        guard trusted() else { return }
        let mac = macCanSetVolume()
        if testing { plog("test volume \(up ? "up" : "down"), via \(mac ? "mac volume" : "player arrows")") }
        if !mac {
            if mode == .media || anyMode { tap(up ? .up : .down) }
            return
        }
        for state in [0xA, 0xB] {  // key down, key up
            NSEvent.otherEvent(with: .systemDefined, location: .zero, modifierFlags: NSEvent.ModifierFlags(rawValue: UInt(state << 8)),
                               timestamp: 0, windowNumber: 0, context: nil, subtype: 8,
                               data1: ((up ? 0 : 1) << 16) | (state << 8), data2: -1)?.cgEvent?.post(tap: .cghidEventTap)
        }
    }

    // MARK: App / window switching (R1 + R2 + left stick)

    func switchTick(r1: Bool, r2: Float, x: Float, y: Float) {
        let held = active && r1 && r2 > (switching ? 0.3 : 0.5)
        guard held, AXIsProcessTrusted() else { if switching && phoneSwitchEnd == nil { endSwitching() }; return }
        if !switching {
            releaseAll()
            switching = true
            stickDir = nil
        }
        // One step per flick; holding the stick keeps stepping.
        guard max(abs(x), abs(y)) > (stickDir == nil ? 0.6 : 0.35) else { stickDir = nil; return }
        let dir: StickDir = abs(x) >= abs(y) ? (x > 0 ? .right : .left) : (y > 0 ? .up : .down)
        let now = ProcessInfo.processInfo.systemUptime
        if dir != stickDir { nextStep = now + 0.5 } else if now < nextStep { return } else { nextStep = now + 0.25 }
        stickDir = dir
        step(dir)
    }

    func step(_ dir: StickDir) {
        switch dir {
        case .left, .right:
            if !cmdHeld { cmdHeld = true; postKey(55, down: true, flags: .maskCommand) }
            chord(48, dir == .left ? [.maskCommand, .maskShift] : .maskCommand)  // Tab
        case .up, .down:
            guard !cmdHeld else { return }  // app switcher is open: up/down does nothing there
            chord(50, dir == .up ? [.maskCommand, .maskShift] : .maskCommand)    // ` = next window of this app
        }
    }

    func endSwitching() {
        switching = false
        phoneSwitchEnd?.cancel(); phoneSwitchEnd = nil
        stickDir = nil
        if cmdHeld { cmdHeld = false; postKey(55, down: false, flags: []) }  // letting go picks the app
    }

    func chord(_ key: CGKeyCode, _ flags: CGEventFlags) {
        postKey(key, down: true, flags: flags)
        postKey(key, down: false, flags: flags)
    }

    func postKey(_ key: CGKeyCode, down: Bool, flags: CGEventFlags) {
        let e = CGEvent(keyboardEventSource: CGEventSource(stateID: .hidSystemState), virtualKey: key, keyDown: down)
        e?.flags = flags
        e?.post(tap: .cghidEventTap)
    }

    func runSwitchTest() {
        func at(_ t: Double, _ f: @escaping () -> Void) { DispatchQueue.main.asyncAfter(deadline: .now() + t, execute: f) }
        func front() -> String { NSWorkspace.shared.frontmostApplication?.localizedName ?? "?" }
        testing = true
        active = true
        at(1.0) { plog("test start, front=\(front())"); self.volumeStep(up: true) }
        at(2.0) { self.volumeStep(up: false) }
        for (n, t) in [3.0, 5.0].enumerated() {  // switch away, then back
            at(t) { self.switchTick(r1: true, r2: 1, x: 1, y: 0) }
            at(t + 0.4) { self.switchTick(r1: false, r2: 0, x: 0, y: 0) }
            at(t + 1.2) { plog("test switch \(n + 1), front=\(front()), cmdHeld=\(self.cmdHeld)") }
        }
        at(7.0) { self.active = false; self.testing = false }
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
        plog("toggled, active = \(active)")
        releaseAll()
        if active { mode = .media }
        refresh()
        announce()
    }

    // Small buzz in the controller: two taps = on, one long tap = off, one tap = mode switch.
    var hapticEngine: CHHapticEngine?
    func buzz(_ taps: Int, strong: Bool = false) {
        guard let c = controller else { return }
        if hapticEngine == nil {
            hapticEngine = c.haptics?.createEngine(withLocality: .default)
            hapticEngine?.isAutoShutdownEnabled = true
        }
        guard let engine = hapticEngine else { return }
        let events = (0..<taps).map { i in
            CHHapticEvent(eventType: .hapticContinuous, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: strong ? 0.9 : 0.6),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.8)],
                relativeTime: Double(i) * 0.14, duration: strong ? 0.18 : 0.07)
        }
        do {
            try engine.start()
            try engine.makePlayer(with: CHHapticPattern(events: events, parameters: [])).start(atTime: 0)
        } catch { hapticEngine = nil }
    }

    // Adaptive triggers: normal when off, light resistance in Media, firmer in Mouse,
    // so you can feel which mode you're in.
    func setTriggers() {
        guard let ds = controller?.physicalInputProfile as? GCDualSenseGamepad else { return }
        for t in [ds.leftTrigger, ds.rightTrigger] {
            if !active { t.setModeOff() }
            else if mode == .media { t.setModeFeedbackWithStartPosition(0.0, resistiveStrength: 0.25) }
            else { t.setModeFeedbackWithStartPosition(0.0, resistiveStrength: 0.6) }
        }
    }

    func announce() {
        setTriggers()
        if !active { buzz(1, strong: true) } else if mode == .media { buzz(active ? 2 : 1) } else { buzz(1) }
        let ax = AXIsProcessTrusted()
        plog("announce active=\(active) mode=\(mode) accessibility=\(ax)")
        if active && !ax {
            hud.show(symbol: "exclamationmark.triangle.fill", text: "Needs permission", detail: "Settings › Accessibility › turn on PadSeek", color: .systemOrange)
            return
        }
        if !active {
            hud.show(symbol: "gamecontroller.fill", text: "Mouse mode off", detail: "Press Options + Create to turn on", color: .systemGray)
        } else if mode == .media {
            hud.show(symbol: "play.fill", text: "Media mode on", detail: "X plays / pauses  ·  ○ fullscreen", color: .systemBlue)
        } else {
            hud.show(symbol: "cursorarrow", text: "Mouse mode on", detail: "Left stick moves  ·  X clicks", color: .systemGreen)
        }
    }

    func releaseAll() {
        repeaters.values.forEach { $0.stop() }
        pendingR1?.cancel(); pendingR1 = nil
        volumeRepeater.stop()
        if switching { endSwitching() }  // never leave Cmd stuck down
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
        guard !switching, trusted() else { return }
        // Arrow keys carry the Fn flag, and macOS lets it leak into the next key unless every key
        // says which flags it has. Fn + F is a system shortcut, so F right after an arrow got lost.
        let arrow = [Key.left, .right, .up, .down].contains(key)
        chord(key.rawValue, arrow ? [.maskSecondaryFn, .maskNumericPad] : [])
    }

    // macOS reports the cursor a little late, so while we're moving it, trust our own last
    // position. Otherwise quick small moves start from an old spot and get lost.
    func cursor() -> CGPoint {
        if ProcessInfo.processInfo.systemUptime - lastMove.time < 0.05 { return lastMove.to }
        return CGEvent(source: nil)?.location ?? .zero
    }

    func mouseButton(left: Bool, down: Bool) {
        guard !(down && switching), trusted() else { return }
        let type: CGEventType = left ? (down ? .leftMouseDown : .leftMouseUp) : (down ? .rightMouseDown : .rightMouseUp)
        if left { leftDown = down } else { rightDown = down }
        let at = cursor(), now = ProcessInfo.processInfo.systemUptime
        if left && down {  // two quick clicks in one spot = double click
            let again = now - lastClick.time < NSEvent.doubleClickInterval && hypot(at.x - lastClick.at.x, at.y - lastClick.at.y) < 6
            clickCount = again ? clickCount + 1 : 1
            lastClick = (now, at)
        }
        let e = CGEvent(mouseEventSource: nil, mouseType: type, mouseCursorPosition: at, mouseButton: left ? .left : .right)
        e?.setIntegerValueField(.mouseEventClickState, value: left ? clickCount : 1)
        e?.post(tap: .cghidEventTap)
    }

    func mouseTick() {
        if let p = pad, !testing {
            switchTick(r1: p.rightShoulder.isPressed, r2: p.rightTrigger.value,
                       x: p.leftThumbstick.xAxis.value, y: p.leftThumbstick.yAxis.value)
            if let pad = (p as? GCDualSenseGamepad)?.touchpadPrimary { touchTick(x: pad.xAxis.value, y: pad.yAxis.value) }
        }
        guard active, !switching, mode == .mouse, let p = pad, AXIsProcessTrusted() else { return }

        // Cursor: curved response, fine control near center, fast at the edge.
        let x = Double(p.leftThumbstick.xAxis.value), y = Double(p.leftThumbstick.yAxis.value)
        let mag = min(1, (x * x + y * y).squareRoot())
        if mag > 0.12 {
            let speed = pow((mag - 0.12) / 0.88, 2) * 22.0
            moveCursor(dx: CGFloat(x / mag * speed), dy: CGFloat(-y / mag * speed))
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

    // MARK: Phone remote

    // Works whether or not a controller is connected or turned on.
    func phoneCommand(_ m: [Any]) {
        func num(_ i: Int) -> Double {
            guard m.count > i, let n = (m[i] as? NSNumber)?.doubleValue, n.isFinite else { return 0 }
            return min(max(n, -3000), 3000)
        }
        guard let name = m.first as? String, trusted() else { return }
        switch name {
        case "move":
            moveRemainder.x += CGFloat(num(1)); moveRemainder.y += CGFloat(num(2))
            let mx = moveRemainder.x.rounded(.towardZero), my = moveRemainder.y.rounded(.towardZero)
            guard mx != 0 || my != 0 else { return }
            moveRemainder.x -= mx; moveRemainder.y -= my
            moveCursor(dx: mx, dy: my)
        case "scroll":
            CGEvent(scrollWheelEvent2Source: nil, units: .pixel, wheelCount: 2,
                    wheel1: Int32(num(2)), wheel2: Int32(num(1)), wheel3: 0)?.post(tap: .cghidEventTap)
        case "down": if !leftDown { mouseButton(left: true, down: true) }
        case "up": if leftDown { mouseButton(left: true, down: false) }
        case "right": mouseButton(left: false, down: true); mouseButton(left: false, down: false)
        case "play": tap(.space)
        case "seekback": tap(.left)
        case "seekfwd": tap(.right)
        case "full": tap(.f)
        case "back": if !switching { goBack() }
        case "voldown": volumeStep(up: false, anyMode: true)
        case "volup": volumeStep(up: true, anyMode: true)
        case "apps":  // one tap = last app, more taps = further along, pause = pick it
            if !switching { releaseAll(); switching = true }
            phoneSwitchEnd?.cancel()
            step(.right)
            let end = DispatchWorkItem { [weak self] in self?.endSwitching() }
            phoneSwitchEnd = end
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.8, execute: end)
        case "enter": chord(36, [])
        case "type":  // delete some characters, then type some
            for _ in 0..<Int(min(max(num(1), 0), 200)) { chord(51, []) }
            if m.count > 2, let text = m[2] as? String { typeText(text) }
        default: break
        }
    }

    func typeText(_ text: String) {
        for ch in text.prefix(1000) {  // one at a time, so no character is split
            let u = Array(String(ch).utf16)
            for down in [true, false] {
                let e = CGEvent(keyboardEventSource: CGEventSource(stateID: .hidSystemState), virtualKey: 0, keyDown: down)
                e?.flags = []
                e?.keyboardSetUnicodeString(stringLength: u.count, unicodeString: u)
                e?.post(tap: .cghidEventTap)
            }
        }
    }

    func phoneChanged() {
        let n = phone.connected
        phoneItem.title = phone.problem ?? (n > 0 ? "📱 Phone connected" : "📱 Use your phone as a remote…")
        phoneOffItem.isHidden = !phone.running
        phoneForgetItem.isHidden = !phone.running
        if n > 0 && phoneWindow.isOpen {
            phoneWindow.close()
            hud.show(symbol: "iphone", text: "Phone connected", detail: "Slide on your phone to move the mouse", color: .systemGreen)
        }
    }

    @objc func phoneShow() {
        phone.start()
        guard phone.running else { return }
        UserDefaults.standard.set(true, forKey: "phoneOn")
        phoneWindow.show()
    }

    @objc func phoneOff() {
        UserDefaults.standard.set(false, forKey: "phoneOn")
        phoneWindow.close()
        phone.stop()
    }

    @objc func phoneForget() { phoneWindow.close(); phone.forgetPhones() }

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
