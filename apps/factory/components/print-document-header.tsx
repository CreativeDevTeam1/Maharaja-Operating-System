import Image from "next/image";
import type { ReactNode } from "react";

export function PrintDocumentHeader({ title, reference, meta }: {
  title: ReactNode;
  reference?: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <header data-print-header="" className="receipt-print-header receipt-print-only hidden border-b-2 border-foreground pb-4">
      <div className="flex items-start justify-between gap-6">
        <div className="flex items-center gap-3">
          <Image src="/Responsive-logo-light-mode.svg" alt="Maharaja" width={64} height={64} priority className="size-16 object-contain" />
          <p className="text-xl font-bold">{title}</p>
        </div>
        <div className="text-end">
          {reference ? <p className="text-base font-bold">{reference}</p> : null}
          {meta ? <p className="mt-1 text-xs">{meta}</p> : null}
        </div>
      </div>
    </header>
  );
}
