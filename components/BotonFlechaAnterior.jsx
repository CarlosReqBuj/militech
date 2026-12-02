"use client";
import { useRouter } from "next/navigation";

export default function Anterior({ color = "amarillo" }) {
    const router = useRouter();
    const colores = {
        amarillo: "bg-yellow-300 hover:bg-yellow-200 hover:shadow-yellow-300/50",
        rojo: "bg-red-600 hover:bg-red-500 hover:shadow-red-600/50",
    };
    const estilo = colores[color] ?? colores.amarillo;

    return (
        <button
            onClick={() => router.back()}
            aria-label="Volver"
            className={`fixed top-6 left-6 sm:top-10 sm:left-10 z-50 flex h-12 w-12 items-center justify-center rounded-full text-black transition-all duration-200 hover:shadow-lg active:scale-90 ${estilo}`}
        >
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-6 h-6"
            >
                <path d="M19 12H5" />
                <path d="M12 19l-7-7 7-7" />
            </svg>
        </button>
    );
}
