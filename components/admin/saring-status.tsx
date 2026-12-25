"use client";

import { useRouter } from "next/navigation";
import { Pilihan } from "@/components/ui/isian";
import { labelStatus } from "@/lib/admin-labels";
import { STATUS_PESANAN } from "@/lib/order-status";

export function SaringStatus({ status }: { status: string | null }) {
  const router = useRouter();
  return (
    <Pilihan
      label="Status"
      className="mb-5 max-w-60"
      value={status ?? ""}
      onChange={(e) => router.push(e.target.value ? `/admin/pesanan?status=${e.target.value}` : "/admin/pesanan")}
    >
      <option value="">Semua status</option>
      {STATUS_PESANAN.map((s) => (
        <option key={s} value={s}>
          {labelStatus[s]}
        </option>
      ))}
    </Pilihan>
  );
}
