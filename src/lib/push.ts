import { createClient } from "./supabase/client";

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export type PushState = "on" | "off" | "denied" | "unsupported" | "unconfigured";

export async function getPushState(): Promise<PushState> {
  if (!publicKey) return "unconfigured";
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ? "on" : "off";
}

export async function enablePush(): Promise<PushState> {
  if ((await Notification.requestPermission()) !== "granted") return getPushState();
  await navigator.serviceWorker.register("/sw.js");
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicKey,
  });
  const { endpoint, keys } = subscription.toJSON();
  const { error } = await createClient()
    .from("sake_push_subscriptions")
    .upsert({ endpoint, p256dh: keys!.p256dh, auth: keys!.auth });
  if (error) {
    await subscription.unsubscribe();
    throw error;
  }
  return "on";
}

export async function disablePush(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager?.getSubscription();
  if (!subscription) return;
  await createClient().from("sake_push_subscriptions").delete().eq("endpoint", subscription.endpoint);
  await subscription.unsubscribe();
}
