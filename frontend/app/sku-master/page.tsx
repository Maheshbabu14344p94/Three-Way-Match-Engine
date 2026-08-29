"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  createSku,
  deleteSku,
  getSkus,
  updateSku,
} from "../../services/api";

import {
  clearToken,
  getToken,
} from "../../lib/api";

import type { SkuMaster } from "../../types";

const empty: Partial<SkuMaster> = {
  skuErpCode: "",
  name: "",
  eanCode: "",
  hsnCode: "",
  uom: "PKT",
  agreedRate: null,
  mrp: null,
  priceTolerance: 0.05,
};

type FormState = {
  skuErpCode: string;
  name: string;
  eanCode: string;
  hsnCode: string;
  uom: string;
  agreedRate: string;
  mrp: string;
  priceTolerance: string;
};

function toFormState(value: Partial<SkuMaster>): FormState {
  return {
    skuErpCode: String(value.skuErpCode ?? ""),
    name: String(value.name ?? ""),
    eanCode: String(value.eanCode ?? ""),
    hsnCode: String(value.hsnCode ?? ""),
    uom: String(value.uom ?? "PKT"),
    agreedRate:
      value.agreedRate === null || value.agreedRate === undefined
        ? ""
        : String(value.agreedRate),
    mrp:
      value.mrp === null || value.mrp === undefined
        ? ""
        : String(value.mrp),
    priceTolerance:
      value.priceTolerance === null ||
      value.priceTolerance === undefined
        ? "0.05"
        : String(value.priceTolerance),
  };
}

function toNumberOrNull(value: string): number | null {
  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  const number = Number(trimmed);

  return Number.isFinite(number) ? number : null;
}

