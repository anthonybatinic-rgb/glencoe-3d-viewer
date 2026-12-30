import Foundation
import Capacitor

enum IncomingFiles {
    private static var pending: [[String: String]] = []
    private static let lock = NSLock()

    static func accept(_ url: URL) {
        let accessed = url.startAccessingSecurityScopedResource()
        defer { if accessed { url.stopAccessingSecurityScopedResource() } }
        guard let data = try? Data(contentsOf: url), !data.isEmpty else { return }
        let name = url.lastPathComponent.isEmpty ? "shared-file" : url.lastPathComponent
        let item = [
            "name": name,
            "mime": mime(for: name),
            "data": data.base64EncodedString()
        ]
        lock.lock()
        pending.append(item)
        lock.unlock()
    }

    static func take() -> [[String: String]] {
        lock.lock()
        let out = pending
        pending.removeAll()
        lock.unlock()
        return out
    }

    private static func mime(for name: String) -> String {
        let ext = (name as NSString).pathExtension.lowercased()
        switch ext {
        case "pdf": return "application/pdf"
        case "ifc", "ifcxml": return "application/x-step"
        case "dxf": return "image/vnd.dxf"
        case "3ds": return "application/x-3ds"
        default: return "application/octet-stream"
        }
    }
}

@objc(GlencoeFilesPlugin)
public class GlencoeFilesPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "GlencoeFilesPlugin"
    public let jsName = "GlencoeFiles"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "takePending", returnType: CAPPluginReturnPromise)
    ]

    @objc func takePending(_ call: CAPPluginCall) {
        call.resolve(["files": IncomingFiles.take()])
    }
}
