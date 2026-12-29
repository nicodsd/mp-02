"use client";
import { useState, Fragment, useEffect } from "react";
import Image from "next/image";
import { logotipo, URI } from "@/src/lib/const";
import { safeParseJson } from "@/src/lib/safeJson";
import { updateUserCookie } from "@/app/actions";
import { MdChevronLeft } from "react-icons/md";
import {
  TabGroup,
  Tab,
  TabList,
  TabPanels,
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild,
} from "@headlessui/react";
import { MdStorefront } from "react-icons/md";
import {
  HiPencil,
  HiOutlineCurrencyDollar,
  HiOutlineColorSwatch,
  HiOutlineTicket,
  HiOutlineLogout,
  HiMenuAlt2,
  HiX,
  HiOutlineAdjustments,
  HiOutlineClipboardList,
  HiOutlineCreditCard,
  HiOutlineExternalLink,
  HiOutlineShoppingBag,
  HiOutlineChartBar,
} from "react-icons/hi";
import UserPlan from "@/src/components/user-plan/UserPlan";
import { useRouter, useSearchParams } from "next/navigation";
import { logoutUser } from "@/src/utils/logout";
import { motion } from "framer-motion";
import Link from "next/link";
import { useFoodStore } from "@/src/lib/useFoodStore";
import { slugify } from "@/src/utils/slugify";
import { getLocalOrders, fetchOrdersForBusiness, subscribeToOrders } from "@/src/utils/orders";

