"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, ChevronLeft } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Separator,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@maharaja/ui";
import { PosNavbar } from "@/components/pos-navbar";
import { usePosTranslation } from "@/lib/use-pos-translation";

type LineItem = {
  qty: number;
  name: string;
  unitPrice: string;
  total: string;
  voided?: boolean;
  voidReason?: string;
};

const LINE_ITEMS: LineItem[] = [
  { qty: 2, name: "Butter Chicken", unitPrice: "220.00", total: "440.00" },
  { qty: 1, name: "Garlic Naan", unitPrice: "25.00", total: "25.00" },
  { qty: 3, name: "Coke", unitPrice: "15.00", total: "45.00" },
  {
    qty: 1,
    name: "Chicken Biryani",
    unitPrice: "95.00",
    total: "95.00",
    voided: true,
    voidReason: "wrong order, voided by Ahmed S.",
  },
];

function Row({
  label,
  value,
  bold,
  valueClassName,
  note,
}: {
  label: string;
  value: string;
  bold?: boolean;
  valueClassName?: string;
  note?: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className={bold ? "font-semibold" : "text-muted-foreground"}>{label}</span>
        <span className={`${bold ? "text-base font-bold" : "font-medium"} ${valueClassName ?? ""}`}>
          {value}
        </span>
      </div>
      {note && <p className="text-[11px] font-medium text-info-foreground">{note}</p>}
    </div>
  );
}

export default function CheckPaymentPreview() {
  const { t } = usePosTranslation();
  const [method, setMethod] = useState("cash");

  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <PosNavbar appName={t("nav.checkPayment")} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Link
          href="/preview"
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4 rtl:rotate-180" /> {t("common.backToNewOrder")}
        </Link>
        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="!text-lg !leading-normal font-semibold">
                    {t("checkPayment.orderTitle", { orderNumber: "ORD-20260907-014" })}
                  </h1>
                  <Badge variant="warning">{t("checkPayment.status.awaitingPayment")}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {t("checkPayment.meta", {
                    table: 4,
                    time: "10:15 AM",
                    staff: t("common.staffName"),
                  })}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline">
                  <ArrowLeftRight /> {t("checkPayment.action.transferTable")}
                </Button>
                <Button variant="outline">{t("checkPayment.action.splitCheck")}</Button>
                <Button variant="outline">{t("checkPayment.action.mergeCheck")}</Button>
              </div>
            </div>

            <Card>
              <CardContent className="divide-y divide-border/70 p-0">
                {LINE_ITEMS.map((item, i) => (
                  <div key={i} className="px-4 py-3 sm:px-6">
                    <div className="flex items-center justify-between">
                      <span
                        className={
                          item.voided
                            ? "text-sm text-muted-foreground line-through"
                            : "text-sm font-medium"
                        }
                      >
                        {t("checkPayment.lineItem", { qty: item.qty, name: item.name })}
                      </span>
                      <span
                        className={
                          item.voided
                            ? "text-sm text-muted-foreground line-through"
                            : "text-sm font-semibold"
                        }
                      >
                        EGP {item.total}
                      </span>
                    </div>
                    {item.voided ? (
                      <p className="mt-0.5 text-xs font-medium text-danger-foreground">
                        {t("checkPayment.voided", { reason: item.voidReason ?? "" })}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {t("checkPayment.unitPrice", { price: item.unitPrice })}
                      </p>
                    )}
                  </div>
                ))}
                <div className="px-4 py-3 sm:px-6">
                  <button className="text-sm font-semibold text-primary">
                    {t("checkPayment.addItem")}
                  </button>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button>{t("checkPayment.requestBill")}</Button>
            </div>
          </div>

          <div className="min-w-0 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>{t("checkPayment.billSummary")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Row label={t("checkPayment.row.subtotal")} value="EGP 510.00" />
                <Row
                  label={t("checkPayment.row.serviceCharge")}
                  value="EGP 61.20"
                  note={t("checkPayment.note.serviceCharge")}
                />
                <Row label={t("checkPayment.row.tax")} value="EGP 0.00" note={t("checkPayment.note.tax")} />
                <Row label={t("checkPayment.row.discount")} value="EGP 0.00" />
                <Separator />
                <Row label={t("checkPayment.row.total")} value="EGP 571.20" bold />
                <Row
                  label={t("checkPayment.row.amountPaid")}
                  value="EGP 300.00"
                  valueClassName="text-success-foreground"
                />
                <Row
                  label={t("checkPayment.row.balanceDue")}
                  value="EGP 271.20"
                  bold
                  valueClassName="text-danger-foreground"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("checkPayment.recordPayment")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Tabs value={method} onValueChange={setMethod}>
                  <TabsList className="w-full">
                    <TabsTrigger value="cash" className="flex-1">
                      {t("checkPayment.tab.cash")}
                    </TabsTrigger>
                    <TabsTrigger value="card" className="flex-1">
                      {t("checkPayment.tab.card")}
                    </TabsTrigger>
                    <TabsTrigger value="wallet" className="flex-1">
                      {t("checkPayment.tab.wallet")}
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    {t("checkPayment.amount")}
                  </label>
                  <Input defaultValue="EGP 271.20" />
                </div>
                <Button className="w-full">{t("checkPayment.recordPayment")}</Button>
                <p className="text-[11px] font-medium text-muted-foreground">
                  {t("checkPayment.voidOnlyNote")}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("checkPayment.paymentHistory")}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">
                      {t("checkPayment.historyEntry", {
                        method: t("checkPayment.tab.cash"),
                        amount: "300.00",
                      })}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t("checkPayment.historyMeta", { time: "10:40 AM", staff: t("common.staffName") })}
                    </p>
                  </div>
                  <button className="text-xs font-semibold text-danger-foreground">
                    {t("checkPayment.void")}
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
