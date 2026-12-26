import { useNavigate } from "react-router-dom"
import { Command } from "cmdk"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"

export type CommandItem = {
  label: string
  href: string
  group: string
  keywords?: string
  external?: boolean
}

type CommandMenuProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: CommandItem[]
}

export function CommandMenu({ open, onOpenChange, items }: CommandMenuProps) {
  const navigate = useNavigate()
  const groups = Array.from(new Set(items.map((item) => item.group)))

  const run = (item: CommandItem) => {
    onOpenChange(false)
    if (item.external) {
      window.open(item.href, "_blank", "noopener,noreferrer")
      return
    }
    navigate(item.href)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl overflow-hidden p-0">
        <DialogTitle className="sr-only">Command menu</DialogTitle>
        <DialogDescription className="sr-only">Search and jump to a workspace page.</DialogDescription>
        <Command className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-bold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.18em] [&_[cmdk-group-heading]]:text-brand-muted">
          <div className="border-b border-brand-line px-4">
            <Command.Input
              autoFocus
              placeholder="Jump to a page..."
              className="h-14 w-full bg-transparent text-sm font-medium text-brand-ink outline-none placeholder:text-brand-muted"
            />
          </div>
          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="px-3 py-8 text-center text-sm text-brand-muted">No matching page.</Command.Empty>
            {groups.map((group) => (
              <Command.Group key={group} heading={group}>
                {items
                  .filter((item) => item.group === group)
                  .map((item) => (
                    <Command.Item
                      key={item.href}
                      value={`${item.label} ${item.keywords ?? ""}`}
                      onSelect={() => run(item)}
                      className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-brand-ink transition-colors data-[selected=true]:bg-brand-surface"
                    >
                      {item.label}
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-muted">{item.group}</span>
                    </Command.Item>
                  ))}
              </Command.Group>
            ))}
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
