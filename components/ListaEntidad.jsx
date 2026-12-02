import { prisma } from "@/lib/prisma";
import { List } from "@/components/simpleui";
import { ListRojo } from "@/components/ListRojo";
import { CardEmpleado } from "@/components/empleados/CardEmpleado";
import { CardVehiculo } from "@/components/vehiculos/CardVehiculo";
import { CardDepartamento } from "@/components/departamentos/CardDepartamento";
import CardProyecto from "@/components/proyectos/CardProyecto";

export default async function ListaEntidad({ entidad, departamentoId, empleadoId, vehiculoId, proyectoId }) {
    if (entidad === "empleado") {
        const empleadosDB = await prisma.empleado.findMany({
            where: {
                departamentoId,
                vehiculos: vehiculoId ? { some: { id: vehiculoId } } : undefined,
                proyectos: proyectoId ? { some: { id: proyectoId } } : undefined,
            },
        });
        const empleados = empleadosDB.map((empleado) => ({
            ...empleado,
            salario: empleado.salario.toNumber(),
        }));

        return (
            <List card={CardEmpleado} data={empleados} sort="nombre" columns={[
                { name: "nombre", label: "Nombre" },
                { name: "apellidos", label: "Apellidos" },
                { name: "alias", label: "Alias" },
                { name: "email", label: "Email" },
            ]}>
                <div className="text-xl font-bold">Lista empleados</div>
            </List>
        );
    }

    if (entidad === "vehiculo") {
        const vehiculos = await prisma.vehiculo.findMany({
            where: {
                departamentoId,
                empleados: empleadoId ? { some: { id: empleadoId } } : undefined,
            },
        });

        return (
            <List card={CardVehiculo} data={vehiculos} sort="matricula" columns={[
                { name: "matricula", label: "Matricula" },
                { name: "marca", label: "Marca" },
                { name: "modelo", label: "Modelo" },
            ]}>
                <div className="text-xl font-bold">Lista vehiculos</div>
            </List>
        );
    }

    if (entidad === "departamento") {
        const departamentos = await prisma.departamento.findMany({});

        return (
            <List card={CardDepartamento} data={departamentos} sort="nombre" columns={[
                { name: "nombre", label: "Nombre" },
            ]}>
                <div className="text-xl font-bold">Lista departamentos</div>
            </List>
        );
    }

    if (entidad === "proyecto") {
        const proyectosDB = await prisma.proyecto.findMany({
            include: {
                departamento: { select: { nombre: true } },
                _count: { select: { empleados: true } },
            },
        });
        const proyectos = proyectosDB.map((proyecto) => ({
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

        return (
            <ListRojo prefix="proyectos" card={CardProyecto} data={proyectos} sort="codigo" columns={[
                { name: "codigo", label: "Código" },
                { name: "nombre", label: "Nombre" },
                { name: "estado", label: "Estado" },
                { name: "nivelSecreto", label: "Nivel" },
                { name: "departamento", label: "Departamento" },
                { name: "presupuesto", label: "Presupuesto" },
            ]} />
        );
    }

    throw new Error(`Entidad de lista desconocida: ${entidad}`);
}