export default function PanelUser({
  user: initialUser,
  token,
  template,
  children,
}: {
  user: any;
  token: string;
  template: any;
  children: React.ReactNode;
}) {
  const {
    user: storeUser,
    fetchPanelData,
    refreshPanelData,
    updateUserLocal,
  } = useFoodStore();

  const user = storeUser && storeUser.id === initialUser?.id ? { ...initialUser, ...storeUser } : initialUser;

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const router = useRouter();
  const searchParams = useSearchParams();
  const seccion = searchParams.get("seccion");
  const preapprovalId = searchParams.get("preapproval_id");
  const menuSlug = user?.slug || (user?.name ? slugify(user.name) : "");
  const menuUrl = menuSlug ? `/menu-digital/${menuSlug}` : "#";

  // Definición estática del menú para evitar que cambie su referencia
  const menuItems = [
    { key: "negocio", name: "Tu local", icon: <HiPencil size={20} /> },
    { key: "platos", name: "Platos", icon: <HiOutlineClipboardList size={20} /> },
    { key: "comandas", name: "Comandas", icon: <HiOutlineShoppingBag size={20} /> },
    { key: "analiticas", name: "Analíticas", icon: <HiOutlineChartBar size={20} /> },
    { key: "promociones", name: "Promociones", icon: <HiOutlineTicket size={20} /> },
    { key: "configuraciones", name: "Configura tu menú", icon: <HiOutlineAdjustments size={20} /> },
    { key: "paletas", name: "Paletas de colores", icon: <HiOutlineColorSwatch size={20} /> },
    { key: "sucursales", name: "Sucursales", icon: <MdStorefront size={20} /> },
    { key: "plan", name: "Suscripciones", icon: <HiOutlineCreditCard size={20} /> },
  ];

  const canUseComandas = user?.plan === "plus" || user?.plan === "premium";

  useEffect(() => {
    if (!canUseComandas) {
      setPendingOrdersCount(0);
      return;
    }
    const identifiers = {
      userId: String(user?.id || user?.user_id || ""),
      menuId: user?._id ? String(user._id) : undefined,
      businessName: user?.name ? String(user.name) : undefined,
    };
    const computePending = () => {
      const orders = getLocalOrders(identifiers);
      setPendingOrdersCount(orders.filter((o) => o.estado === "pendiente").length);
    };
    computePending();
    void fetchOrdersForBusiness(identifiers).then((synced) => {
      setPendingOrdersCount(synced.filter((o) => o.estado === "pendiente").length);
    });
    return subscribeToOrders(computePending);
  }, [canUseComandas, user?.id, user?.user_id, user?._id, user?.name]);

  // Cargar todos los datos del panel en una sola petición la primera vez que se entra (o si hubo cambios)
  useEffect(() => {
    if (initialUser?.id) {
      fetchPanelData(initialUser, token);
    }
  }, [initialUser?.id, token, fetchPanelData]);

  // CORRECCIÓN 1 Y 2: Movemos la lógica de localStorage adentro del useEffect
  useEffect(() => {
    if (!preapprovalId || !user?.email) return;

    const processSessionAndPayment = async () => {
      const planLocalStorage = localStorage.getItem("plan");

      if (planLocalStorage) {
        try {
          const responseUpdate = await fetch(`${URI}/auth/update-plan`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: user.email,
              plan: planLocalStorage,
              mp_preapproval_id: preapprovalId,
              productsVisibilityPay: planLocalStorage !== "free"
            }),
            credentials: 'include'
          });

          const dataUpdate = await safeParseJson(responseUpdate);
          if (!responseUpdate.ok) {
            setServerMessage("Error BD: " + (dataUpdate?.message || "No se pudo actualizar el plan"));
          } else {
            await updateUserCookie(dataUpdate?.user);
            if (dataUpdate?.user) {
              updateUserLocal(dataUpdate.user);
            }
            await refreshPanelData();
            // CORRECCIÓN 3: Limpiamos el preapproval_id de la URL para evitar bucles al recargar (F5)
            const params = new URLSearchParams(window.location.search);
            params.delete("preapproval_id");
            localStorage.removeItem("plan"); // Limpiamos el storage también
            window.history.replaceState(null, "", `/panel-de-usuario?${params.toString()}`);
          }
        } catch (e: any) {
          console.error(e);
          setServerMessage("Error de conexión al actualizar el plan: " + e.message);
        }
      }
    };

    processSessionAndPayment();
  }, [preapprovalId, user?.email, router, updateUserLocal, refreshPanelData]);

  useEffect(() => {
    const index = menuItems.findIndex(item => item.key === seccion);
    setSelectedIndex(index >= 0 ? index : 0);
  }, [seccion]);

  const handleTabChange = (index: number) => {
    if (index === undefined || !menuItems[index]) return;

    // 1. Actualizamos el estado de manera inmediata (Mejora la respuesta visual instantánea)
    setSelectedIndex(index);

    // 2. Actualizamos la URL en el historial del navegador sin disparar peticiones RSC de Next.js
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      params.set("seccion", menuItems[index].key);
      window.history.replaceState(null, "", `/panel-de-usuario?${params.toString()}`);
    }
  };

  const hadleLogoutUserAction = async (userId: string) => {
    setIsLoggingOut(true);
    try {
      await logoutUser(userId);
    } catch (err) {
      console.error("Error en logout:", err);
    } finally {
      window.location.replace("/");
    }
  };

  const tabClass = (selected: boolean) =>
    `w-full flex items-center gap-3 rounded-lg cursor-pointer py-3.5 px-5 text-sm md:text-md font-bold transition-all outline-none disabled:opacity-40 disabled:pointer-events-none
    ${selected
      ? "text-white bg-black transform scale-[1.02]"
      : "text-gray-500 hover:bg-gray-100 bg-transparent"
    }`;

  const isFeatureBlocked = () => {
    const key = menuItems[selectedIndex]?.key;
    switch (user?.plan) {
      case "free":
        return ["comandas", "analiticas", "promociones", "configuraciones", "paletas", "sucursales"].includes(key);
      case "plus":
        return ["sucursales"].includes(key);
      default:
        return false;
    }
  };

  return (
    <div className="h-screen relative">
      <TabGroup
        manual
        selectedIndex={selectedIndex}
        onChange={handleTabChange}
      >
        <button
          aria-label="Abrir menú del panel de usuario"
          onClick={() => setIsSidebarOpen(true)}
          className="md:hidden fixed top-3 right-3 z-40 bg-background ring-7 ring-background text-gray-800 border-gray-800 border p-4 rounded-full active:scale-90 transition-all"
        >
          <HiMenuAlt2 size={28} />
        </button>
        <Transition show={isSidebarOpen} as={Fragment}>
          <Dialog
            as="div"
            className="relative z-[120] md:hidden"
            onClose={setIsSidebarOpen}
          >
            <TransitionChild
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0"
              enterTo="opacity-100"
              leave="ease-in duration-200"
            >
              <div className="fixed inset-0 bg-gray-400/40 backdrop-blur-sm" />
            </TransitionChild>

            <div className="fixed inset-0 flex z-10 overflow-hidden">
              <TransitionChild
                as={Fragment}
                enter="transition ease-in-out duration-300 transform"
                enterFrom="-translate-x-full"
                enterTo="translate-x-0"
                leave="transition ease-in-out duration-300 transform"
                leaveFrom="translate-x-0"
                leaveTo="-translate-x-full"
              >
                <DialogPanel className="relative flex w-full h-full min-h-screen flex-col bg-background pb-10 shadow-xl overflow-y-auto overscroll-contain">
                  <div className="flex shrink-0 items-start justify-between px-3 py-6">
                    <div className="flex flex-col">
                      <Link
                        href="/mi-menu"
                        className="flex items-center text-sm cursor-pointer font-semibold hover:opacity-80 transition-opacity"
                      >
                        <MdChevronLeft className="text-xl mr-1" />
                        Volver
                      </Link>
                      <div className="flex ml-2 flex-col gap-2 mt-10">
                        <div className="flex items-center gap-5 relative">
                          <Image
                            src={logotipo}
                            alt="Logo"
                            width={70}
                            height={40}
                            priority
                          />
                          <div className="flex items-center justify-end">
                            <Link
                              href={menuUrl}
                              target={menuSlug ? "_blank" : undefined}
                              rel="noopener noreferrer"
                              onClick={(e) => {
                                if (!menuSlug) e.preventDefault();
                              }}
                              className={`flex gap-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold py-1 px-4 w-fit justify-center items-center rounded-lg transition-all active:scale-95 shrink-0 ${!menuSlug ? "opacity-50 pointer-events-none" : ""}`}
                            >
                              <span>Visitar Menú</span>
                              <HiOutlineExternalLink size={15} />
                            </Link>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg text-gray-800 uppercase">
                            {user?.name}
                          </h3>
                          <UserPlan plan={user?.plan} />
                        </div>
                      </div>
                    </div>
                    <button
                      aria-label="Cerrar menú de configuración"
                      onClick={() => setIsSidebarOpen(false)}
                      className="text-gray-400"
                    >
                      <HiX size={24} />
                    </button>
                  </div>

                  <nav className="px-4 flex flex-col justify-between gap-6 flex-1">
                    <div className="flex flex-col gap-2">
                      {menuItems?.map((item, index) => (
                        <button
                          key={item.key}
                          onClick={() => {
                            handleTabChange(index);
                            setIsSidebarOpen(false);
                          }}
                          className={tabClass(selectedIndex === index)}
                        >
                          {item?.icon}
                          <span className="flex-1 text-left">{item?.name}</span>
                          {item.key === "comandas" && pendingOrdersCount > 0 && (
                            <span className="bg-amber-500 text-white text-[11px] font-extrabold px-2 py-0.5 rounded-full">
                              {pendingOrdersCount}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                    <div className="w-full pl-5 pt-2 shrink-0">
                      <button
                        onClick={() => { hadleLogoutUserAction(user.id) }}
                        className="flex items-center active:scale-90 gap-3 text-red-500 active:text-red-900 transition-colors md:hidden font-bold cursor-pointer"
                      >
                        <HiOutlineLogout size={20} /> Cerrar Sesión
                      </button>
                    </div>
                  </nav>
                </DialogPanel>
              </TransitionChild>
            </div>
          </Dialog>
        </Transition>

        <div className="w-full h-screen md:mx-auto sm:px-4 lg:px-8 py-2 relative">
          <div className="flex h-full w-full md:justify-between items-start flex-col md:flex-row gap-4 md:gap-8">
            <aside className="hidden h-full md:block md:w-80 shrink-0 mt-10">
              <div className="">
                <Link
                  href="/mi-menu"
                  className="flex items-center text-sm cursor-pointer font-semibold hover:opacity-80 transition-opacity"
                >
                  <MdChevronLeft className="text-xl mr-1" />
                  Volver
                </Link>
                <div className="flex ml-2 flex-col gap-2 mt-8">
                  <div className="flex items-center gap-10 relative">
                    <Image
                      src={logotipo}
                      alt="Logo"
                      width={70}
                      height={40}
                      priority
                    />
                    <div className="flex items-center justify-end">
                      <Link
                        href={menuUrl}
                        target={menuSlug ? "_blank" : undefined}
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (!menuSlug) e.preventDefault();
                        }}
                        className={`flex gap-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold py-1 px-4 w-fit justify-center items-center rounded-lg transition-all active:scale-95 shrink-0 ${!menuSlug ? "opacity-50 pointer-events-none" : ""}`}
                      >
                        <span>Visitar Menú</span>
                        <HiOutlineExternalLink size={15} />
                      </Link>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg text-gray-800 uppercase">
                      {user?.name}
                    </h3>
                    <UserPlan plan={user?.plan} />
                  </div>
                </div>

                <TabList className="h-auto md:flex flex-col mt-16 gap-y-2">
                  {menuItems.map((item, index) => (
                    <Tab
                      key={item.key}
                      className={({ selected }) =>
                        tabClass(selected)
                      }
                    >
                      {item.icon}
                      <span className="flex-1 text-left">{item.name}</span>
                      {item.key === "comandas" && pendingOrdersCount > 0 && (
                        <span className="bg-amber-500 text-white text-[11px] font-extrabold px-2 py-0.5 rounded-full">
                          {pendingOrdersCount}
                        </span>
                      )}
                    </Tab>
                  ))}
                </TabList>
                <div className="w-full pl-5">
                  <button
                    onClick={() => { hadleLogoutUserAction(user.id) }}
                    className="mt-10 flex items-center active:scale-90 gap-3 text-red-500 active:text-red-900 transition-colors font-bold cursor-pointer"
                  >
                    <HiOutlineLogout size={20} /> Cerrar Sesión
                  </button>
                </div>
              </div>
            </aside>

            <main className="flex-1 w-full relative pb-10 md:pb-0">
              <div className="w-full flex items-center justify-between px-2 md:px-0 pt-2 mb-2">
                <div className="md:hidden">
                  <Link
                    href="/mi-menu"
                    className="flex items-center text-sm cursor-pointer font-semibold hover:opacity-80 transition-opacity"
                  >
                    <MdChevronLeft className="text-xl mr-1" />
                    Volver
                  </Link>
                </div>
              </div>
              <div className={isFeatureBlocked() ? "pointer-events-none opacity-30 transition-all" : "transition-all"}>
                <div className="z-30 invisible md:flex md:min-h-10 md:p-3 rounded-lg items-center justify-end">
                  <Link
                    href={menuUrl}
                    target={menuSlug ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (!menuSlug) e.preventDefault();
                    }}
                    className={`flex gap-1.5 bg-red-600 invisible md:flex hover:bg-red-700 text-white text-xs sm:text-sm font-semibold md:h-fit md:p-2 w-fit justify-center items-center md:aspect-auto md:px-3.5 md:py-2 rounded-lg md:rounded-md transition-all active:scale-95 shrink-0 md:shadow-sm ${!menuSlug ? "opacity-50 pointer-events-none" : ""}`}
                  >
                    <span>Visitar Menú</span>
                    <HiOutlineExternalLink size={20} />
                  </Link>
                </div>
                <TabPanels className="min-h-full w-full overflow-hidden">
                  {children}
                </TabPanels>
              </div>

              {isFeatureBlocked() && (
                <div className="fixed inset-0 flex items-center justify-center z-10 p-4 pointer-events-none">
                  <motion.div initial={{ opacity: 0, scale: 0.5 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: 0.1 }} className="pointer-events-auto backdrop-blur-sm bg-white border border-gray-200 p-6 rounded-2xl shadow-2xl text-center max-w-sm w-full mx-auto animate-in fade-in zoom-in duration-300">
                    <div className="mx-auto w-16 h-16 bg-blue-50 text-amber-500 rounded-full flex items-center justify-center mb-4">
                      <HiOutlineCurrencyDollar size={40} />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-800 mb-2">Función de pago</h3>
                    <p className="text-gray-600 mb-6">Mejora tu plan para acceder a esta y más configuraciones.</p>
                    <button
                      onClick={() => handleTabChange(menuItems.findIndex(m => m.key === 'plan'))}
                      className="w-full btn-god-rays bg-black cursor-pointer text-white py-3 rounded-lg font-bold hover:bg-gray-800 transition-colors shadow-lg hover:shadow-xl active:scale-95"
                    >
                      Ver Planes
                    </button>
                  </motion.div>
                </div>
              )}
            </main>
          </div>
        </div >
      </TabGroup >

      {isLoggingOut && (
        <div className="fixed inset-0 z-100 flex flex-col items-center justify-center bg-white/85 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-12 h-12 rounded-full border-4 border-gray-200 border-t-primary animate-spin mb-4" />
          <p className="text-base font-bold text-gray-800">Cerrando sesión...</p>
        </div>
      )}
    </div >
  );
}