// Prints each text line of a PDF as "<page>\t<class>\t<bold>\t<size>\t<text>":
// class N = black (regulation), D = blue (doctrine), G = grey or other.
import PDFKit
import AppKit
let a = CommandLine.arguments
let doc = PDFDocument(url: URL(fileURLWithPath: a[1]))!
var out = ""
for p in 0..<doc.pageCount {
  guard let s = doc.page(at: p)?.attributedString else { continue }
  var line = "", counts = ["N": 0, "D": 0, "G": 0], bold = 0, size = 0.0
  func flush() {
    let t = line.trimmingCharacters(in: .whitespaces)
    if !t.isEmpty {
      let c = counts.max { $0.value < $1.value }!.key
      out += "\(p + 1)\t\(c)\t\(bold * 2 > line.count ? 1 : 0)\t\(String(format: "%.1f", size))\t\(t)\n"
    }
    line = ""; counts = ["N": 0, "D": 0, "G": 0]; bold = 0; size = 0
  }
  s.enumerateAttributes(in: NSRange(location: 0, length: s.length)) { attrs, r, _ in
    let col = (attrs[.foregroundColor] as? NSColor)?.usingColorSpace(.deviceRGB)
    let (R, G, B) = (col?.redComponent ?? 0, col?.greenComponent ?? 0, col?.blueComponent ?? 0)
    let cls = (R < 0.15 && G < 0.15 && B < 0.15) ? "N" : (B > R + 0.2 && B > G + 0.15) ? "D" : "G"
    let f = attrs[.font] as? NSFont
    let isBold = (f?.fontName ?? "").lowercased().contains("bold")
    let parts = (s.string as NSString).substring(with: r).components(separatedBy: "\n")
    for (i, part) in parts.enumerated() {
      if i > 0 { flush() }
      let n = part.trimmingCharacters(in: .whitespaces).count
      line += part
      counts[cls]! += n
      if isBold { bold += part.count }
      size = max(size, Double(f?.pointSize ?? 0))
    }
  }
  flush()
}
FileManager.default.createFile(atPath: a[2], contents: out.data(using: .utf8))
