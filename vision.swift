import Vision
import ApplicationServices
import Foundation
if CommandLine.arguments.count == 3 {
 guard AXIsProcessTrusted(), let x = Double(CommandLine.arguments[1]), let y = Double(CommandLine.arguments[2]) else { exit(2) }
 let p = CGPoint(x:x,y:y)
 for kind: CGEventType in [.leftMouseDown,.leftMouseUp] {
 CGEvent(mouseEventSource:nil,mouseType:kind,mouseCursorPosition:p,mouseButton:.left)?.post(tap:.cghidEventTap)
 }
} else {
 let data = FileHandle.standardInput.readDataToEndOfFile()
 let request = VNRecognizeTextRequest()
 request.recognitionLevel = .fast
 try VNImageRequestHandler(data:data).perform([request])
 let items:[[String:Any]] = (request.results ?? []).compactMap { item in
 guard let t = item.topCandidates(1).first else {return nil}
 let b = item.boundingBox
 return ["text":t.string,"x":b.midX,"y":1-b.midY,"w":b.width,"h":b.height]
 }
 FileHandle.standardOutput.write(try JSONSerialization.data(withJSONObject:items))
}
