// Gera os ícones PNG do PWA a partir de design/icone-app.svg e copia o da aba. Só macOS, sem dependências:
//   swift design/gerar-icones.swift
import AppKit

let svg = NSImage(contentsOfFile: "design/icone-app.svg")!

/// raio: canto arredondado, em fração do lado (0 = quadrado cheio, para o sistema recortar)
/// escala: tamanho do desenho; no "maskable" ele encolhe para caber na área segura do recorte redondo
func salvar(_ nome: String, _ lado: Int, raio: CGFloat, escala: CGFloat = 1) throws {
  let opaco = raio == 0
  let ctx = CGContext(
    data: nil, width: lado, height: lado, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!,
    bitmapInfo: (opaco ? CGImageAlphaInfo.noneSkipLast : .premultipliedLast).rawValue)!
  ctx.interpolationQuality = .high
  let area = CGRect(x: 0, y: 0, width: lado, height: lado)
  let r = raio * CGFloat(lado)
  ctx.addPath(CGPath(roundedRect: area, cornerWidth: r, cornerHeight: r, transform: nil))
  ctx.clip()
  ctx.setFillColor(CGColor(srgbRed: 1, green: 200 / 255, blue: 61 / 255, alpha: 1))
  ctx.fill(area)
  let folga = CGFloat(lado) * (1 - escala) / 2
  NSGraphicsContext.current = NSGraphicsContext(cgContext: ctx, flipped: false)
  svg.draw(in: area.insetBy(dx: folga, dy: folga))
  let png = NSBitmapImageRep(cgImage: ctx.makeImage()!).representation(using: .png, properties: [:])!
  try png.write(to: URL(fileURLWithPath: "public/\(nome)"))
  print(nome, lado)
}

try salvar("icon-192.png", 192, raio: 0.225)
try salvar("icon-512.png", 512, raio: 0.225)
try salvar("icon-maskable-512.png", 512, raio: 0, escala: 0.86)
try salvar("apple-touch-icon.png", 180, raio: 0)
try Data(contentsOf: URL(fileURLWithPath: "design/icone-aba.svg")).write(to: URL(fileURLWithPath: "public/favicon.svg"))
