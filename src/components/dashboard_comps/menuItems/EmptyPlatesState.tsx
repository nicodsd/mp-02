"use client";

import { HiOutlinePlus, HiOutlineSearch, HiOutlineArchive } from "react-icons/hi";
import { MdRestaurantMenu } from "react-icons/md";

type EmptyPlatesStateProps = {
    type: "empty" | "search" | "archived";
    searchQuery?: string;
    onAddPlate?: () => void;
    onClearSearch?: () => void;
};

export default function EmptyPlatesState({
    type,
    searchQuery,
    onAddPlate,
    onClearSearch,
}: EmptyPlatesStateProps) {
    if (type === "search") {
        return (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                <div className="w-14 h-14 rounded-full bg-zinc-100 flex items-center justify-center mb-4 text-zinc-400">
                    <HiOutlineSearch size={26} />
                </div>
                <h3 className="text-base font-semibold text-zinc-800">
                    No encontramos resultados
                </h3>
                <p className="text-sm text-zinc-500 mt-1 max-w-xs">
                    No hay platos que coincidan con{" "}
                    <span className="font-medium text-zinc-700">"{searchQuery}"</span>.
                </p>
                {onClearSearch && (
                    <button
                        onClick={onClearSearch}
                        className="mt-5 px-4 py-2 text-sm font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors cursor-pointer"
                    >
                        Limpiar búsqueda
                    </button>
                )}
            </div>
        );
    }

    if (type === "archived") {
        return (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                <div className="w-14 h-14 rounded-full bg-zinc-100 flex items-center justify-center mb-4 text-zinc-400">
                    <HiOutlineArchive size={26} />
                </div>
                <h3 className="text-base font-semibold text-zinc-800">
                    No hay platos archivados
                </h3>
                <p className="text-sm text-zinc-500 mt-1 max-w-xs">
                    Los platos que pauses o desactives aparecerán en esta sección.
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="flex items-center justify-center mb-4 text-orange-500/30">
                <MdRestaurantMenu size={45} />
            </div>
            <h3 className="text-lg font-semibold text-zinc-900">
                Todavía no cargaste platos
            </h3>
            <p className="text-sm text-zinc-500 mt-1.5 max-w-sm">
                Creá tu primer plato con nombre, precio y foto para que tu menú empiece a tomar forma.
            </p>
            {(
                <button
                    onClick={onAddPlate}
                    className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 rounded-lg transition-colors cursor-pointer shadow-xs"
                >
                    <HiOutlinePlus size={18} />
                    Agregar primer plato
                </button>
            )}
        </div>
    );
}