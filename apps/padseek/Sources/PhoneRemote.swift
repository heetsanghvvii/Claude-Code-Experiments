import AppKit
import CoreImage
import CryptoKit
import Network
import SystemConfiguration

// Phone remote: PadSeek serves a small web page on the home Wi-Fi. Opened on a phone, the page
// is a touchpad + remote for this Mac. Off until the user turns it on from the menu.
//
// Port 8717 : the page (HTTP)
// Port 8718 : commands (WebSocket)
//
// The QR code holds a random key after the "#", which browsers never send over the network.
// The phone proves it has the key by signing a one-time challenge, so the key itself is
// never sent either. Without it, nothing on the Wi-Fi can send commands.
final class PhoneRemote {
    static let pagePort: UInt16 = 8717, socketPort: UInt16 = 8718

    final class Phone {
        let conn: NWConnection
        let challenge = PhoneRemote.randomHex(16)
        var signedIn = false
        var lastSeen = ProcessInfo.processInfo.systemUptime
        init(_ c: NWConnection) { conn = c }
    }

    var onCommand: (([Any]) -> Void)?
    var onChange: (() -> Void)?      // started, stopped, phone joined or left
    var onPhoneGone: (() -> Void)?   // let go of anything the phone was holding down
    private(set) var running = false
    private(set) var problem: String?
    private var pageListener: NWListener?
    private var socketListener: NWListener?
    private var phones: [ObjectIdentifier: Phone] = [:]
    private var timer: Timer?

    var connected: Int { phones.values.filter { $0.signedIn }.count }

    static func randomHex(_ bytes: Int) -> String {
        var g = SystemRandomNumberGenerator()
        return (0..<bytes).map { _ in String(format: "%02x", UInt8.random(in: 0...255, using: &g)) }.joined()
    }

    var key: String {
        if let k = UserDefaults.standard.string(forKey: "phoneKey") { return k }
        let k = PhoneRemote.randomHex(16)
        UserDefaults.standard.set(k, forKey: "phoneKey")
        return k
    }

    /// Makes every phone scan again.
    func forgetPhones() {
        UserDefaults.standard.removeObject(forKey: "phoneKey")
        phones.values.forEach(drop)
    }

    // The .local name keeps working when the Wi-Fi hands out a new address.
    func link(useAddress: Bool) -> String {
        let host = (useAddress ? PhoneRemote.wifiAddress() : nil) ?? PhoneRemote.localName() ?? ProcessInfo.processInfo.hostName
        return "http://\(host):\(PhoneRemote.pagePort)/#\(key)"
    }

    static func localName() -> String? { SCDynamicStoreCopyLocalHostName(nil).map { "\($0).local" } }

