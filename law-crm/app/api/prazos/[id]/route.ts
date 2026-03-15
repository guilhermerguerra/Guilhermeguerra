import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { titulo, descricao, dataVencimento, concluido } = body;

    // If only toggling concluido, fetch current value and flip it
    let resolvedConcluido = concluido;
    if (concluido === undefined && Object.keys(body).length === 0) {
      const current = await prisma.prazo.findUnique({
        where: { id },
        select: { concluido: true },
      });
      if (!current) {
        return NextResponse.json(
          { error: "Prazo não encontrado" },
          { status: 404 }
        );
      }
      resolvedConcluido = !current.concluido;
    }

    const prazo = await prisma.prazo.update({
      where: { id },
      data: {
        ...(titulo !== undefined && { titulo }),
        ...(descricao !== undefined && { descricao }),
        ...(dataVencimento !== undefined && {
          dataVencimento: new Date(dataVencimento),
        }),
        ...(resolvedConcluido !== undefined && { concluido: resolvedConcluido }),
      },
    });

    return NextResponse.json(prazo);
  } catch (error: any) {
    console.error("PATCH /api/prazos/[id] error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Prazo não encontrado" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao atualizar prazo" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    await prisma.prazo.delete({ where: { id } });
    return NextResponse.json({ message: "Prazo excluído com sucesso" });
  } catch (error: any) {
    console.error("DELETE /api/prazos/[id] error:", error);
    if (error?.code === "P2025") {
      return NextResponse.json(
        { error: "Prazo não encontrado" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao excluir prazo" },
      { status: 500 }
    );
  }
}
