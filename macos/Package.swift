// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "ContinuwittyMenu",
    platforms: [.macOS(.v13)],
    products: [.executable(name: "ContinuwittyMenu", targets: ["ContinuwittyMenu"])],
    targets: [
        .target(name: "MenuCore"),
        .executableTarget(name: "ContinuwittyMenu", dependencies: ["MenuCore"]),
        .executableTarget(name: "MenuCoreChecks", dependencies: ["MenuCore"], path: "Tests/MenuCoreTests")
    ]
)
