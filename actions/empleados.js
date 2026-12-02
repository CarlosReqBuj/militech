"use server";

import { revalidatePath } from "next/cache";
import { parsearId, prisma } from "@/lib/prisma";

function leerDatosEmpleado(formData) {
    const nombre = formData.get("nombre")?.trim();
    const apellidos = formData.get("apellidos")?.trim() ?? "";
    const alias = formData.get("alias")?.trim() || null;
    const email = formData.get("email")?.trim();
    const salario = Number(formData.get("salario"));
    const activo = formData.get("activo") === "true";
    const departamentoId = parsearId(formData.get("departamentoId"));
    const cargoId = parsearId(formData.get("cargoId"));
    const vehiculosCrudos = formData.getAll("vehiculos");
    const vehiculosIds = [...new Set(vehiculosCrudos.map(parsearId))];

    if (!nombre || !email) {
        return { error: "El nombre y el email son obligatorios" };
    }

    if (!Number.isFinite(salario) || salario < 0 || salario >= 100_000_000) {
        return { error: "El salario debe ser un número válido" };
    }

    if (!departamentoId) {
        return { error: "Selecciona un departamento válido" };
    }

    if (!cargoId) {
        return { error: "Selecciona un cargo válido" };
    }

    if (vehiculosIds.some((id) => !id)) {
        return { error: "Hay vehículos seleccionados no válidos" };
    }

    return {
        datos: {
            nombre,
            apellidos,
            alias,
            email,
            salario,
            activo,
            departamentoId,
            cargoId,
        },
        vehiculosIds,
    };
}

function revalidarVistasEmpleado(id) {
    revalidatePath("/apartados/empleados");
    revalidatePath("/apartados/departamentos/[id]", "page");
    revalidatePath("/apartados/vehiculos/[id]", "page");
    revalidatePath("/apartados/proyectos/[id]", "page");

    if (id) {
        revalidatePath(`/apartados/empleados/${id}`);
    }
}

export async function crearEmpleado(formData) {
    try {
        const lectura = leerDatosEmpleado(formData);
        if (lectura.error) return { error: lectura.error };

        const { datos, vehiculosIds } = lectura;

        const vehiculos = await prisma.vehiculo.findMany({
            where: {
                id: { in: vehiculosIds },
                departamentoId: datos.departamentoId,
            },
            select: { id: true },
        });

        if (vehiculos.length !== vehiculosIds.length) {
            return {
                error: "Hay vehículos que no pertenecen a este departamento",
            };
        }

        await prisma.empleado.create({
            data: {
                ...datos,
                vehiculos: {
                    connect: vehiculos.map((v) => ({ id: v.id })),
                },
            },
        });

        revalidarVistasEmpleado();
        return { ok: true };
    } catch (e) {
        console.error("Error al crear empleado:", e);

        if (e.code === "P2002") {
            return { error: "Ya existe un empleado con ese email" };
        }

        if (e.code === "P2003") {
            return { error: "El departamento o cargo seleccionado no existe" };
        }

        return { error: "No se pudo crear el empleado" };
    }
}

export async function eliminarEmpleado(id) {
    try {
        const empleadoId = parsearId(id);

        if (!empleadoId) {
            return { error: "Identificador de empleado no válido" };
        }

        await prisma.empleado.delete({
            where: { id: empleadoId },
        });

        revalidarVistasEmpleado(empleadoId);
        return { ok: true };
    } catch (e) {
        console.error("Error al eliminar empleado:", e);

        if (e.code === "P2025") {
            return { error: "El empleado ya no existe" };
        }

        return { error: "No se pudo eliminar el empleado" };
    }
}

export async function actualizarEmpleado(id, formData) {
    try {
        const empleadoId = parsearId(id);

        if (!empleadoId) {
            return { error: "Identificador de empleado no válido" };
        }

        const lectura = leerDatosEmpleado(formData);
        if (lectura.error) return { error: lectura.error };

        const { datos, vehiculosIds } = lectura;

        const vehiculos = await prisma.vehiculo.findMany({
            where: {
                id: { in: vehiculosIds },
                departamentoId: datos.departamentoId,
            },
            select: { id: true },
        });

        if (vehiculos.length !== vehiculosIds.length) {
            return {
                error: "Hay vehículos que no pertenecen a este departamento",
            };
        }

        await prisma.empleado.update({
            where: { id: empleadoId },
            data: {
                ...datos,
                vehiculos: {
                    set: vehiculos.map((v) => ({ id: v.id })),
                },
            },
        });

        revalidarVistasEmpleado(empleadoId);
        return { ok: true };
    } catch (e) {
        console.error("Error al modificar empleado:", e);

        if (e.code === "P2002") {
            return { error: "Ya existe otro empleado con ese email" };
        }

        if (e.code === "P2003") {
            return { error: "El departamento o cargo seleccionado no existe" };
        }

        if (e.code === "P2025") {
            return {
                error: "El empleado o alguno de los registros relacionados no existe",
            };
        }

        return { error: "No se pudo modificar el empleado" };
    }
}
