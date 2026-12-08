import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getInitials(firstName?: string | null, lastName?: string | null) {
  return [firstName, lastName]
    .filter((name): name is string => Boolean(name?.trim()))
    .map((name) => name.trim().charAt(0).toUpperCase())
    .slice(0, 2)
    .join("") || "ZD";
}
