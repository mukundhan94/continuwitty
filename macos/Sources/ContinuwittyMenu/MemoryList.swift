import AppKit
import MenuCore

@MainActor
final class MemoryList: NSScrollView, NSTableViewDataSource, NSTableViewDelegate {
    private let table = NSTableView()
    private var records: [Memory] = []
    var onSelection: ((Int) -> Void)?
    var selectedIndex: Int { table.selectedRow }
    init() {
        super.init(frame: .zero)
        let column = NSTableColumn(identifier: NSUserInterfaceItemIdentifier("memory"))
        column.title = "Memory"; table.addTableColumn(column)
        table.headerView = nil; table.rowHeight = 32; table.usesAlternatingRowBackgroundColors = true
        table.delegate = self; table.dataSource = self
        table.setAccessibilityLabel("Memories")
        documentView = table; hasVerticalScroller = true; borderType = .bezelBorder
        heightAnchor.constraint(greaterThanOrEqualToConstant: 130).isActive = true
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) is unsupported") }
    func update(_ memories: [Memory]) {
        records = memories; table.reloadData()
        if !records.isEmpty { table.selectRowIndexes(IndexSet(integer: 0), byExtendingSelection: false) }
    }
    func numberOfRows(in tableView: NSTableView) -> Int { records.count }
    func tableView(_ tableView: NSTableView, viewFor tableColumn: NSTableColumn?, row: Int) -> NSView? {
        let field = NSTextField(labelWithString: records[row].title)
        field.lineBreakMode = .byTruncatingTail; field.toolTip = records[row].title
        return field
    }
    func tableViewSelectionDidChange(_ notification: Notification) { onSelection?(table.selectedRow) }
}
