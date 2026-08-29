"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { clearToken, getToken } from "../lib/api";
import {
  getDocuments,
  getMatch,
  getSummary,
  uploadDocument,
} from "../services/api";

import type {
  Document,
  MatchResult,
  Summary,
} from "../types";

const demoPo = "CI4PO05788";

type Tab = "po" | "invoice" | "grn" | "summary";

const INVOICE_REASONS = [
  "price_mismatch",
  "mrp_mismatch",
  "invoice_qty_exceeds_grn_qty",
  "invoice_qty_exceeds_po_qty",
  "invoice_date_after_po_date",
  "item_missing_in_po",
  "unmapped_master_sku",
  "duplicate_document",
];

const GRN_REASONS = [
  "grn_qty_exceeds_po_qty",
  "mrp_mismatch",
  "item_missing_in_po",
  "unmapped_master_sku",
  "duplicate_document",
];

export default function HomePage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<Tab>("po");
  const [poNumber, setPoNumber] = useState(demoPo);
  const [selectedId, setSelectedId] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [issueOnly, setIssueOnly] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
    }
  }, [router]);

  const matchQuery = useQuery({
    queryKey: ["match", poNumber],
    queryFn: () => getMatch(poNumber),
    enabled: Boolean(getToken() && poNumber),
    retry: false,
  });

  const summaryQuery = useQuery({
    queryKey: ["summary", poNumber],
    queryFn: () => getSummary(poNumber),
    enabled: Boolean(getToken() && poNumber),
    retry: false,
  });

  const docsQuery = useQuery({
    queryKey: ["documents", poNumber],
    queryFn: () => getDocuments(poNumber),
    enabled: Boolean(getToken() && poNumber),
    retry: false,
  });

  const match = matchQuery.data?.data;
  const summary = summaryQuery.data?.data;

  const documents = docsQuery.data?.data || [];

  const invoices = documents.filter((d) => d.invoiceNumber);
  const grns = documents.filter((d) => d.grnNumber);

  const poDocs = documents.filter(
    (d) =>
      d.poNumber &&
      !d.invoiceNumber &&
      !d.grnNumber
  );

  const selected = useMemo(() => {
    const pool =
      tab === "invoice"
        ? invoices
        : tab === "grn"
          ? grns
          : poDocs;

    return (
      pool.find((d) => d._id === selectedId) ||
      pool[0] ||
      null
    );
  }, [
    tab,
    invoices,
    grns,
    poDocs,
    selectedId,
  ]);

  useEffect(() => {
    if (
      selected &&
      selected._id !== selectedId
    ) {
      setSelectedId(selected._id);
    }
  }, [selected, selectedId]);

  const uploadMutation = useMutation({
    mutationFn: ({
      file,
      type,
    }: {
      file: File;
      type: string;
    }) => uploadDocument(file, type),

    onSuccess: async () => {
      setUploadOpen(false);
      setMessage(
        "Document uploaded and processed successfully."
      );

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["match", poNumber],
        }),
        queryClient.invalidateQueries({
          queryKey: ["summary", poNumber],
        }),
        queryClient.invalidateQueries({
          queryKey: ["documents", poNumber],
        }),
      ]);
    },

    onError: (e) => {
      setMessage(
        e instanceof Error
          ? e.message
          : "Upload failed."
      );
    },
  });

  const counts = {
    po: poDocs.length,
    invoice: invoices.length,
    grn: grns.length,
  };

  const status =
    match?.status ||
    "insufficient_documents";

  const reasonCounts = useMemo(() => {
    const reasons = match?.reasons || [];

    return {
      critical: reasons.filter((r) =>
        [
          "invoice_qty_exceeds_grn_qty",
          "invoice_qty_exceeds_po_qty",
          "grn_qty_exceeds_po_qty",
          "invoice_date_after_po_date",
          "item_missing_in_po",
          "duplicate_po",
          "duplicate_document",
        ].includes(r.code)
      ).length,

      pricing: reasons.filter((r) =>
        ["price_mismatch", "mrp_mismatch"].includes(
          r.code
        )
      ).length,

      masterData: reasons.filter(
        (r) =>
          r.code === "unmapped_master_sku"
      ).length,
    };
  }, [match]);

  const totalIssues =
    reasonCounts.critical +
    reasonCounts.pricing +
    reasonCounts.masterData;

  return (
    <div className="min-h-screen bg-[#f5f7fa] text-slate-800">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[72px] border-r border-slate-200 bg-white md:flex md:flex-col md:items-center">
        <div className="mt-5 grid h-10 w-10 place-items-center rounded-xl bg-[#0d8f82] text-xs font-extrabold text-white shadow-sm">
          3W
        </div>

        <div className="mt-10 flex flex-col items-center gap-3">
          <SideIcon active icon="⌂" />
          <SideIcon icon="▦" />
          <SideIcon icon="✓" />
          <SideIcon icon="⚙" />
        </div>

        <div className="mt-auto mb-5 grid h-10 w-10 place-items-center rounded-full border border-slate-300 bg-slate-900 text-sm font-semibold text-white">
          N
        </div>
      </aside>

      <main className="md:pl-[72px]">
        {/* Header */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex min-h-[76px] items-center justify-between gap-4 px-5 lg:px-7">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                Procurement Control
              </p>

              <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
                Three-Way Match Engine
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden lg:block">
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    ⌕
                  </span>

                  <input
                    value={poNumber}
                    onChange={(e) =>
                      setPoNumber(e.target.value.trim())
                    }
                    className="h-10 w-48 rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm font-medium shadow-sm transition focus:border-[#0d8f82]"
                    placeholder="Search PO number"
                  />
                </div>
              </div>

              <button
                onClick={() =>
                  router.push("/sku-master")
                }
                className="hidden h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 sm:block"
              >
                SKU Master
              </button>

              <button
                onClick={() =>
                  setUploadOpen(true)
                }
                className="h-10 rounded-lg bg-[#0d8f82] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#08766d]"
              >
                + Upload
              </button>

              <button
                onClick={() => {
                  clearToken();
                  router.replace("/login");
                }}
                className="hidden h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:block"
              >
                Sign out
              </button>
            </div>
          </div>

          {/* Mobile PO search */}
          <div className="border-t border-slate-100 px-5 py-3 lg:hidden">
            <input
              value={poNumber}
              onChange={(e) =>
                setPoNumber(e.target.value.trim())
              }
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
              placeholder="PO number"
            />
          </div>

          {/* Tabs */}
          <nav className="flex overflow-x-auto px-5 lg:px-7">
            <TabButton
              active={tab === "po"}
              onClick={() => setTab("po")}
              label="Purchase Order"
              count={counts.po}
            />

            <TabButton
              active={tab === "invoice"}
              onClick={() => setTab("invoice")}
              label="Fulfillment"
              count={counts.invoice}
            />

            <TabButton
              active={tab === "grn"}
              onClick={() => setTab("grn")}
              label="Delivery"
              count={counts.grn}
            />

            <TabButton
              active={tab === "summary"}
              onClick={() => setTab("summary")}
              label="Summary"
            />
          </nav>
        </header>

        <div className="mx-auto max-w-[1800px] p-5 lg:p-7">
          {/* Toast */}
          {message && (
            <div className="mb-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 shadow-sm">
              <span className="flex items-center gap-2">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-100 font-bold">
                  ✓
                </span>
                {message}
              </span>

              <button
                onClick={() => setMessage("")}
                className="text-lg text-emerald-700"
              >
                ×
              </button>
            </div>
          )}

          {/* Error */}
          {matchQuery.isError && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <span className="text-lg">!</span>

              <div>
                <p className="font-bold">
                  Match data unavailable
                </p>

                <p className="mt-1">
                  Upload PO, GRN and Invoice documents
                  for{" "}
                  <b>{poNumber}</b>.
                </p>
              </div>
            </div>
          )}

          {/* Dashboard hero */}
          {tab !== "summary" && (
            <DashboardHero
              poNumber={poNumber}
              document={selected}
              status={status}
              match={match}
              summary={summary}
              totalIssues={totalIssues}
              critical={reasonCounts.critical}
              pricing={reasonCounts.pricing}
              masterData={reasonCounts.masterData}
            />
          )}

          {tab === "summary" ? (
            <SummaryView
              summary={summary}
              status={status}
            />
          ) : (
            <DocumentView
              tab={tab}
              document={selected}
              match={match}
              loading={docsQuery.isLoading}
              onUpload={() => setUploadOpen(true)}
              search={search}
              setSearch={setSearch}
              issueOnly={issueOnly}
              setIssueOnly={setIssueOnly}
            />
          )}
        </div>
      </main>

      {uploadOpen && (
        <UploadModal
          defaultPo={poNumber}
          loading={uploadMutation.isPending}
          onClose={() => setUploadOpen(false)}
          onSubmit={(file, type) =>
            uploadMutation.mutate({
              file,
              type,
            })
          }
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Dashboard Hero                                                             */
/* -------------------------------------------------------------------------- */

function DashboardHero({
  poNumber,
  document,
  status,
  match,
  summary,
  totalIssues,
  critical,
  pricing,
  masterData,
}: {
  poNumber: string;
  document: Document | null;
  status: string;
  match?: MatchResult;
  summary?: Summary;
  totalIssues: number;
  critical: number;
  pricing: number;
  masterData: number;
}) {
  const poQty = match?.totals.poQuantity || 0;
  const grnQty = match?.totals.grnQuantity || 0;
  const invoiceQty = match?.totals.invoiceQuantity || 0;

  const receivedPercent =
    poQty > 0
      ? Math.min(
          Math.round((grnQty / poQty) * 100),
          100
        )
      : 0;

  return (
    <div className="mb-6 space-y-5">
      {/* Title row */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-[0.15em] text-slate-400">
              Purchase Order
            </span>

            <span className="text-xs text-slate-300">
              /
            </span>

            <span className="text-xs font-semibold text-slate-500">
              {poNumber}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {document?.vendorName ||
                "Procurement Match"}
            </h2>

            <StatusBadge status={status} />
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Three-way reconciliation across PO,
            invoice and goods receipt.
          </p>
        </div>

        <div className="text-left lg:text-right">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Exceptions
          </p>

          <p className="mt-1 text-2xl font-bold text-slate-900">
            {totalIssues}
          </p>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="PO Amount"
          value={summary ? money(summary.poAmount) : "—"}
          icon="₹"
          accent="teal"
        />

        <MetricCard
          label="Ordered Quantity"
          value={formatNumber(poQty)}
          sub="PO"
          icon="↗"
        />

        <MetricCard
          label="Received Quantity"
          value={formatNumber(grnQty)}
          sub={`${receivedPercent}% fulfilled`}
          icon="↓"
          accent={
            grnQty < poQty
              ? "warning"
              : "success"
          }
        />

        <MetricCard
          label="Invoiced Quantity"
          value={formatNumber(invoiceQty)}
          sub={
            invoiceQty === grnQty
              ? "Matches received"
              : "Requires review"
          }
          icon="₹"
          accent={
            invoiceQty === grnQty
              ? "success"
              : "danger"
          }
        />
      </div>

      {/* Health */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-[220px]">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-slate-900">
                Match health
              </h3>

              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Live
              </span>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Based on current PO, GRN, invoice and
              master-data checks.
            </p>
          </div>

          <div className="flex-1 lg:max-w-[650px]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-500">
                Delivery completion
              </span>

              <span className="font-bold text-slate-900">
                {receivedPercent}%
              </span>
            </div>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${
                  status === "mismatch"
                    ? "bg-[#c63d3d]"
                    : "bg-[#0d8f82]"
                }`}
                style={{
                  width: `${receivedPercent}%`,
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <IssueCount
              label="Critical"
              count={critical}
              type="danger"
            />

            <IssueCount
              label="Pricing"
              count={pricing}
              type="warning"
            />

            <IssueCount
              label="Master data"
              count={masterData}
              type="neutral"
            />
          </div>
        </div>
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Document View                                                              */
/* -------------------------------------------------------------------------- */

function DocumentView({
  tab,
  document,
  match,
  loading,
  onUpload,
  search,
  setSearch,
  issueOnly,
  setIssueOnly,
}: {
  tab: Tab;
  document: Document | null;
  match?: MatchResult;
  loading: boolean;
  onUpload: () => void;
  search: string;
  setSearch: (value: string) => void;
  issueOnly: boolean;
  setIssueOnly: (value: boolean) => void;
}) {
  const title =
    tab === "po"
      ? "Purchase Order"
      : tab === "invoice"
        ? "Invoice / Fulfillment"
        : "GRN / Delivery";

  if (loading) {
    return (
      <div className="grid min-h-[500px] place-items-center rounded-2xl border border-slate-200 bg-white">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-[#0d8f82]" />

          <p className="mt-3 text-sm font-semibold text-slate-500">
            Loading document...
          </p>
        </div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="grid min-h-[500px] place-items-center rounded-2xl border border-dashed border-slate-300 bg-white">
        <div className="max-w-sm text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-2xl">
            ↑
          </div>

          <p className="mt-4 font-bold text-slate-900">
            No {title} uploaded
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Upload a document to populate this
            reconciliation view.
          </p>

          <button
            onClick={onUpload}
            className="mt-5 rounded-lg bg-[#0d8f82] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#08766d]"
          >
            Upload document
          </button>
        </div>
      </div>
    );
  }

  const relevantReasons = (
    match?.reasons || []
  ).filter((r) =>
    tab === "invoice"
      ? INVOICE_REASONS.includes(r.code)
      : tab === "grn"
        ? GRN_REASONS.includes(r.code)
        : true
  );

  return (
    <div className="space-y-5">
      {/* Document header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <DocumentIcon tab={tab} />

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {title}
              </p>

              <h2 className="mt-1 text-lg font-bold text-slate-900">
                {documentNumber(document, tab)}
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                PO {document.poNumber}
                {" · "}
                {documentDate(document, tab)}
              </p>
            </div>
          </div>

          <StatusBadge
            status={
              match?.status ||
              "insufficient_documents"
            }
          />
        </div>
      </section>

      {/* Exceptions */}
      {relevantReasons.length > 0 && (
        <ExceptionPanel
          reasons={relevantReasons}
        />
      )}

      {/* Document + PDF */}
      <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <DocumentForm
          document={document}
          tab={tab}
        />

        <Preview document={document} />
      </div>

      {/* Items */}
      <ItemGrid
        document={document}
        match={match}
        tab={tab}
        search={search}
        setSearch={setSearch}
        issueOnly={issueOnly}
        setIssueOnly={setIssueOnly}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Exception Panel                                                            */
/* -------------------------------------------------------------------------- */

function ExceptionPanel({
  reasons,
}: {
  reasons: MatchResult["reasons"];
}) {
  const groups = [
    {
      title: "Critical controls",
      description:
        "Issues that can prevent a valid three-way match.",
      codes: [
        "duplicate_po",
        "duplicate_document",
        "invoice_qty_exceeds_grn_qty",
        "invoice_qty_exceeds_po_qty",
        "grn_qty_exceeds_po_qty",
        "item_missing_in_po",
        "invoice_date_after_po_date",
      ],
      type: "danger" as const,
    },
    {
      title: "Commercial controls",
      description:
        "Pricing or MRP differences requiring review.",
      codes: [
        "price_mismatch",
        "mrp_mismatch",
      ],
      type: "warning" as const,
    },
    {
      title: "Master-data controls",
      description:
        "Items that could not be confidently mapped.",
      codes: ["unmapped_master_sku"],
      type: "neutral" as const,
    },
  ];

  return (
    <section className="overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm">
      <div className="border-b border-red-100 bg-red-50/70 px-5 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-red-900">
              Match attention required
            </h3>

            <p className="mt-1 text-xs text-red-700/70">
              {reasons.length} exception
              {reasons.length === 1 ? "" : "s"} detected
              in the selected document.
            </p>
          </div>

          <span className="grid h-9 min-w-9 place-items-center rounded-full bg-red-100 px-2 text-sm font-bold text-red-700">
            {reasons.length}
          </span>
        </div>
      </div>

      <div className="grid gap-4 p-4 lg:grid-cols-3">
        {groups.map((group) => {
          const items = reasons.filter((r) =>
            group.codes.includes(r.code)
          );

          if (!items.length) return null;

          return (
            <ExceptionGroup
              key={group.title}
              title={group.title}
              description={group.description}
              reasons={items}
              type={group.type}
            />
          );
        })}
      </div>
    </section>
  );
}

function ExceptionGroup({
  title,
  description,
  reasons,
  type,
}: {
  title: string;
  description: string;
  reasons: MatchResult["reasons"];
  type: "danger" | "warning" | "neutral";
}) {
  const styles = {
    danger: {
      icon: "!",
      box: "border-red-200 bg-red-50/40",
      iconBox: "bg-red-100 text-red-700",
      title: "text-red-900",
    },
    warning: {
      icon: "₹",
      box: "border-amber-200 bg-amber-50/40",
      iconBox: "bg-amber-100 text-amber-700",
      title: "text-amber-900",
    },
    neutral: {
      icon: "↔",
      box: "border-slate-200 bg-slate-50/60",
      iconBox: "bg-slate-200 text-slate-700",
      title: "text-slate-900",
    },
  }[type];

  return (
    <div
      className={`rounded-xl border p-4 ${styles.box}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-extrabold ${styles.iconBox}`}
        >
          {styles.icon}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h4
              className={`text-sm font-bold ${styles.title}`}
            >
              {title}
            </h4>

            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500 shadow-sm">
              {reasons.length}
            </span>
          </div>

          <p className="mt-1 text-[11px] leading-4 text-slate-500">
            {description}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {reasons.slice(0, 4).map((reason, index) => (
          <div
            key={`${reason.code}-${index}`}
            className="rounded-lg bg-white px-3 py-2 shadow-sm ring-1 ring-slate-200/70"
          >
            <p className="text-xs font-semibold text-slate-700">
              {formatReason(reason.code)}
            </p>

            {reason.itemCode && (
              <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                {reason.itemCode}
              </p>
            )}

            {reason.itemKey && (
              <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
                {reason.itemKey}
              </p>
            )}
          </div>
        ))}

        {reasons.length > 4 && (
          <p className="pt-1 text-[10px] font-semibold text-slate-400">
            + {reasons.length - 4} more
          </p>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Document Form                                                              */
/* -------------------------------------------------------------------------- */

function DocumentForm({
  document,
  tab,
}: {
  document: Document;
  tab: Tab;
}) {
  const fields =
    tab === "po"
      ? [
          ["PO Number", document.poNumber],
          ["PO Date", fmtDate(document.poDate)],
          [
            "Vendor",
            document.vendorName || "M/s AFP",
          ],
        ]
      : tab === "invoice"
        ? [
            [
              "Invoice Number",
              document.invoiceNumber,
            ],
            ["PO Number", document.poNumber],
            [
              "Invoice Date",
              fmtDate(document.invoiceDate),
            ],
          ]
        : [
            [
              "GRN Number",
              document.grnNumber,
            ],
            ["PO Number", document.poNumber],
            [
              "GRN Date",
              fmtDate(document.grnDate),
            ],
          ];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        <div className="h-10 w-1 rounded-full bg-[#0d8f82]" />

        <div>
          <h3 className="font-bold text-slate-900">
            Document details
          </h3>

          <p className="mt-0.5 text-xs text-slate-400">
            Read-only extracted fields
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label}>
            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              {label}
            </div>

            <div className="mt-1.5 min-h-10 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-700">
              {value || "—"}
            </div>
          </div>
        ))}
      </div>

      {/* File metadata */}
      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Source file
            </p>

            <p className="mt-1 text-xs font-medium text-slate-600">
              {document.file?.originalName ||
                "Uploaded document"}
            </p>
          </div>

          <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase text-slate-500">
            {document.file?.mimeType ===
            "application/pdf"
              ? "PDF"
              : "Document"}
          </span>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Preview                                                                    */
/* -------------------------------------------------------------------------- */

function Preview({
  document,
}: {
  document: Document;
}) {
  const [url, setUrl] = useState("");
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    let objectUrl = "";
    let active = true;

    fetch(
      `${
        process.env.NEXT_PUBLIC_API_URL ||
        "http://localhost:4000/api"
      }/documents/${document._id}/file`,
      {
        headers: {
          Authorization: `Bearer ${
            localStorage.getItem(
              "match_token"
            ) || ""
          }`,
        },
      }
    )
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        if (blob && active) {
          objectUrl = URL.createObjectURL(blob);
          setUrl(objectUrl);
        }
      })
      .catch(() => {});

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [document._id]);

  const isPdf =
    document.file?.mimeType ===
    "application/pdf";

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-red-50 text-xs font-bold text-red-600">
            PDF
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900">
              Original document
            </h3>

            <p className="truncate text-xs text-slate-400">
              {document.file?.originalName ||
                "No file metadata"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
          <button
            onClick={() =>
              setZoom((z) =>
                Math.max(60, z - 10)
              )
            }
            className="grid h-7 w-7 place-items-center rounded text-slate-500 hover:bg-white"
          >
            −
          </button>

          <span className="w-12 text-center text-[11px] font-bold text-slate-600">
            {zoom}%
          </span>

          <button
            onClick={() =>
              setZoom((z) =>
                Math.min(160, z + 10)
              )
            }
            className="grid h-7 w-7 place-items-center rounded text-slate-500 hover:bg-white"
          >
            +
          </button>
        </div>
      </div>

      <div className="h-[430px] overflow-auto bg-slate-200 p-3">
        {url ? (
          isPdf ? (
            <iframe
              title="document preview"
              src={url}
              className="h-full w-full rounded-lg bg-white shadow-sm"
              style={{
                transform: `scale(${
                  zoom / 100
                })`,
                transformOrigin:
                  "top left",
                width: `${10000 / zoom}%`,
              }}
            />
          ) : (
            <img
              src={url}
              alt="Uploaded document"
              className="mx-auto origin-top rounded-lg bg-white shadow-sm"
              style={{
                width: `${zoom}%`,
              }}
            />
          )
        ) : (
          <div className="grid h-full place-items-center rounded-lg bg-white">
            <div className="text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-slate-100">
                📄
              </div>

              <p className="mt-3 text-sm font-semibold text-slate-600">
                Preview unavailable
              </p>

              <p className="mt-1 max-w-xs text-xs text-slate-400">
                The original file can still be
                retrieved from the API.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Item Grid                                                                  */
/* -------------------------------------------------------------------------- */

function ItemGrid({
  document,
  match,
  tab,
  search,
  setSearch,
  issueOnly,
  setIssueOnly,
}: {
  document: Document;
  match?: MatchResult;
  tab: Tab;
  search: string;
  setSearch: (value: string) => void;
  issueOnly: boolean;
  setIssueOnly: (value: boolean) => void;
}) {
  const rows = document.items || [];

  const filteredRows = useMemo(() => {
    const query = search
      .trim()
      .toLowerCase();

    return rows.filter((item) => {
      const master =
        typeof item.skuMaster === "object"
          ? item.skuMaster
          : item.skuMasterDetails;

      const related = match?.items.find(
        (r) =>
          r.poItems.some(
            (p) =>
              p.itemCode === item.itemCode
          ) ||
          r.grnItems.some(
            (g) =>
              g.itemCode === item.itemCode
          ) ||
          r.invoiceItems.some(
            (i) =>
              i.itemCode === item.itemCode
          )
      );

      const reason = match?.reasons.find(
        (r) =>
          r.itemKey === related?.key ||
          r.itemCode === item.itemCode
      );

      const matchesSearch =
        !query ||
        String(item.itemCode || "")
          .toLowerCase()
          .includes(query) ||
        String(item.description || "")
          .toLowerCase()
          .includes(query) ||
        String(master?.name || "")
          .toLowerCase()
          .includes(query);

      const matchesIssue =
        !issueOnly || Boolean(reason);

      return (
        matchesSearch &&
        matchesIssue
      );
    });
  }, [
    rows,
    match,
    search,
    issueOnly,
  ]);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Header */}
      <div className="border-b border-slate-200 px-5 py-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="font-bold text-slate-900">
              Line item reconciliation
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Master-resolved comparison across
              procurement documents.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                ⌕
              </span>

              <input
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                className="h-9 w-56 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs outline-none transition focus:border-[#0d8f82] focus:bg-white"
                placeholder="Search SKU or description"
              />
            </div>

            <button
              onClick={() =>
                setIssueOnly(!issueOnly)
              }
              className={`h-9 rounded-lg border px-3 text-xs font-bold transition ${
                issueOnly
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {issueOnly
                ? "✓ Issues only"
                : "Issues only"}
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <p className="text-[11px] font-medium text-slate-400">
            Showing{" "}
            <span className="font-bold text-slate-600">
              {filteredRows.length}
            </span>{" "}
            of{" "}
            <span className="font-bold text-slate-600">
              {rows.length}
            </span>{" "}
            line items
          </p>

          {issueOnly && (
            <span className="rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold text-red-600">
              Exceptions filtered
            </span>
          )}
        </div>
      </div>

      <div className="table-scroll overflow-x-auto">
        <table className="min-w-[1250px] w-full text-left">
          <thead className="bg-slate-50">
            <tr className="border-b border-slate-200">
              <TableHead text="SKU / Description" />
              <TableHead text="ERP Code" />
              <TableHead text="Mapped SKU" />
              <TableHead text="EAN" />
              <TableHead text="UOM" />
              <TableHead text="PO Qty" align="right" />
              <TableHead text="Received" align="right" />
              <TableHead text="Invoiced" align="right" />
              <TableHead text="Unit Price" align="right" />
              <TableHead text="MRP" align="right" />
              <TableHead text="Status" />
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {filteredRows.map(
              (item, idx) => {
                const master =
                  typeof item.skuMaster ===
                  "object"
                    ? item.skuMaster
                    : item.skuMasterDetails;

                const related =
                  match?.items.find(
                    (r) =>
                      r.poItems.some(
                        (p) =>
                          p.itemCode ===
                          item.itemCode
                      ) ||
                      r.grnItems.some(
                        (g) =>
                          g.itemCode ===
                          item.itemCode
                      ) ||
                      r.invoiceItems.some(
                        (i) =>
                          i.itemCode ===
                          item.itemCode
                      )
                  );

                const reason =
                  match?.reasons.find(
                    (r) =>
                      r.itemKey ===
                        related?.key ||
                      r.itemCode ===
                        item.itemCode
                  );

                const qty =
                  tab === "grn"
                    ? item.receivedQuantity
                    : item.quantity;

                const price =
                  tab === "invoice"
                    ? item.unitRate
                    : tab === "grn"
                      ? item.unitPrice
                      : item.unitRate;

                return (
                  <tr
                    key={
                      item._id || idx
                    }
                    className={`transition hover:bg-slate-50 ${
                      reason
                        ? "bg-red-50/40"
                        : ""
                    }`}
                  >
                    <td className="px-4 py-4">
                      <div className="max-w-[300px]">
                        <p className="truncate text-xs font-bold text-slate-800">
                          {master?.name ||
                            item.description ||
                            "Unmapped item"}
                        </p>

                        <div className="mt-1 flex items-center gap-2">
                          <span className="font-mono text-[10px] text-slate-400">
                            {item.itemCode}
                          </span>

                          {!master && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800">
                              UNMAPPED
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 font-mono text-[11px] text-slate-500">
                      {item.itemCode}
                    </td>

                    <td className="px-4 py-4 text-xs text-slate-600">
                      {master?.name || "—"}
                    </td>

                    <td className="px-4 py-4 font-mono text-[11px] text-slate-500">
                      {master?.eanCode || "—"}
                    </td>

                    <td className="px-4 py-4 text-xs text-slate-500">
                      {master?.uom ||
                        item.uom ||
                        "—"}
                    </td>

                    <td className="px-4 py-4 text-right text-xs font-semibold text-slate-700">
                      {related?.poQuantity ??
                        "—"}
                    </td>

                    <td className="px-4 py-4 text-right text-xs font-semibold text-slate-700">
                      {related?.grnQuantity ??
                        "—"}
                    </td>

                    <td
                      className={`px-4 py-4 text-right text-xs font-semibold ${
                        reason?.code ===
                          "invoice_qty_exceeds_grn_qty" ||
                        reason?.code ===
                          "invoice_qty_exceeds_po_qty"
                          ? "text-red-700"
                          : "text-slate-700"
                      }`}
                    >
                      {related?.invoiceQuantity ??
                        "—"}
                    </td>

                    <td
                      className={`px-4 py-4 text-right text-xs font-semibold ${
                        reason?.code ===
                        "price_mismatch"
                          ? "text-red-700"
                          : "text-slate-700"
                      }`}
                    >
                      {price == null
                        ? "—"
                        : money(price)}
                    </td>

                    <td className="px-4 py-4 text-right text-xs text-slate-600">
                      {item.mrp == null
                        ? "—"
                        : money(item.mrp)}
                    </td>

                    <td className="px-4 py-4">
                      {reason ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold text-red-700 ring-1 ring-red-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                          {shortReason(
                            reason.code
                          )}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          OK
                        </span>
                      )}
                    </td>
                  </tr>
                );
              }
            )}
          </tbody>
        </table>

        {filteredRows.length === 0 && (
          <div className="grid min-h-48 place-items-center">
            <div className="text-center">
              <p className="text-sm font-bold text-slate-600">
                No line items found
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Try changing the search or filter.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Summary                                                                    */
/* -------------------------------------------------------------------------- */

function SummaryView({
  summary,
  status,
}: {
  summary?: Summary;
  status: string;
}) {
  if (!summary) {
    return (
      <div className="grid min-h-[500px] place-items-center rounded-2xl border border-slate-200 bg-white">
        <div className="text-center">
          <p className="font-bold text-slate-700">
            Summary unavailable
          </p>

          <p className="mt-1 text-sm text-slate-400">
            Summary becomes available once
            documents are uploaded.
          </p>
        </div>
      </div>
    );
  }

  const fulfillment =
    summary.poAmount > 0
      ? Math.round(
          (summary.totalReceived /
            summary.poAmount) *
            100
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Summary heading */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-400">
            Reconciliation summary
          </p>

          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            PO {summary.poNumber}
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Cumulative view across linked purchase,
            receipt and invoice documents.
          </p>
        </div>

        <StatusBadge status={status} />
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="PO Amount"
          value={money(summary.poAmount)}
          icon="₹"
          accent="teal"
        />

        <MetricCard
          label="Total Invoiced"
          value={money(
            summary.totalInvoiced
          )}
          icon="₹"
          accent="warning"
        />

        <MetricCard
          label="Total Received"
          value={money(
            summary.totalReceived
          )}
          icon="₹"
          accent="success"
        />

        <MetricCard
          label="Pending Delivery"
          value={formatNumber(
            summary.pendingDelivery
          )}
          sub="Units pending"
          icon="↓"
          accent={
            summary.pendingDelivery > 0
              ? "warning"
              : "success"
          }
        />
      </div>

      {/* Reconciliation */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-5">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div>
              <h2 className="font-bold text-slate-900">
                Associated Invoice & GRN
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Cumulative reconciliation across
                all linked documents.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Invoiced
                </p>

                <p className="text-sm font-bold text-slate-700">
                  {formatNumber(
                    summary.cumulativeInvoicedQuantity
                  )}
                </p>
              </div>

              <div className="h-8 w-px bg-slate-200" />

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Received
                </p>

                <p className="text-sm font-bold text-slate-700">
                  {formatNumber(
                    summary.cumulativeReceivedQuantity
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex justify-between text-[11px]">
              <span className="font-semibold text-slate-500">
                Receipt progress
              </span>

              <span className="font-bold text-slate-700">
                {fulfillment}%
              </span>
            </div>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#0d8f82]"
                style={{
                  width: `${Math.min(
                    fulfillment,
                    100
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>

        <div className="table-scroll overflow-x-auto">
          <table className="min-w-[900px] w-full text-left">
            <thead className="bg-slate-50">
              <tr className="border-b border-slate-200">
                <TableHead text="Document" />
                <TableHead text="Type" />
                <TableHead text="Date" />
                <TableHead
                  text="Invoiced Qty"
                  align="right"
                />
                <TableHead
                  text="Received Qty"
                  align="right"
                />
                <TableHead
                  text="Pending Delivery"
                  align="right"
                />
                <TableHead text="Status" />
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {summary.rows.map(
                (row, i) => (
                  <tr
                    key={`${row.document}-${i}`}
                    className={
                      row.type === "Status"
                        ? "bg-slate-50"
                        : "hover:bg-slate-50"
                    }
                  >
                    <td className="px-5 py-4 text-xs font-bold text-slate-800">
                      {row.document}
                    </td>

                    <td className="px-5 py-4 text-xs text-slate-500">
                      <span className="rounded-md bg-slate-100 px-2 py-1 font-semibold">
                        {row.type}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-slate-500">
                      {fmtDate(row.date)}
                    </td>

                    <td className="px-5 py-4 text-right text-xs font-semibold text-slate-700">
                      {formatNumber(
                        row.cumulativeInvoicedQuantity
                      )}
                    </td>

                    <td className="px-5 py-4 text-right text-xs font-semibold text-slate-700">
                      {formatNumber(
                        row.cumulativeReceivedQuantity
                      )}
                    </td>

                    <td className="px-5 py-4 text-right text-xs font-semibold text-slate-700">
                      {formatNumber(
                        row.pendingDelivery
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge
                        status={row.status}
                      />
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Small Components                                                           */
/* -------------------------------------------------------------------------- */

function MetricCard({
  label,
  value,
  sub,
  icon,
  accent = "neutral",
}: {
  label: string;
  value: string;
  sub?: string;
  icon: string;
  accent?: "teal" | "danger" | "warning" | "success" | "neutral";
}) {
  const iconStyles = {
    teal: "bg-teal-50 text-[#0d8f82]",
    danger: "bg-red-50 text-red-600",
    warning: "bg-amber-50 text-amber-600",
    success: "bg-emerald-50 text-emerald-600",
    neutral: "bg-slate-100 text-slate-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-slate-400">
            {label}
          </p>

          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>

          {sub && (
            <p className="mt-1 text-[11px] font-medium text-slate-400">
              {sub}
            </p>
          )}
        </div>

        <div
          className={`grid h-9 w-9 place-items-center rounded-lg text-xs font-extrabold ${iconStyles[accent]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function IssueCount({
  label,
  count,
  type,
}: {
  label: string;
  count: number;
  type: "danger" | "warning" | "neutral";
}) {
  const styles = {
    danger:
      "border-red-200 bg-red-50 text-red-700",
    warning:
      "border-amber-200 bg-amber-50 text-amber-700",
    neutral:
      "border-slate-200 bg-slate-50 text-slate-600",
  };

  return (
    <div
      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[10px] font-bold ${styles[type]}`}
    >
      <span>{label}</span>

      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 shadow-sm">
        {count}
      </span>
    </div>
  );
}

function SideIcon({
  icon,
  active = false,
}: {
  icon: string;
  active?: boolean;
}) {
  return (
    <button
      className={`grid h-10 w-10 place-items-center rounded-xl text-lg transition ${
        active
          ? "bg-[#e8f6f4] text-[#0d8f82]"
          : "text-slate-400 hover:bg-slate-50 hover:text-slate-600"
      }`}
    >
      {icon}
    </button>
  );
}

function DocumentIcon({
  tab,
}: {
  tab: Tab;
}) {
  const text =
    tab === "po"
      ? "PO"
      : tab === "invoice"
        ? "INV"
        : "GRN";

  return (
    <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#e8f6f4] text-[11px] font-extrabold text-[#0d8f82]">
      {text}
    </div>
  );
}

function TableHead({
  text,
  align = "left",
}: {
  text: string;
  align?: "left" | "right";
}) {
  return (
    <th
      className={`px-4 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400 ${
        align === "right"
          ? "text-right"
          : "text-left"
      }`}
    >
      {text}
    </th>
  );
}

function TabButton({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative mr-8 whitespace-nowrap border-b-2 px-1 py-4 text-sm font-semibold transition ${
        active
          ? "border-[#0d8f82] text-[#0d8f82]"
          : "border-transparent text-slate-500 hover:text-slate-800"
      }`}
    >
      {label}

      {count !== undefined && (
        <span
          className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] ${
            active
              ? "bg-[#e8f6f4] text-[#0d8f82]"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

function StatusBadge({
  status,
}: {
  status: string;
}) {
  const map: Record<
    string,
    string
  > = {
    matched:
      "bg-emerald-50 text-emerald-700 ring-emerald-200",
    partially_matched:
      "bg-amber-50 text-amber-700 ring-amber-200",
    mismatch:
      "bg-red-50 text-red-700 ring-red-200",
    insufficient_documents:
      "bg-slate-100 text-slate-600 ring-slate-200",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold capitalize ring-1 ${
        map[status] ||
        map.insufficient_documents
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === "matched"
            ? "bg-emerald-500"
            : status ===
                "partially_matched"
              ? "bg-amber-500"
              : status === "mismatch"
                ? "bg-red-500"
                : "bg-slate-400"
        }`}
      />

      {status.replaceAll("_", " ")}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Upload                                                                     */
/* -------------------------------------------------------------------------- */

function UploadModal({
  onClose,
  onSubmit,
  loading,
  defaultPo,
}: {
  onClose: () => void;
  onSubmit: (
    file: File,
    type: string
  ) => void;
  loading: boolean;
  defaultPo: string;
}) {
  const [type, setType] = useState("po");
  const [file, setFile] =
    useState<File | null>(null);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="border-b border-slate-200 px-6 py-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                Document ingestion
              </p>

              <h2 className="mt-1 text-xl font-bold text-slate-900">
                Upload document
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                PO {defaultPo} · PDF or image
              </p>
            </div>

            <button
              onClick={onClose}
              className="grid h-8 w-8 place-items-center rounded-lg text-xl text-slate-400 hover:bg-slate-100"
            >
              ×
            </button>
          </div>
        </div>

        <div className="space-y-5 p-6">
          <label className="block">
            <span className="text-xs font-bold text-slate-700">
              Document type
            </span>

            <select
              value={type}
              onChange={(e) =>
                setType(e.target.value)
              }
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700"
            >
              <option value="po">
                Purchase Order
              </option>

              <option value="grn">
                GRN
              </option>

              <option value="invoice">
                Invoice
              </option>
            </select>
          </label>

          <label className="block cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-7 text-center transition hover:border-[#0d8f82] hover:bg-[#e8f6f4]/40">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-white text-xl shadow-sm">
              ↑
            </div>

            <p className="mt-3 text-sm font-bold text-slate-700">
              Choose a document
            </p>

            <p className="mt-1 text-xs text-slate-400">
              PDF, PNG, JPG or WEBP · Maximum
              50 MB
            </p>

            <input
              type="file"
              accept="application/pdf,image/png,image/jpeg,image/webp"
              onChange={(e) =>
                setFile(
                  e.target.files?.[0] ||
                    null
                )
              }
              className="sr-only"
            />

            {file && (
              <div className="mx-auto mt-4 max-w-xs truncate rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#0d8f82] shadow-sm">
                {file.name}
              </div>
            )}
          </label>

          <button
            disabled={!file || loading}
            onClick={() =>
              file &&
              onSubmit(file, type)
            }
            className="h-12 w-full rounded-lg bg-[#0d8f82] px-4 text-sm font-bold text-white transition hover:bg-[#08766d] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Uploading · parsing · mapping..."
              : "Upload & process"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function money(v: number) {
  return new Intl.NumberFormat(
    "en-IN",
    {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }
  ).format(v || 0);
}

function formatNumber(v: number) {
  return new Intl.NumberFormat(
    "en-IN"
  ).format(Number(v || 0));
}

/*
 * IMPORTANT:
 * Do not use toLocaleDateString() here.
 *
 * Your previous implementation could render one date on the server
 * and another date in the browser depending on locale/timezone.
 * This deterministic formatter prevents the hydration mismatch.
 */
function fmtDate(
  v?: string | null
) {
  if (!v) return "—";

  const date = new Date(v);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  const day = String(
    date.getUTCDate()
  ).padStart(2, "0");

  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  return `${day} ${
    months[date.getUTCMonth()]
  } ${date.getUTCFullYear()}`;
}

function documentNumber(
  document: Document,
  tab: Tab
) {
  if (tab === "po") {
    return document.poNumber;
  }

  if (tab === "invoice") {
    return (
      document.invoiceNumber ||
      "Invoice"
    );
  }

  return (
    document.grnNumber ||
    "GRN"
  );
}

function documentDate(
  document: Document,
  tab: Tab
) {
  if (tab === "po") {
    return fmtDate(document.poDate);
  }

  if (tab === "invoice") {
    return fmtDate(
      document.invoiceDate
    );
  }

  return fmtDate(document.grnDate);
}

function formatReason(v: string) {
  return v
    .replaceAll("_", " ")
    .replace(
      /\b\w/g,
      (c) => c.toUpperCase()
    );
}

function shortReason(v: string) {
  const map: Record<
    string,
    string
  > = {
    price_mismatch:
      "Price mismatch",
    mrp_mismatch:
      "MRP mismatch",
    invoice_qty_exceeds_grn_qty:
      "Invoice > GRN",
    invoice_qty_exceeds_po_qty:
      "Invoice > PO",
    grn_qty_exceeds_po_qty:
      "GRN > PO",
    item_missing_in_po:
      "Missing in PO",
    unmapped_master_sku:
      "Unmapped SKU",
    invoice_date_after_po_date:
      "Date mismatch",
    duplicate_document:
      "Duplicate",
    duplicate_po:
      "Duplicate PO",
  };

  return (
    map[v] ||
    formatReason(v)
  );
}