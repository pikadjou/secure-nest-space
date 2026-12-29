import { beforeEach, describe, expect, it, vi } from "vitest";

const client = {
  init: vi.fn(),
  register: vi.fn(),
  reset: vi.fn(),
  opt_in_capturing: vi.fn(),
  opt_out_capturing: vi.fn(),
  startSessionRecording: vi.fn(),
  stopSessionRecording: vi.fn(),
};

vi.mock("posthog-js", () => ({ default: client }));

/** Module rechargé à chaque test : son état (client chargé, choix) ne doit pas fuir. */
const loadModule = async () => {
  vi.resetModules();
  return import("@/lib/posthog");
};

describe("posthog", () => {
  beforeEach(() => {
    Object.values(client).forEach((spy) => spy.mockClear());
    localStorage.clear();
    window.history.replaceState({}, "", "/");
  });

  it("reste inerte sans clé de projet", async () => {
    const { syncPosthogConsent } = await loadModule();
    expect(syncPosthogConsent(true, "")).toBeUndefined();
    expect(client.init).not.toHaveBeenCalled();
  });

  it("la clé livrée est vide tant qu'elle n'est pas renseignée, ou a la forme d'une clé de projet", async () => {
    const { POSTHOG_KEY } = await loadModule();
    expect(POSTHOG_KEY === "" || POSTHOG_KEY.startsWith("phc_")).toBe(true);
  });

  it("ne télécharge rien sans accord", async () => {
    const { syncPosthogConsent } = await loadModule();
    expect(syncPosthogConsent(false, "phc_test")).toBeUndefined();
    expect(client.init).not.toHaveBeenCalled();
  });

  it("charge PostHog dès l'accord, en région UE, saisies masquées", async () => {
    const { syncPosthogConsent, POSTHOG_HOST } = await loadModule();
    await syncPosthogConsent(true, "phc_test");
    expect(client.init).toHaveBeenCalledTimes(1);
    const [key, config] = client.init.mock.calls[0];
    expect(key).toBe("phc_test");
    expect(config.api_host).toBe(POSTHOG_HOST);
    expect(config.session_recording.maskAllInputs).toBe(true);
    expect(client.register).toHaveBeenCalledWith({ app: "vitrine", environment: "dev" });
    expect(client.opt_out_capturing).not.toHaveBeenCalled();
  });

  it("retire paramètres et ancre des adresses envoyées", async () => {
    const { syncPosthogConsent } = await loadModule();
    await syncPosthogConsent(true, "phc_test");
    const { before_send } = client.init.mock.calls[0][1];
    const event = {
      properties: { $current_url: "https://bailo.be/blog?utm_source=x#top", $referrer: "https://mail.test/?u=a@b.be", autre: "garde?ceci" },
      $set: { $initial_current_url: "https://bailo.be/?gclid=1" },
    };
    expect(before_send(event)).toBe(event);
    expect(event.properties.$current_url).toBe("https://bailo.be/blog");
    expect(event.properties.$referrer).toBe("https://mail.test/");
    expect(event.properties.autre).toBe("garde?ceci");
    expect(event.$set.$initial_current_url).toBe("https://bailo.be/");
    expect(before_send(null)).toBeNull();
  });

  it("coupe et oublie le visiteur quand l'accord est retiré, reprend sans retélécharger", async () => {
    const { syncPosthogConsent } = await loadModule();
    await syncPosthogConsent(true, "phc_test");
    syncPosthogConsent(false, "phc_test");
    expect(client.stopSessionRecording).toHaveBeenCalled();
    expect(client.opt_out_capturing).toHaveBeenCalled();
    expect(client.reset).toHaveBeenCalled();

    syncPosthogConsent(true, "phc_test");
    expect(client.init).toHaveBeenCalledTimes(1);
    expect(client.opt_in_capturing).toHaveBeenCalled();
  });

  it("coupe aussitôt chargé si l'accord a été retiré pendant le téléchargement", async () => {
    const { syncPosthogConsent } = await loadModule();
    const pending = syncPosthogConsent(true, "phc_test");
    syncPosthogConsent(false, "phc_test");
    await pending;
    expect(client.opt_out_capturing).toHaveBeenCalled();
  });

  it("ne charge rien sur un appareil de l'équipe, et retient l'exclusion", async () => {
    window.history.replaceState({}, "", "/?ph_optout=1");
    const first = await loadModule();
    expect(first.syncPosthogConsent(true, "phc_test")).toBeUndefined();

    window.history.replaceState({}, "", "/");
    const second = await loadModule();
    expect(second.isInternalDevice()).toBe(true);
    expect(second.syncPosthogConsent(true, "phc_test")).toBeUndefined();
    expect(client.init).not.toHaveBeenCalled();

    window.history.replaceState({}, "", "/?ph_optout=0");
    expect(second.isInternalDevice()).toBe(false);
  });
});
