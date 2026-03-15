import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const clientes = await prisma.cliente.findMany({
      orderBy: { criadoEm: "desc" },
      include: {
        _count: {
          select: { processos: true },
        },
      },
    });
    return NextResponse.json(clientes);
  } catch (error) {
    console.error("GET /api/clientes error:", error);
    return NextResponse.json(
      { error: "Erro ao buscar clientes" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nome, cpf, email, telefone, endereco, cidade, estado, cep, obs } =
      body;

    if (!nome) {
      return NextResponse.json(
        { error: "Campo 'nome' é obrigatório" },
        { status: 400 }
      );
    }

    const cliente = await prisma.cliente.create({
      data: {
        nome,
        cpf: cpf ?? null,
        email: email ?? null,
        telefone: telefone ?? null,
        endereco: endereco ?? null,
        cidade: cidade ?? null,
        estado: estado ?? null,
        cep: cep ?? null,
        obs: obs ?? null,
      },
    });

    return NextResponse.json(cliente, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/clientes error:", error);
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "CPF já cadastrado" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Erro ao criar cliente" },
      { status: 500 }
    );
  }
}
