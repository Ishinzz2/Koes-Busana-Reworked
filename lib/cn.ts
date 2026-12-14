import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...kelas: ClassValue[]) => twMerge(clsx(kelas));
