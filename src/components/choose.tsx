"use client";
import type { ComponentProps } from "react";
import Link from "next/link";
import { remember } from "./chrome";
export const ChooseLink = ({ exp, ...p }: ComponentProps<typeof Link> & { exp: "customer" | "student" }) => <Link {...p} onClick={() => remember(exp)} />;
