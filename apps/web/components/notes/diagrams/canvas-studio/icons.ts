"use client";

// Searchable icon catalogue combining Lucide React and Simple Icons (loaded lazily)
import type React from "react";
import type { LucideProps } from "lucide-react";

export type IconSource = "lucide" | "simple-icons";

export interface IconItem {
  id: string;
  name: string;
  source: IconSource;
  category: string;
  slug?: string;
  hex?: string;
  path?: string;
  icon?: React.ComponentType<LucideProps>;
}

/** Convert PascalCase Lucide icon name (e.g. "ArrowRight", "Building2") to kebab-case for lucide-react/dynamic. */
export function toLucideKebabName(pascalName: string): string {
  return pascalName
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-zA-Z])([0-9])/g, "$1-$2")
    .toLowerCase();
}

function categorizeLucideKey(key: string): string {
  const lk = key.toLowerCase();
  if (
    lk.includes("server") ||
    lk.includes("database") ||
    lk.includes("harddrive") ||
    lk.includes("cpu") ||
    lk.includes("memory")
  ) {
    return "Servers & Data";
  }
  if (
    lk.includes("cloud") ||
    lk.includes("wifi") ||
    lk.includes("globe") ||
    lk.includes("network") ||
    lk.includes("radio")
  ) {
    return "Cloud & Network";
  }
  if (
    lk.includes("phone") ||
    lk.includes("laptop") ||
    lk.includes("monitor") ||
    lk.includes("tablet") ||
    lk.includes("tv")
  ) {
    return "Devices";
  }
  if (
    lk.includes("user") ||
    lk.includes("users") ||
    lk.includes("person") ||
    lk.includes("contact")
  ) {
    return "People";
  }
  if (
    lk.includes("lock") ||
    lk.includes("shield") ||
    lk.includes("key") ||
    lk.includes("security") ||
    lk.includes("eye")
  ) {
    return "Security";
  }
  if (
    lk.includes("chart") ||
    lk.includes("trending") ||
    lk.includes("dollar") ||
    lk.includes("credit") ||
    lk.includes("cart") ||
    lk.includes("briefcase")
  ) {
    return "Business";
  }
  if (
    lk.includes("code") ||
    lk.includes("terminal") ||
    lk.includes("git") ||
    lk.includes("bug") ||
    lk.includes("braces")
  ) {
    return "Development";
  }
  if (
    lk.includes("arrow") ||
    lk.includes("chevron") ||
    lk.includes("navigation") ||
    lk.includes("refresh") ||
    lk.includes("repeat")
  ) {
    return "Arrows & UI";
  }
  return "UI & System";
}

let cachedCatalog: IconItem[] | null = null;
let catalogPromise: Promise<IconItem[]> | null = null;

/** Lazily load and cache the combined Simple Icons + Lucide icon catalog. */
export async function loadIconCatalog(): Promise<IconItem[]> {
  if (cachedCatalog) return cachedCatalog;
  if (catalogPromise) return catalogPromise;

  catalogPromise = Promise.all([import("lucide-react"), import("simple-icons")])
    .then(([LucideIcons, SimpleIcons]) => {
      const lucideRecord = LucideIcons as unknown as Record<string, unknown>;
      const lucideItems: IconItem[] = Object.keys(lucideRecord)
        .filter((key) => {
          return (
            key[0] === key[0]?.toUpperCase() &&
            !key.endsWith("Icon") &&
            key !== "LucideIcon" &&
            key !== "createLucideIcon" &&
            key !== "default" &&
            typeof lucideRecord[key] === "object"
          );
        })
        .map((key) => ({
          id: `lucide:${key}`,
          name: key,
          source: "lucide" as const,
          category: categorizeLucideKey(key),
          slug: key.toLowerCase(),
          icon: lucideRecord[key] as React.ComponentType<LucideProps>,
        }));

      const simpleRecord = SimpleIcons as unknown as Record<string, unknown>;
      const simpleItems: IconItem[] = Object.keys(simpleRecord)
        .filter(
          (key) =>
            key.startsWith("si") && typeof simpleRecord[key] === "object",
        )
        .map((key) => {
          const raw = simpleRecord[key] as {
            title: string;
            slug: string;
            hex: string;
            path: string;
          };

          return {
            id: `si:${key}`,
            name: raw.title || key.replace(/^si/, ""),
            source: "simple-icons" as const,
            category: "Tech & Brands",
            slug: raw.slug || key.toLowerCase(),
            hex: raw.hex,
            path: raw.path,
          };
        });

      cachedCatalog = [...simpleItems, ...lucideItems];
      return cachedCatalog;
    })
    .catch((err) => {
      catalogPromise = null;
      throw err;
    });

  return catalogPromise;
}
