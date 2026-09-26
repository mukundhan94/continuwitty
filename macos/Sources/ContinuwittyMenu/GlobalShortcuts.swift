import AppKit
import Carbon

@MainActor
final class GlobalShortcuts {
    private var handler: EventHandlerRef?
    private var references: [EventHotKeyRef] = []
    var onSearch: (() -> Void)?
    var onCapture: (() -> Void)?

    func enable() -> Bool {
        disable()
        var specification = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
        let callback: EventHandlerUPP = { _, event, pointer in
            guard let event, let pointer else { return OSStatus(eventNotHandledErr) }
            var identifier = EventHotKeyID()
            let result = GetEventParameter(event, EventParamName(kEventParamDirectObject), EventParamType(typeEventHotKeyID), nil, MemoryLayout<EventHotKeyID>.size, nil, &identifier)
            guard result == noErr, identifier.signature == 0x43575459 else { return OSStatus(eventNotHandledErr) }
            let owner = Unmanaged<GlobalShortcuts>.fromOpaque(pointer).takeUnretainedValue()
            let key = identifier.id
            Task { @MainActor in
                if key == 1 { owner.onSearch?() }
                if key == 2 { owner.onCapture?() }
            }
            return noErr
        }
        let installed = InstallEventHandler(GetApplicationEventTarget(), callback, 1, &specification, Unmanaged.passUnretained(self).toOpaque(), &handler)
        guard installed == noErr else { return false }
        for (index, code) in [kVK_ANSI_K, kVK_ANSI_N].enumerated() {
            var reference: EventHotKeyRef?
            let id = EventHotKeyID(signature: 0x43575459, id: UInt32(index + 1))
            let result = RegisterEventHotKey(UInt32(code), UInt32(controlKey | optionKey | cmdKey), id, GetApplicationEventTarget(), 0, &reference)
            guard result == noErr, let reference else { disable(); return false }
            references.append(reference)
        }
        return true
    }

    func disable() {
        references.forEach { UnregisterEventHotKey($0) }; references.removeAll()
        if let handler { RemoveEventHandler(handler) }; handler = nil
    }
}
