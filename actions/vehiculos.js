"use server";

import { revalidatePath } from "next/cache";
import { parsearId, prisma } from "@/lib/prisma";
import cloudinary from "@/lib/cloudinary";
import path from "node:path";

const TIPOS_VEHICULO = new Set([
    "TERRESTRE",
    "BLINDADO",
    "AEREO",
    "TRANSPORTE",
]);

async function imageUpload(file) {
    try {
        const buffer = Buffer.from(await file.arrayBuffer());

        const nombreArchivo = path
            .parse(file.name)
            .name.replace(/[^a-zA-Z0-9_-]/g, "-")
            .slice(0, 60) || "vehiculo";

        const result = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    asset_folder: "vehiculos",
                    public_id: `${Date.now()}-${nombreArchivo}`,
                    transformation: [
                        {
                            width: 512,
                            height: 512,
                            crop: "fill",
                            gravity: "auto",
                        },
                    ],
                    invalidate: true,
                },
                (error, result) => {
                    if (error) reject(error);
                    else resolve(result);
                },
            );

            stream.end(buffer);
        });

        return result.secure_url;
    } catch (error) {
        console.error("Error Cloudinary:", error);
        return null;
    }
}

function validarImagen(file) {
    if (!file || typeof file === "string" || file.size === 0) {
        return null;
    }

    if (!file.type?.startsWith("image/")) {
        return "El archivo debe ser una imagen";
    }

    if (file.size > 1024 * 1024) {
        return "La imagen no puede superar 1 MB";
    }

    return true;
}

function leerDatosVehiculo(formData) {
    const matricula = formData.get("matricula")?.trim().toUpperCase();
    const marca = formData.get("marca")?.trim();
    const modelo = formData.get("modelo")?.trim();
    const tipo = formData.get("tipo")?.trim();
    const departamentoId = parsearId(formData.get("departamentoId"));
    const operativo = formData.get("operativo") === "on";

    if (!matricula || !marca || !modelo || !tipo) {
        return {
            error: "Todos los campos obligatorios deben estar completos",
        };
    }

    if (!TIPOS_VEHICULO.has(tipo)) {
        return {
            error: "Selecciona un tipo de vehículo válido",
        };
    }

    if (!departamentoId) {
        return {
            error: "Selecciona un departamento válido",
        };
    }

    return {
        datos: {
            matricula,
            marca,
            modelo,
            tipo,
            operativo,
            departamentoId,
        },
    };
}

function revalidarVistasVehiculo(id) {
    revalidatePath("/apartados/vehiculos");
    revalidatePath("/apartados/departamentos/[id]", "page");
    revalidatePath("/apartados/empleados/[id]", "page");

    if (id) {
        revalidatePath(`/apartados/vehiculos/${id}`);
    }
}

export async function crearVehiculo(prevState, formData) {
    try {
        const lectura = leerDatosVehiculo(formData);
        if (lectura.error) return { error: lectura.error };

        const { datos } = lectura;

        const existente = await prisma.vehiculo.findUnique({
            where: { matricula: datos.matricula },
        });

        if (existente) {
            return {
                error: "Ya existe un vehículo con esa matrícula",
            };
        }

        let foto = formData.get("foto");
        const validacion = validarImagen(foto);

        if (typeof validacion === "string") {
            return { error: validacion };
        }

        if (validacion === true) {
            foto = await imageUpload(foto);

            if (!foto) {
                return {
                    error: "No se pudo subir la fotografía",
                };
            }
        } else {
            foto = null;
        }

        const vehiculo = await prisma.vehiculo.create({
            data: {
                ...datos,
                foto,
            },
        });

        console.log("Vehículo creado correctamente:", vehiculo.id);

        revalidarVistasVehiculo();

        return {
            type: "success",
            message: "Vehículo registrado correctamente",
        };
    } catch (error) {
        console.error("Error al crear vehículo:", error);

        if (error.code === "P2002") {
            return {
                error: "Ya existe un vehículo con esa matrícula",
            };
        }

        if (error.code === "P2003") {
            return {
                error: "El departamento seleccionado no existe",
            };
        }

        return {
            error: "No se pudo registrar el vehículo. Comprueba los datos.",
        };
    }
}

export async function eliminarVehiculo(id) {
    try {
        const vehiculoId = parsearId(id);

        if (!vehiculoId) {
            return {
                error: "Identificador de vehículo no válido",
            };
        }

        const vehiculo = await prisma.vehiculo.findUnique({
            where: { id: vehiculoId },
        });

        if (!vehiculo) {
            return {
                error: "El vehículo no existe",
            };
        }

        await prisma.vehiculo.delete({
            where: { id: vehiculoId },
        });

        revalidarVistasVehiculo(vehiculoId);

        return {
            type: "success",
            message: "Vehículo eliminado correctamente",
        };
    } catch (error) {
        console.error("Error al eliminar vehículo:", error);

        if (error.code === "P2025") {
            return {
                error: "El vehículo ya no existe",
            };
        }

        if (error.code === "P2003") {
            return {
                error: "No se puede eliminar el vehículo porque tiene registros relacionados",
            };
        }

        return {
            error: "No se pudo eliminar el vehículo",
        };
    }
}

export async function actualizarVehiculo(id, formData) {
    try {
        const vehiculoId = parsearId(id);

        if (!vehiculoId) {
            return {
                error: "Identificador de vehículo no válido",
            };
        }

        const lectura = leerDatosVehiculo(formData);
        if (lectura.error) return { error: lectura.error };

        const { datos } = lectura;

        const vehiculoActual = await prisma.vehiculo.findUnique({
            where: { id: vehiculoId },
        });

        if (!vehiculoActual) {
            return {
                error: "El vehículo no existe",
            };
        }

        const existente = await prisma.vehiculo.findFirst({
            where: {
                matricula: datos.matricula,
                id: {
                    not: vehiculoId,
                },
            },
        });

        if (existente) {
            return {
                error: "Ya existe otro vehículo con esa matrícula",
            };
        }

        let foto = formData.get("foto");
        const validacion = validarImagen(foto);

        if (typeof validacion === "string") {
            return { error: validacion };
        }

        if (validacion === true) {
            foto = await imageUpload(foto);

            if (!foto) {
                return {
                    error: "No se pudo subir la fotografía",
                };
            }
        } else {
            foto = vehiculoActual.foto;
        }

        const cambioDepartamento =
            vehiculoActual.departamentoId !== datos.departamentoId;

        await prisma.vehiculo.update({
            where: { id: vehiculoId },
            data: {
                ...datos,
                foto,
                ...(cambioDepartamento ? { empleados: { set: [] } } : {}),
            },
        });

        revalidarVistasVehiculo(vehiculoId);

        return {
            type: "success",
            message: "Vehículo actualizado correctamente",
        };
    } catch (error) {
        console.error("Error al actualizar vehículo:", error);

        if (error.code === "P2002") {
            return {
                error: "Ya existe otro vehículo con esa matrícula",
            };
        }

        if (error.code === "P2003") {
            return {
                error: "El departamento seleccionado no existe",
            };
        }

        if (error.code === "P2025") {
            return {
                error: "El vehículo ya no existe",
            };
        }

        return {
            error: "No se pudo modificar el vehículo",
        };
    }
}
