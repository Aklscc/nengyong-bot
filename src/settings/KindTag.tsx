import type { ConnectorKind } from '../../shared/connectors'
import { strings } from '../../shared/strings'

/** Whether a connector is a command-line program or an MCP server, in its own colour to tell them apart at a glance. */
export function KindTag({ kind }: { kind: ConnectorKind }) {
  return (
    <span
      data-kind={kind}
      className="shrink-0 rounded-sm bg-accent/12 px-1.5 text-xs leading-5 font-semibold text-accent data-[kind=cli]:bg-cli/12 data-[kind=cli]:text-cli"
    >
      {strings().connectors.kinds[kind]}
    </span>
  )
}
