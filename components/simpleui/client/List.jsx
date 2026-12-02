"use client";

import { useState } from "react";

export function List({
    prefix,
    data = [],
    columns = [],
    sort,
    direction = "asc",
    color = "amarillo",
    actions,
    card,
    entidad,
    children,
}) {
    const colores = {
        amarillo: {
            texto: "text-yellow-300",
            borde: "border-yellow-300",
            bordeSuave: "border-yellow-300/30",
            activo: "bg-yellow-300 font-bold text-zinc-950",
            inactivo: "text-zinc-300 hover:bg-zinc-800 hover:text-yellow-300",
            foco: "focus:border-yellow-300 focus:shadow-yellow-300/20",
        },
        rojo: {
            texto: "text-red-500",
            borde: "border-red-600",
            bordeSuave: "border-red-600/30",
            activo: "bg-red-600 font-bold text-black hover:bg-red-500 hover:shadow-lg hover:shadow-red-600/50",
            inactivo: "text-zinc-300 hover:bg-zinc-800 hover:text-red-500",
            foco: "focus:border-red-600 focus:shadow-lg focus:shadow-red-600/50",
        },
    };
    const estilo = colores[color] ?? colores.amarillo;
    const Card = card ?? CardEmpty;

    const [orden, setOrden] = useState({
        columna: sort,
        direccion: direction,
    });

    const [busqueda, setBusqueda] = useState("");

    // Protección si la data aún no llega
    const originalData = data ?? [];

    // Ordenamiento seguro (React Compiler se encarga de memorizarlo)
    const orderedData = [...originalData].sort((a, b) => {
        const valorA = a[orden.columna] ?? "";
        const valorB = b[orden.columna] ?? "";

        let resultado = 0;
        if (typeof valorA === "string" && typeof valorB === "string") {
            resultado = valorA.localeCompare(valorB, undefined, {
                sensitivity: "base",
            });
        } else {
            resultado = valorA > valorB ? 1 : valorA < valorB ? -1 : 0;
        }

        return orden.direccion === "asc" ? resultado : -resultado;
    });

    function ordenar(columna) {
        setOrden((actual) => ({
            columna,
            direccion:
                actual.columna === columna && actual.direccion === "asc"
                    ? "desc"
                    : "asc",
        }));
    }

    if (!data)
        return <p className={`text-center ${estilo.texto}`}>Cargando datos...</p>;

    return (
        <div className="container mx-auto my-2 sm:my-4">
            <div>
                <div className={`w-full ${estilo.texto}`}>{children}</div>

                {/* Buscador y Ordenación */}
                <div className="@container">
                    <div className={`my-4 flex w-full flex-col-reverse items-stretch gap-3 rounded-xl border-2 ${estilo.borde} bg-zinc-900 p-3 sm:px-4 @3xl:flex-row @3xl:items-center @3xl:justify-between`}>
                        <div className={`flex w-full flex-wrap gap-1 rounded-lg border ${estilo.bordeSuave} bg-zinc-950 p-1 sm:gap-2 @3xl:w-fit`}>
                            {columns.map(({ name, label }) => {
                                const activa = orden.columna === name;
                                return (
                                    <div
                                        key={name}
                                        onClick={() => ordenar(name)}
                                        className={`cursor-pointer select-none rounded-md px-2 py-1 text-sm transition duration-200 sm:px-3 sm:text-base ${
                                            activa
                                                ? estilo.activo
                                                : estilo.inactivo
                                        }`}
                                    >
                                        {label}
                                        {activa &&
                                            (orden.direccion === "asc"
                                                ? " ▲"
                                                : " ▼")}
                                    </div>
                                );
                            })}
                        </div>

                        <input
                            type="search"
                            placeholder=" Buscar..."
                            onChange={(e) => {
                                setBusqueda(e.target.value);
                            }}
                            className={`w-full rounded-lg border ${estilo.bordeSuave} bg-zinc-950 px-4 py-2 text-zinc-200 placeholder:text-zinc-500 outline-none transition duration-200 ${estilo.foco} @3xl:w-auto`}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] items-stretch gap-4 sm:gap-6">
                    {orderedData
                        .filter((item) => {
                            if (!busqueda.trim()) return true;
                            const texto = busqueda.toLowerCase();
                            return columns.some(({ name }) =>
                                String(item[name] ?? "")
                                    .toLowerCase()
                                    .includes(texto),
                            );
                        })
                        .map((data) => (
                            <Card
                                key={data.id}
                                prefix={prefix}
                                data={data}
                                actions={actions}
                                color={color}
                                entidad={entidad}
                            />
                        ))}
                </div>
            </div>
        </div>
    );
}

const CardEmpty = ({ color = "amarillo" }) => (
    <div className={`flex h-full flex-col rounded-xl border-2 ${color === "rojo" ? "border-red-600 shadow-red-600/10 hover:shadow-red-600/50" : "border-yellow-300 shadow-yellow-300/10"} bg-zinc-900 p-5 text-zinc-300 shadow-lg`}>
        Coloca aquí el contenido del Card
    </div>
);
