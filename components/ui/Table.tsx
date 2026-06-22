import {
  type ReactNode,
  type TdHTMLAttributes,
  type ThHTMLAttributes,
  type HTMLAttributes,
} from "react";

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200">
        {children}
      </table>
    </div>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="bg-slate-50">{children}</thead>;
}

export function Th({
  className,
  children,
  ...rest
}: ThHTMLAttributes<HTMLTableCellElement> & { children?: ReactNode }) {
  return (
    <th
      className={`px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 ${className ?? ""}`}
      {...rest}
    >
      {children}
    </th>
  );
}

export function TBody({ children }: { children: ReactNode }) {
  return (
    <tbody className="divide-y divide-slate-100 bg-white">{children}</tbody>
  );
}

export function Tr({
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr className={`transition-colors hover:bg-slate-50 ${className ?? ""}`} {...rest}>
      {children}
    </tr>
  );
}

export function Td({
  className,
  children,
  ...rest
}: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={`px-5 py-3.5 align-middle text-[15px] text-slate-700 ${className ?? ""}`}
      {...rest}
    >
      {children}
    </td>
  );
}

export function EmptyRow({
  colSpan,
  children = "ยังไม่มีข้อมูล",
}: {
  colSpan: number;
  children?: ReactNode;
}) {
  return (
    <tr>
      <td
        colSpan={colSpan}
        className="px-5 py-12 text-center text-[15px] text-slate-400"
      >
        {children}
      </td>
    </tr>
  );
}
