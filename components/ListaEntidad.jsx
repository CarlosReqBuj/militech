import { prisma } from "@/lib/prisma";
import { List } from "@/components/simpleui/client/List";
import CardEntidad from "@/components/CardEntidad";

const configuraciones = {
    empleado: {
        titulo: "Lista empleados",
        sort: "nombre",
        columns: [
            { name: "nombre", label: "Nombre" },
            { name: "apellidos", label: "Apellidos" },
            { name: "alias", label: "Alias" },
            { name: "email", label: "Email" },
        ],
        async obtener({ departamentoId, vehiculoId, proyectoId }) {
            const empleados = await prisma.empleado.findMany({
                where: {
                    departamentoId,
                    vehiculos: vehiculoId ? { some: { id: vehiculoId } } : undefined,
                    proyectos: proyectoId ? { some: { id: proyectoId } } : undefined,
                },
            });
            return empleados.map((empleado) => ({
                ...empleado,
                salario: empleado.salario.toNumber(),
            }));
        },
    },
    vehiculo: {
        titulo: "Lista vehiculos",
        sort: "matricula",
        columns: [
            { name: "matricula", label: "Matricula" },
            { name: "marca", label: "Marca" },
            { name: "modelo", label: "Modelo" },
        ],
        obtener: ({ departamentoId, empleadoId }) => prisma.vehiculo.findMany({
            where: {
                departamentoId,
                empleados: empleadoId ? { some: { id: empleadoId } } : undefined,
            },
        }),
    },
    departamento: {
        titulo: "Lista departamentos",
        sort: "nombre",
        columns: [{ name: "nombre", label: "Nombre" }],
        obtener: () => prisma.departamento.findMany({}),
    },
    proyecto: {
        color: "rojo",
        sort: "codigo",
        columns: [
            { name: "codigo", label: "Código" },
            { name: "nombre", label: "Nombre" },
            { name: "estado", label: "Estado" },
            { name: "nivelSecreto", label: "Nivel" },
            { name: "departamento", label: "Departamento" },
            { name: "presupuesto", label: "Presupuesto" },
        ],
        async obtener() {
            const proyectos = await prisma.proyecto.findMany({
                include: {
                    departamento: { select: { nombre: true } },
                    _count: { select: { empleados: true } },
                },
            });
            return proyectos.map((proyecto) => ({
                id: proyecto.id,
                codigo: proyecto.codigo,
                nombre: proyecto.nombre,
                descripcion: proyecto.descripcion,
                estado: proyecto.estado,
                nivelSecreto: proyecto.nivelSecreto,
                presupuesto: Number(proyecto.presupuesto),
                fechaInicio: proyecto.fechaInicio.toLocaleDateString("es-ES"),
                departamento: proyecto.departamento.nombre,
                empleados: proyecto._count.empleados,
            }));
        },
    },
};

export default async function ListaEntidad({ entidad, ...filtros }) {
    const config = configuraciones[entidad];
    if (!config) throw new Error(`Entidad de lista desconocida: ${entidad}`);

    const data = await config.obtener(filtros);

    return (
        <List
            color={config.color}
            data={data}
            card={CardEntidad}
            entidad={entidad}
            sort={config.sort}
            columns={config.columns}
        >
            {config.titulo && <div className="text-xl font-bold">{config.titulo}</div>}
        </List>
    );
}
