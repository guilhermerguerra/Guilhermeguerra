"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

interface Pagamento {
  id: string;
  status: string;
  dataPrevista: string;
}

export default function FinanceiroActions({ pagamentos }: { pagamentos: Pagamento[] }) {
  const router = useRouter();

  useEffect(() => {
    // Auto-mark overdue payments
    const overdue = pagamentos.filter(
      p => p.status === "PENDENTE" && new Date(p.dataPrevista) < new Date()
    );
    if (overdue.length === 0) return;

    Promise.all(
      overdue.map(p =>
        fetch(`/api/pagamentos/${p.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "ATRASADO" }),
        })
      )
    ).then(() => {
      if (overdue.length > 0) router.refresh();
    });
  }, []);

  return null;
}
