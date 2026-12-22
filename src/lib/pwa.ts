"use client";

/** Utilitários do browser para a app instalada (PWA) e notificações push. */

export function eIOS(): boolean {
  const ua = navigator.userAgent;
  // iPadOS identifica-se como Mac; distingue-se pelo ecrã tátil.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

/**
 * iPhone, mas fora do Safari (Chrome, Firefox, Edge, ou o browser interno do Instagram/Facebook/Google).
 * Aí recomendamos o Safari: o Chrome também adiciona ao ecrã principal (iOS 16.4+), mas a app abre no
 * Chrome e as notificações podem ser recusadas.
 */
export function eIOSForaDoSafari(): boolean {
  return eIOS() && /CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram|GSA\//.test(navigator.userAgent);
}

/** A página está aberta como app instalada (ecrã principal). */
export function eApp(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function pushSuportado(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export function chaveVapid(): Uint8Array<ArrayBuffer> {
  const b64 = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
  const padded = (b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export async function registoSW(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  return (await navigator.serviceWorker.getRegistration("/")) ?? navigator.serviceWorker.register("/sw.js", { scope: "/" });
}
