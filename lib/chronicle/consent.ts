/**
 * Consent for the Ashen Realm's graphic content. It's kept for the browser
 * session only, so every new visit starts in the light and asks again; it is
 * never written into the save.
 */

const KEY = "chronicle-ashen-consent";
/** fired on window when consent is given, so every gate on the page opens together */
export const CONSENT_EVENT = "chronicle-ashen-consent";

export function hasAshenConsent() {
  try {
    return sessionStorage.getItem(KEY) === "yes";
  } catch {
    return false;
  }
}

export function giveAshenConsent() {
  try {
    sessionStorage.setItem(KEY, "yes");
  } catch {
    // private mode: they'll simply be asked again
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}