function SkuForm({
  value,
  saving,
  onCancel,
  onSave,
}: {
  value: Partial<SkuMaster>;
  saving: boolean;
  onCancel: () => void;
  onSave: (value: Partial<SkuMaster>) => void;
}) {
  const [form, setForm] = useState<FormState>(() =>
    toFormState(value)
  );

  useEffect(() => {
    setForm(toFormState(value));
  }, [value]);

  function updateField(
    key: keyof FormState,
    fieldValue: string
  ) {
    setForm((current) => ({
      ...current,
      [key]: fieldValue,
    }));
  }

  function handleSave() {
    const priceTolerance = Number(form.priceTolerance);

    onSave({
      ...value,
      skuErpCode: form.skuErpCode.trim(),
      name: form.name.trim(),
      eanCode: form.eanCode.trim(),
      hsnCode: form.hsnCode.trim(),
      uom: form.uom.trim(),
      agreedRate: toNumberOrNull(form.agreedRate),
      mrp: toNumberOrNull(form.mrp),
      priceTolerance: Number.isFinite(priceTolerance)
        ? priceTolerance
        : 0.05,
    });
  }

  return (
    <section className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          SKU configuration
        </p>

        <h2 className="mt-1 text-lg font-bold text-slate-900">
          {value._id ? "Edit SKU" : "Create SKU"}
        </h2>
      </div>

      <div className="mt-5 space-y-4">
        <label className="block text-sm font-semibold text-slate-700">
          ERP code
          <input
            value={form.skuErpCode}
            onChange={(event) =>
              updateField("skuErpCode", event.target.value)
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none transition focus:border-[#0d8f82] focus:ring-2 focus:ring-[#0d8f82]/10"
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          Name
          <input
            value={form.name}
            onChange={(event) =>
              updateField("name", event.target.value)
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none transition focus:border-[#0d8f82] focus:ring-2 focus:ring-[#0d8f82]/10"
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          EAN code
          <input
            value={form.eanCode}
            onChange={(event) =>
              updateField("eanCode", event.target.value)
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none transition focus:border-[#0d8f82] focus:ring-2 focus:ring-[#0d8f82]/10"
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          HSN code
          <input
            value={form.hsnCode}
            onChange={(event) =>
              updateField("hsnCode", event.target.value)
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none transition focus:border-[#0d8f82] focus:ring-2 focus:ring-[#0d8f82]/10"
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          UOM
          <input
            value={form.uom}
            onChange={(event) =>
              updateField("uom", event.target.value)
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none transition focus:border-[#0d8f82] focus:ring-2 focus:ring-[#0d8f82]/10"
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          Agreed rate
          <input
            type="number"
            step="0.001"
            value={form.agreedRate}
            onChange={(event) =>
              updateField("agreedRate", event.target.value)
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none transition focus:border-[#0d8f82] focus:ring-2 focus:ring-[#0d8f82]/10"
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          MRP
          <input
            type="number"
            step="0.01"
            value={form.mrp}
            onChange={(event) =>
              updateField("mrp", event.target.value)
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none transition focus:border-[#0d8f82] focus:ring-2 focus:ring-[#0d8f82]/10"
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          Price tolerance
          <input
            type="number"
            step="0.01"
            min="0"
            value={form.priceTolerance}
            onChange={(event) =>
              updateField("priceTolerance", event.target.value)
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none transition focus:border-[#0d8f82] focus:ring-2 focus:ring-[#0d8f82]/10"
          />
          <span className="mt-1 block text-xs font-normal text-slate-400">
            Example: 0.05 means 5%
          </span>
        </label>
      </div>

      <div className="mt-6 flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Cancel
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="flex-1 rounded-lg bg-[#0d8f82] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b7d72] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </section>
  );
}

export default function SkuMasterPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [editing, setEditing] =
    useState<Partial<SkuMaster> | null>(null);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
    }
  }, [router]);

  const query = useQuery({
    queryKey: ["skus"],
    queryFn: getSkus,
  });

  const save = useMutation({
    mutationFn: (value: Partial<SkuMaster>) => {
      if (value._id) {
        return updateSku(value._id, value);
      }

      return createSku(value);
    },

    onSuccess: () => {
      setEditing(null);

      queryClient.invalidateQueries({
        queryKey: ["skus"],
      });
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteSku(id),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["skus"],
      });
    },
  });

  const skus = query.data?.data ?? [];

  return (
    <main className="min-h-screen bg-[#f7f9fb] p-5 md:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Master data
            </p>

            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              SKU Master
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage ERP codes, EAN codes, rates and matching tolerances.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Back to match
            </button>

            <button
              type="button"
              onClick={() => {
                clearToken();
                router.replace("/login");
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Sign out
            </button>
          </div>
        </header>

        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-bold text-slate-900">
                  Catalogue
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  ERP and EAN codes are stored as strings.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditing({ ...empty })}
                className="rounded-lg bg-[#0d8f82] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b7d72]"
              >
                + New SKU
              </button>
            </div>

            <div className="table-scroll overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">ERP Code</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">EAN</th>
                    <th className="px-4 py-3">Rate</th>
                    <th className="px-4 py-3">MRP</th>
                    <th className="px-4 py-3">Tolerance</th>
                    <th className="px-4 py-3 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {skus.map((sku) => (
                    <tr
                      key={sku._id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-4 py-3 font-mono text-slate-700">
                        {sku.skuErpCode}
                      </td>

                      <td className="px-4 py-3 font-medium text-slate-800">
                        {sku.name}
                      </td>

                      <td className="px-4 py-3 font-mono text-slate-600">
                        {sku.eanCode || "—"}
                      </td>

                      <td className="px-4 py-3 text-slate-700">
                        {sku.agreedRate ?? "—"}
                      </td>

                      <td className="px-4 py-3 text-slate-700">
                        {sku.mrp ?? "—"}
                      </td>

                      <td className="px-4 py-3 text-slate-700">
                        {(
                          Number(sku.priceTolerance ?? 0) * 100
                        ).toFixed(1)}
                        %
                      </td>

                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setEditing(sku)}
                          className="mr-3 font-semibold text-[#0d8f82] hover:underline"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={remove.isPending}
                          onClick={() => {
                            if (confirm("Delete this SKU?")) {
                              remove.mutate(sku._id);
                            }
                          }}
                          className="font-semibold text-red-600 hover:underline disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}

                  {!query.isLoading && skus.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-12 text-center text-sm text-slate-400"
                      >
                        No SKU masters found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {editing && (
            <SkuForm
              value={editing}
              saving={save.isPending}
              onCancel={() => setEditing(null)}
              onSave={(value) => save.mutate(value)}
            />
          )}
        </div>
      </div>
    </main>
  );
}