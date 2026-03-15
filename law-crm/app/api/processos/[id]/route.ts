import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
type Area = "TRABALHISTA" | "CIVEL" | "PREVIDENCIARIO";
type Status = "ATIVO" | "ARQUIVADO" | "GANHO" | "PERDIDO" | "SUSPENSO";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const processo = await prisma.processo.findUnique({
      where: { id },
      include: {
        cliente: true,
        honorarios: {
          include: {
            pagamentos: {
              orderBy: { dataPrevista: "asc" },
            },
          },
        },
        prazos: {
          orderBy: { dataVencimento: "asc" },
        },
        tarefas: {
          orderBy: [{ concluida: "asc" }, { dataVencimento: "asc" }],
        },
        anotacoes: {
          orderBy: { criadoEm: "desc" },
        },
      },
    });

    if (!processo) {
      return NextResponse.json(
        { error: "Processo não encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(processo);
  } catch (error) {
    console.error("GET /api/processos/[id] error:", error);
    return NextResponse.json(
      { error: "Erro ao buscar processo" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await request.json();
    const {
      numero,
      titulo,
      area,
      status,
      descricao,
      vara,
      comarca,
      dataAbertura,
      dataEncerramento,
      clienteId,
    } = body;

    const processo = await prisma.processo.update({
      where: { id },
      data: {
        ...(numero !== undefined && { numero }),
        ...(titulo !== undefined && { titulo }),
        ...(area !== undefined && { area: area as Area }),
        ...(status !== undefined && { status: status as Status }),
        ...(descricao !== undefined && { descricao }),
        ...(vara !== undefined && { vara }),
        ...(comarca !== undefined && { comarca }),
        ...(dataAbertura !== undefined && {
          dataAbertura: new Date(dataAbertura),
        }),
        ...(dataEncerramento !== undefined && {
          dataEncerramento: dataEncerramento
            ? new Date(dataEncerramento)
            : null,
        }),
        ...(clienteId !== undefined && { clienteId }),
      },
      include: {
        cliente: {
          select: { id: true, nome: true, cpf: true, email: true },
        },
      },
    });

    return NextResponse.json(processo);
  } catch (error: any) {
    console.error("PATCH /api/processos/[id] error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Processo não encontrado" },
        { status: 404 }
      );
    }
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Número de processo já cadastrado" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao atualizar processo" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    await prisma.processo.delete({ where: { id } });
    return NextResponse.json({ message: "Processo excluído com sucesso" });
  } catch (error: any) {
    console.error("DELETE /api/processos/[id] error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Processo não encontrado" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao excluir processo" },
      { status: 500 }
    );
  }
}
