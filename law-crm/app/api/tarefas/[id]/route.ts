import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
type Prioridade = "ALTA" | "MEDIA" | "BAIXA";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { titulo, descricao, dataVencimento, concluida, prioridade } = body;

    // If body is empty, toggle concluida
    let resolvedConcluida = concluida;
    if (concluida === undefined && Object.keys(body).length === 0) {
      const current = await prisma.tarefa.findUnique({
        where: { id },
        select: { concluida: true },
      });
      if (!current) {
        return NextResponse.json(
          { error: "Tarefa não encontrada" },
          { status: 404 }
        );
      }
      resolvedConcluida = !current.concluida;
    }

    const tarefa = await prisma.tarefa.update({
      where: { id },
      data: {
        ...(titulo !== undefined && { titulo }),
        ...(descricao !== undefined && { descricao }),
        ...(dataVencimento !== undefined && {
          dataVencimento: dataVencimento ? new Date(dataVencimento) : null,
        }),
        ...(resolvedConcluida !== undefined && { concluida: resolvedConcluida }),
        ...(prioridade !== undefined && { prioridade: prioridade as Prioridade }),
      },
    });

    return NextResponse.json(tarefa);
  } catch (error: any) {
    console.error("PATCH /api/tarefas/[id] error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Tarefa não encontrada" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao atualizar tarefa" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    await prisma.tarefa.delete({ where: { id } });
    return NextResponse.json({ message: "Tarefa excluída com sucesso" });
  } catch (error: any) {
    console.error("DELETE /api/tarefas/[id] error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Tarefa não encontrada" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao excluir tarefa" },
      { status: 500 }
    );
  }
}
