interface BadgeProps {
  label: string;
  variant?: "blue" | "green" | "red" | "yellow" | "gray" | "purple" | "orange";
}

const variants: Record<string, string> = {
  blue: "bg-blue-100 text-blue-700",
  green: "bg-green-100 text-green-700",
  red: "bg-red-100 text-red-700",
  yellow: "bg-yellow-100 text-yellow-700",
  gray: "bg-slate-100 text-slate-600",
  purple: "bg-purple-100 text-purple-700",
  orange: "bg-orange-100 text-orange-700",
};

export default function Badge({ label, variant = "gray" }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${variants[variant]}`}>
      {label}
    </span>
  );
}

export function areaVariant(area: string): BadgeProps["variant"] {
  const map: Record<string, BadgeProps["variant"]> = {
    TRABALHISTA: "blue",
    CIVEL: "purple",
    PREVIDENCIARIO: "orange",
  };
  return map[area] ?? "gray";
}

export function areaLabel(area: string): string {
  const map: Record<string, string> = {
    TRABALHISTA: "Trabalhista",
    CIVEL: "Cível",
    PREVIDENCIARIO: "Previdenciário",
  };
  return map[area] ?? area;
}

export function statusVariant(status: string): BadgeProps["variant"] {
  const map: Record<string, BadgeProps["variant"]> = {
    ATIVO: "blue",
    GANHO: "green",
    PERDIDO: "red",
    ARQUIVADO: "gray",
    SUSPENSO: "yellow",
  };
  return map[status] ?? "gray";
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    ATIVO: "Ativo",
    GANHO: "Ganho",
    PERDIDO: "Perdido",
    ARQUIVADO: "Arquivado",
    SUSPENSO: "Suspenso",
  };
  return map[status] ?? status;
}

export function pagamentoStatusVariant(status: string): BadgeProps["variant"] {
  const map: Record<string, BadgeProps["variant"]> = {
    PENDENTE: "yellow",
    PAGO: "green",
    ATRASADO: "red",
    CANCELADO: "gray",
  };
  return map[status] ?? "gray";
}

export function pagamentoStatusLabel(status: string): string {
  const map: Record<string, string> = {
    PENDENTE: "Pendente",
    PAGO: "Pago",
    ATRASADO: "Atrasado",
    CANCELADO: "Cancelado",
  };
  return map[status] ?? status;
}