    static func wifiAddress() -> String? {
        var list: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&list) == 0 else { return nil }
        defer { freeifaddrs(list) }
        var found: [String: String] = [:]
        var p = list
        while let i = p {
            p = i.pointee.ifa_next
            guard let a = i.pointee.ifa_addr, a.pointee.sa_family == UInt8(AF_INET) else { continue }
            let name = String(cString: i.pointee.ifa_name)
            var host = [CChar](repeating: 0, count: Int(NI_MAXHOST))
            guard name.hasPrefix("en"),
                  getnameinfo(a, socklen_t(a.pointee.sa_len), &host, socklen_t(host.count), nil, 0, NI_NUMERICHOST) == 0 else { continue }
            found[name] = String(cString: host)
        }
        return found["en0"] ?? found.sorted { $0.key < $1.key }.first?.value
    }

    // MARK: Start / stop

    func start() {
        guard !running else { return }
        problem = nil
        do {
            let page = NWParameters.tcp
            page.allowLocalEndpointReuse = true
            let socket = NWParameters.tcp
            socket.allowLocalEndpointReuse = true
            (socket.defaultProtocolStack.transportProtocol as? NWProtocolTCP.Options)?.noDelay = true
            let ws = NWProtocolWebSocket.Options()
            ws.autoReplyPing = true
            ws.maximumMessageSize = 8192
            socket.defaultProtocolStack.applicationProtocols.insert(ws, at: 0)
            pageListener = try listen(page, PhoneRemote.pagePort) { [weak self] in self?.servePage($0) }
            socketListener = try listen(socket, PhoneRemote.socketPort) { [weak self] in self?.accept($0) }
        } catch {
            fail(error)
            return
        }
        running = true
        // A phone that locks or walks off goes quiet without saying goodbye.
        timer = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in
            guard let self = self else { return }
            let now = ProcessInfo.processInfo.systemUptime
            for p in self.phones.values where now - p.lastSeen > 4 { self.drop(p) }
        }
        onChange?()
    }

    func stop() {
        pageListener?.cancel(); socketListener?.cancel()
        pageListener = nil; socketListener = nil
        timer?.invalidate(); timer = nil
        phones.values.forEach(drop)
        running = false
        onChange?()
    }

    private func fail(_ error: Error) {
        plog("phone remote failed: \(error)")
        stop()
        problem = "Phone remote couldn't start"
        onChange?()
    }

    private func listen(_ params: NWParameters, _ port: UInt16, _ accept: @escaping (NWConnection) -> Void) throws -> NWListener {
        let l = try NWListener(using: params, on: NWEndpoint.Port(rawValue: port)!)
        l.newConnectionHandler = accept
        l.stateUpdateHandler = { [weak self] in if case .failed(let e) = $0 { self?.fail(e) } }
        l.start(queue: .main)
        return l
    }

    // MARK: Page

    private func servePage(_ c: NWConnection) {
        c.start(queue: .main)
        DispatchQueue.main.asyncAfter(deadline: .now() + 10) { c.cancel() }
        readRequest(c, Data())
    }

    private func readRequest(_ c: NWConnection, _ sofar: Data) {
        c.receive(minimumIncompleteLength: 1, maximumLength: 8192) { [weak self] data, _, done, error in
            guard let self = self, let data = data, error == nil else { c.cancel(); return }
            let all = sofar + data
            guard let end = all.range(of: Data("\r\n\r\n".utf8)) else {
                if done || all.count > 16384 { c.cancel() } else { self.readRequest(c, all) }
                return
            }
            let line = String(decoding: all[..<end.lowerBound], as: UTF8.self).components(separatedBy: "\r\n")[0].split(separator: " ")
            let path = line.count > 1 ? line[1].split(separator: "?")[0] : ""
            var status = "200 OK", type = "text/html; charset=utf-8", body = Data()
            if line.first != "GET" { status = "405 Method Not Allowed" }
            else if path == "/" { body = Data(phonePage.utf8) }
            else if path == "/icon.png" { type = "image/png"; body = PhoneRemote.icon }
            else { status = "404 Not Found" }
            let head = "HTTP/1.1 \(status)\r\nContent-Type: \(type)\r\nContent-Length: \(body.count)\r\n"
                + "Cache-Control: no-cache\r\nX-Frame-Options: DENY\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\n\r\n"
            c.send(content: Data(head.utf8) + body, contentContext: .finalMessage, isComplete: true,
                   completion: .contentProcessed { _ in c.cancel() })
        }
    }

    // Home Screen icon.
    private static let icon: Data = {
        let px = 180
        guard let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: px, pixelsHigh: px, bitsPerSample: 8, samplesPerPixel: 4,
                                         hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)
        else { return Data() }
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
        NSColor.black.setFill()
        NSRect(x: 0, y: 0, width: px, height: px).fill()
        let cfg = NSImage.SymbolConfiguration(pointSize: 92, weight: .medium)
        if let s = NSImage(systemSymbolName: "cursorarrow", accessibilityDescription: nil)?.withSymbolConfiguration(cfg) {
            let white = NSImage(size: s.size, flipped: false) { r in
                s.draw(in: r); NSColor.white.set(); r.fill(using: .sourceAtop); return true
            }
            white.draw(at: NSPoint(x: (180 - s.size.width) / 2, y: (180 - s.size.height) / 2), from: .zero, operation: .sourceOver, fraction: 1)
        }
        NSGraphicsContext.restoreGraphicsState()
        return rep.representation(using: .png, properties: [:]) ?? Data()
    }()

    // MARK: Commands

    private func accept(_ c: NWConnection) {
        guard phones.count < 8 else { c.cancel(); return }
        let phone = Phone(c)
        phones[ObjectIdentifier(phone)] = phone
        c.stateUpdateHandler = { [weak self, weak phone] state in
            guard let self = self, let phone = phone else { return }
            switch state {
            case .ready: self.send(["challenge", phone.challenge], to: phone)
            case .failed, .cancelled: self.drop(phone)
            default: break
            }
        }
        c.start(queue: .main)
        read(phone)
    }

    private func read(_ phone: Phone) {
        phone.conn.receiveMessage { [weak self, weak phone] data, context, _, error in
            guard let self = self, let phone = phone else { return }
            let meta = context?.protocolMetadata(definition: NWProtocolWebSocket.definition) as? NWProtocolWebSocket.Metadata
            guard error == nil, let data = data, meta?.opcode != .close,
                  self.phones[ObjectIdentifier(phone)] != nil else { self.drop(phone); return }
            if let msg = (try? JSONSerialization.jsonObject(with: data)) as? [Any], let name = msg.first as? String {
                self.handle(name, msg, phone)
            }
            self.read(phone)
        }
    }

    private func handle(_ name: String, _ msg: [Any], _ phone: Phone) {
        if !phone.signedIn {
            guard name == "sign", msg.count == 2, let hex = msg[1] as? String,
                  HMAC<SHA256>.isValidAuthenticationCode(PhoneRemote.bytes(hex), authenticating: Data(phone.challenge.utf8),
                                                         using: SymmetricKey(data: Data(key.utf8))) else {
                send(["denied"], to: phone)
                return  // the 4 second timer closes it
            }
            phone.signedIn = true
            phone.lastSeen = ProcessInfo.processInfo.systemUptime
            plog("phone connected")
            sendStatus(to: phone)
            onChange?()
            return
        }
        phone.lastSeen = ProcessInfo.processInfo.systemUptime
        if name == "ping" { sendStatus(to: phone) } else { onCommand?(msg) }
    }

    private func sendStatus(to phone: Phone) {
        send(["ok", Host.current().localizedName ?? "Mac", AXIsProcessTrusted()], to: phone)
    }

    private static func bytes(_ hex: String) -> Data {
        let h = Array(hex.utf8)
        guard h.count == 64 else { return Data() }
        return Data(stride(from: 0, to: 64, by: 2).compactMap { UInt8(String(decoding: h[$0...$0 + 1], as: UTF8.self), radix: 16) })
    }

    private func send(_ msg: [Any], to phone: Phone) {
        guard let d = try? JSONSerialization.data(withJSONObject: msg) else { return }
        let ctx = NWConnection.ContentContext(identifier: "t", metadata: [NWProtocolWebSocket.Metadata(opcode: .text)])
        phone.conn.send(content: d, contentContext: ctx, isComplete: true, completion: .idempotent)
    }

    private func drop(_ phone: Phone) {
        guard phones.removeValue(forKey: ObjectIdentifier(phone)) != nil else { return }
        phone.conn.cancel()
        guard phone.signedIn else { return }
        plog("phone disconnected")
        onPhoneGone?()
        onChange?()
    }
}

