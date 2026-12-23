"use client";
import { createContext, useContext, useMemo } from "react";
import { getT, type Locale } from "./index";
const Ctx = createContext<Locale>("fr");
export const LocaleProvider = ({ locale, children }: { locale: Locale; children: React.ReactNode }) => <Ctx.Provider value={locale}>{children}</Ctx.Provider>;
export const useLocale = () => useContext(Ctx);
export function useT() { const l = useLocale(); return useMemo(() => getT(l), [l]); }
