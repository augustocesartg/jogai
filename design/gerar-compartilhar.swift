// Gera a imagem da prévia do link (WhatsApp e afins) a partir de design/icone-app.svg. Só macOS, sem dependências:
//   swift design/gerar-compartilhar.swift
import AppKit
import CoreText

let fontes = "node_modules/@fontsource/fredoka/files/"
for nome in ["fredoka-latin-600-normal.woff2", "fredoka-latin-500-normal.woff2"] {
  guard CTFontManagerRegisterFontsForURL(URL(fileURLWithPath: fontes + nome) as CFURL, .process, nil) else { fatalError("fonte \(nome)") }
}
func fonte(_ arquivo: String, _ corpo: CGFloat) -> NSFont {
  let d = CTFontManagerCreateFontDescriptorsFromURL(URL(fileURLWithPath: fontes + arquivo) as CFURL) as! [CTFontDescriptor]
  return CTFontCreateWithFontDescriptor(d[0], corpo, nil) as NSFont
}
func cor(_ hex: Int) -> NSColor {
  NSColor(srgbRed: CGFloat(hex >> 16 & 255) / 255, green: CGFloat(hex >> 8 & 255) / 255, blue: CGFloat(hex & 255) / 255, alpha: 1)
}
let tinta = cor(0x1B1340), amarelo = cor(0xFFC83D)

let ctx = CGContext(
  data: nil, width: 1200, height: 630, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!,
  bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
ctx.interpolationQuality = .high
NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)

amarelo.setFill()
NSRect(x: 0, y: 0, width: 1200, height: 630).fill()
NSImage(contentsOfFile: "design/icone-app.svg")!.draw(in: NSRect(x: 90, y: 95, width: 440, height: 440))

func escrever(_ texto: String, _ f: NSFont, x: CGFloat, y: CGFloat) {
  NSAttributedString(string: texto, attributes: [.font: f, .foregroundColor: tinta]).draw(at: NSPoint(x: x, y: y))
}
escrever("Jogaí", fonte("fredoka-latin-600-normal.woff2", 190), x: 555, y: 270)
escrever("Jogos de palavras", fonte("fredoka-latin-500-normal.woff2", 56), x: 565, y: 195)
escrever("e conhecimento", fonte("fredoka-latin-500-normal.woff2", 56), x: 565, y: 130)

let png = NSBitmapImageRep(cgImage: ctx.makeImage()!).representation(using: .png, properties: [:])!
try png.write(to: URL(fileURLWithPath: "public/compartilhar.png"))
print("compartilhar.png", png.count / 1024, "KB")
