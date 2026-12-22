import type { MetadataRoute } from "next";

/** Permite instalar o site como app (Android: "Instalar app"; iPhone: "Adicionar ao ecrã principal"). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Unidos de Avidos",
    short_name: "Unidos Avidos",
    description: "Associação Unidos de Avidos — Marchas Antoninas, aluguer de roupas, agenda e galeria.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#00923f",
    lang: "pt-PT",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
