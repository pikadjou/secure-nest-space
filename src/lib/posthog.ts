import type { PostHog } from "posthog-js";

/**
 * Mesure d'audience du site (PostHog, région UE), même projet que l'application Bailo.
 *
 * Suit la catégorie « analyse » du bandeau cookies (`CookieConsentContext`) :
 *  - sans clé, tout est inerte ;
 *  - sans accord, la bibliothèque n'est même pas téléchargée (import dynamique) : rien n'est
 *    déposé ni envoyé ;
 *  - accord retiré : la mesure s'arrête et l'identifiant du visiteur est oublié ;
 *  - appareil de l'équipe : `?ph_optout=1` (retenu, même clé que l'application) coupe tout,
 *    `?ph_optout=0` revient en arrière.
 *
 * Les champs de saisie sont masqués dans les enregistrements et les adresses partent sans
 * paramètres ni ancre.
 */

/** Clé du projet PostHog (publique par nature : elle part dans le bundle). Vide = désactivé. */
export const POSTHOG_KEY: string = "phc_kGtuDSjrg6zUHN4mHgJ9QzeyRFrkyc5RB7kRa4VpzTHb";
export const POSTHOG_HOST = "https://eu.i.posthog.com";

const INTERNAL_KEY = "ta-analytics-internal";
const OPTOUT_PARAM = "ph_optout";
const URL_KEY = /(url|referrer|pathname|href)$/i;

let client: PostHog | null = null;
let loading: Promise<void> | null = null;
/** Dernier choix connu : il a pu changer pendant le téléchargement. */
let wanted = false;

/** Appareil de l'équipe, exclu de la mesure. */
export const isInternalDevice = (): boolean => {
  try {
    const param = new URLSearchParams(window.location.search).get(OPTOUT_PARAM);
    if (param === "1") localStorage.setItem(INTERNAL_KEY, "1");
    else if (param === "0") localStorage.removeItem(INTERNAL_KEY);
    return localStorage.getItem(INTERNAL_KEY) === "1";
  } catch {
    return false;
  }
};

/** Adresse sans paramètres (campagnes, liens partagés) ni ancre. */
export const sanitizeUrl = (value: string): string => value.split(/[?#]/)[0];

/** Nettoie les adresses d'un événement avant l'envoi. */
export const sanitizeProperties = (props: Record<string, unknown> | undefined): void => {
  if (!props) return;
  for (const key of Object.keys(props)) {
    const value = props[key];
    if (typeof value === "string" && URL_KEY.test(key)) props[key] = sanitizeUrl(value);
  }
};

const stop = () => {
  if (!client) return;
  client.stopSessionRecording();
  client.opt_out_capturing();
  client.reset();
};

const load = (key: string): Promise<void> => {
  loading ??= import("posthog-js")
    .then(({ default: posthog }) => {
      posthog.init(key, {
        api_host: POSTHOG_HOST,
        defaults: "2026-08-30",
        // Pages vues d'un site monopage : à chaque changement d'adresse.
        capture_pageview: "history_change",
        person_profiles: "identified_only",
        persistence: "localStorage",
        enable_recording_console_log: false,
        session_recording: { maskAllInputs: true, recordHeaders: false, recordBody: false },
        before_send: (event) => {
          if (!event) return event;
          sanitizeProperties(event.properties);
          sanitizeProperties(event.$set as Record<string, unknown> | undefined);
          sanitizeProperties(event.$set_once as Record<string, unknown> | undefined);
          return event;
        },
      });
      // Un seul projet PostHog pour la vitrine, l'application et l'API, dev et prod confondus.
      posthog.register({ app: "vitrine", environment: import.meta.env.PROD ? "prod" : "dev" });
      client = posthog;
      if (!wanted) stop();
    })
    .catch(() => {
      // Bloqueur de publicité, hors ligne : la mesure est perdue, le site continue.
      loading = null;
    });
  return loading;
};

/**
 * À appeler à chaque fois que le choix « analyse » est connu ou change. Renvoie la promesse du
 * chargement en cours (utile aux tests), `undefined` quand rien n'est à charger.
 */
export const syncPosthogConsent = (analytics: boolean, key: string = POSTHOG_KEY): Promise<void> | undefined => {
  if (typeof window === "undefined" || !key) return undefined;
  wanted = analytics && !isInternalDevice();
  if (!wanted) {
    stop();
    return undefined;
  }
  if (client) {
    client.opt_in_capturing();
    client.startSessionRecording();
    return undefined;
  }
  return load(key);
};
