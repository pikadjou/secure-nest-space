import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import siteData from "@/data/site.json";
import { isLaunchMode } from "@/lib/launch";

// Pages de la vitrine.
const SCOPE_MAP: Record<string, string> = {
  // Tutorials
  "tutorials":                    "/tutorials",
  "tutorial-profile":             "/tutorials/profile",
  "tutorial-owner-profile":       "/tutorials/owner-profile",
  "tutorial-tenant-profile":      "/tutorials/tenant-profile",
  "tutorial-estate":              "/tutorials/create-estate",
  "tutorial-create-application":  "/tutorials/create-application",
  "tutorial-validate-application":"/tutorials/validate-application",
  "tutorial-manage-application":  "/tutorials/manage-application",
  "tutorial-reviews":             "/tutorials/reviews",

  // Main pages
  "home":         "/",
  "how-it-works": "/how-it-works",
  "blog":         "/blog",
  "faq":          "/faq",
  "support":      "/support",
  "about":        "/about",
  "pricing":      "/#pricing",
  "features":     "/#features",
  "cgu":          "/terms",
  "privacy":      "/privacy",
};

// Pages de l'application : tant que le lancement n'a pas eu lieu, elles mènent à la page d'annonce.
const APP_SCOPE_MAP: Record<string, string> = siteData.appUrls;

const Redirect = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const scope = params.get("scope") ?? "";

  useEffect(() => {
    const appUrl = APP_SCOPE_MAP[scope];
    if (appUrl && !isLaunchMode()) {
      window.location.replace(appUrl);
      return;
    }
    const target = appUrl ? "/launch" : (SCOPE_MAP[scope] ?? "/");
    navigate(target, { replace: true });
  }, [scope, navigate]);

  return null;
};

export default Redirect;