// The window with the code to scan.
final class PhoneWindow: NSObject {
    private let remote: PhoneRemote
    private var window: NSWindow?
    private let code = NSImageView()
    private let other = NSButton(title: "", target: nil, action: nil)
    private var useAddress = false

    init(_ r: PhoneRemote) { remote = r }

    var isOpen: Bool { window?.isVisible == true }
    func close() { window?.orderOut(nil) }

    func show() {
        if window == nil { build() }
        useAddress = false
        update()
        window?.center()
        NSApp.activate(ignoringOtherApps: true)
        window?.makeKeyAndOrderFront(nil)
    }

    private func build() {
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 340, height: 440), styleMask: [.titled, .closable], backing: .buffered, defer: false)
        w.title = "Use your phone as a remote"
        w.isReleasedWhenClosed = false
        let head = NSTextField(labelWithString: "Scan with your iPhone camera")
        head.font = .systemFont(ofSize: 17, weight: .semibold)
        let note = NSTextField(wrappingLabelWithString: "Your phone must be on the same Wi-Fi as this Mac. Anyone with this code can control the Mac, so don't share it.")
        note.alignment = .center
        note.textColor = .secondaryLabelColor
        note.preferredMaxLayoutWidth = 280
        code.imageScaling = .scaleProportionallyUpOrDown
        other.isBordered = false
        other.contentTintColor = .linkColor
        other.target = self
        other.action = #selector(swap)
        let stack = NSStackView(views: [head, code, note, other])
        stack.orientation = .vertical
        stack.spacing = 16
        stack.edgeInsets = NSEdgeInsets(top: 22, left: 24, bottom: 20, right: 24)
        w.contentView = stack
        code.widthAnchor.constraint(equalToConstant: 250).isActive = true
        code.heightAnchor.constraint(equalToConstant: 250).isActive = true
        window = w
    }

    @objc private func swap() { useAddress.toggle(); update() }

    private func update() {
        other.title = useAddress ? "Show the first code" : "Page not opening? Try another code"
        guard let f = CIFilter(name: "CIQRCodeGenerator") else { return }
        f.setValue(Data(remote.link(useAddress: useAddress).utf8), forKey: "inputMessage")
        f.setValue("M", forKey: "inputCorrectionLevel")
        guard let out = f.outputImage?.transformed(by: CGAffineTransform(scaleX: 12, y: 12)) else { return }
        let pad = out.extent.insetBy(dx: -36, dy: -36)  // white edge, so it scans in dark mode too
        let img = out.composited(over: CIImage(color: .white).cropped(to: pad))
        guard let cg = CIContext().createCGImage(img, from: pad) else { return }
        code.image = NSImage(cgImage: cg, size: NSSize(width: 250, height: 250))
    }
}
