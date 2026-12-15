import {send} from "./bridge.js";

// Only the worker keeps the short-lived session key. A restarted plugin
// issues a new key, so always authenticate the ping before pausing anything.
export const nativeHost = "com.winshun.download";
let session, connecting;
const ping = async key => {
  try { return !!key && (await send(key, "ping")).ok; }
  catch { return false; }
};

async function discover() {
  if ((await chrome.storage.local.get("disconnected")).disconnected) return null;
  if (await ping(session)) return session;
  session = null;
  let timer;
  try {
    const reply = await Promise.race([
      chrome.runtime.sendNativeMessage(nativeHost, {op: "connect"}),
      new Promise(resolve => { timer = setTimeout(resolve, 1500); })
    ]);
    if (typeof reply?.key !== "string" || !/^[0-9a-f]{64}$/.test(reply.key)) return null;
    const raw = Uint8Array.from(reply.key.match(/../g), hex => parseInt(hex, 16));
    const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
    if (await ping(key)) session = key;
    return session;
  } catch {
    return null; // host offline or not installed
  } finally {
    clearTimeout(timer);
  }
}

export async function connection() {
  connecting ??= discover().finally(() => { connecting = null; });
  const key = await connecting;
  if (!key || (await chrome.storage.local.get("disconnected")).disconnected) return null;
  return key;
}

export function resetConnection() { session = null; }
