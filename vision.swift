import ApplicationServices
import Foundation
import ScreenCaptureKit
import Vision

// Map Vision's normalized coordinates back to the display in logical points.
// Bind labels to the topmost window at their center, never to a guessed app.
struct Window {
    let id: UInt32
    let pid: Int32
    let bounds: CGRect
}

func windows() -> [Window] {
    let flags: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
    let list = CGWindowListCopyWindowInfo(flags, kCGNullWindowID) as? [[String: Any]] ?? []
    return list.compactMap { item in
        guard let id = item[kCGWindowNumber as String] as? UInt32,
              let pid = item[kCGWindowOwnerPID as String] as? Int32,
              let box = item[kCGWindowBounds as String] as? NSDictionary,
              let bounds = CGRect(dictionaryRepresentation: box),
              (item[kCGWindowAlpha as String] as? Double ?? 1) > 0 else { return nil }
        return Window(id: id, pid: pid, bounds: bounds)
    }
}

let display = CGMainDisplayID()
let rect = CGDisplayBounds(display)
let args = CommandLine.arguments
func point(_ x: CGFloat, _ y: CGFloat) -> CGPoint {
    CGPoint(x: rect.minX + x * rect.width, y: rect.minY + y * rect.height)
}

func recognize(_ image: CGImage, _ before: [Window]) throws {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .fast
    request.usesLanguageCorrection = false
    try VNImageRequestHandler(cgImage: image).perform([request])
    let after = windows()
    guard display == CGMainDisplayID(), rect == CGDisplayBounds(display) else { exit(3) }
    let items: [[String: Any]] = (request.results ?? []).compactMap { item in
        guard let label = item.topCandidates(1).first else { return nil }
        let b = item.boundingBox
        let p = point(b.midX, 1 - b.midY)
        guard let host = after.first(where: { $0.bounds.contains(p) }),
              let old = before.first(where: { $0.bounds.contains(p) }),
              host.id == old.id, old.pid == host.pid, old.bounds == host.bounds else { return nil }
        return ["text": label.string, "x": b.midX, "y": 1 - b.midY,
                "w": b.width, "h": b.height, "window": host.id, "pid": host.pid,
                "display": display, "width": rect.width, "height": rect.height]
    }
    FileHandle.standardOutput.write(try JSONSerialization.data(withJSONObject: items))
}

if args.count == 2 && args[1] == "capture" {
    let before = windows()
    SCScreenshotManager.captureImage(in: rect) { image, error in
        guard let image = image, image.width > 1 else { exit(4) }
        do { try recognize(image, before); exit(0) } catch { exit(5) }
    }
    dispatchMain()
}

guard args.count == 9, args[1] == "click", AXIsProcessTrusted(),
      let x = Double(args[2]), let y = Double(args[3]),
      (0...1).contains(x), (0...1).contains(y),
      UInt32(args[4]) == display, Double(args[5]) == rect.width, Double(args[6]) == rect.height
else { exit(2) }
let p = point(x, y)
guard let down = CGEvent(mouseEventSource: nil, mouseType: .leftMouseDown, mouseCursorPosition: p, mouseButton: .left),
      let up = CGEvent(mouseEventSource: nil, mouseType: .leftMouseUp, mouseCursorPosition: p, mouseButton: .left),
      let host = windows().first(where: { $0.bounds.contains(p) }),
      host.id == UInt32(args[7]), host.pid == Int32(args[8]) else { exit(3) }
down.setIntegerValueField(.mouseEventClickState, value: 1)
up.setIntegerValueField(.mouseEventClickState, value: 1)
down.post(tap: .cghidEventTap)
up.post(tap: .cghidEventTap)
