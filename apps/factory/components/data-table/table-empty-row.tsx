import { TableCell, TableRow } from "@maharaja/ui";

export type TableEmptyRowProps = {
  /** Total number of columns in the parent table. */
  colSpan: number;
  /** Empty-state message. */
  message: React.ReactNode;
};

/**
 * Standard "no rows" message rendered inside a `<TableBody>` when filters
 * exclude everything. For "page has no data at all" cases use `Empty` from
 * `@maharaja/ui` instead.
 */
export function TableEmptyRow({ colSpan, message }: TableEmptyRowProps) {
  return (
    <TableRow>
      <TableCell colSpan={colSpan} className="py-10 text-center text-xs text-muted-foreground">
        {message}
      </TableCell>
    </TableRow>
  );
}
