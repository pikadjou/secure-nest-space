import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import siteData from "@/data/site.json";
import { getLaunchUrl, isLaunchMode } from "@/lib/launch";
import logo from "@/assets/logo.png";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === "/";
  const { t } = useLanguage();

  const features = siteData.featureFlags as Record<string, boolean>;

  const navLinks = siteData.navLinks
    .filter((link) => !link.feature || features[link.feature])
    .map((link) => ({
      label: t(link.labelKey),
      href: isHome ? link.href : (link.homeHref || link.href),
      isRoute: link.isRoute || !isHome,
    }));

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <div className="container mx-auto px-6">
        <div className="flex items-center justify-between h-16 lg:h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center">
            <img src={logo} alt="Bailo - Plateforme de confiance pour la location" className="h-10 w-auto" width={120} height={40} />
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-8">
            {navLinks.map((link) =>
              link.isRoute ? (
                <Link
                  key={link.label}
                  to={link.href}
                  className="text-muted-foreground hover:text-foreground transition-colors font-medium"
                >
                  {link.label}
                </Link>
              ) : (
                <a
                  key={link.label}
                  href={link.href}
                  className="text-muted-foreground hover:text-foreground transition-colors font-medium"
                >
                  {link.label}
                </a>
              )
            )}
          </div>

          {/* Desktop CTA */}
          {!isLaunchMode() && (
            <div className="hidden lg:flex items-center gap-4">
              <Button variant="ghost" size="sm" asChild>
                <Link to={getLaunchUrl(siteData.externalUrls.login)}>{t("nav.login")}</Link>
              </Button>
              <Button variant="accent" size="default" asChild>
                <Link to={getLaunchUrl(siteData.externalUrls.signup)}>{t("nav.signup")}</Link>
              </Button>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            className="lg:hidden p-2 text-foreground"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="lg:hidden py-4 border-t border-border animate-fade-in">
            <div className="flex flex-col gap-4">
              {navLinks.map((link) =>
                link.isRoute ? (
                  <Link
                    key={link.label}
                    to={link.href}
                    className="text-muted-foreground hover:text-foreground transition-colors font-medium py-2"
                    onClick={() => setIsOpen(false)}
                  >
                    {link.label}
                  </Link>
                ) : (
                  <a
                    key={link.label}
                    href={link.href}
                    className="text-muted-foreground hover:text-foreground transition-colors font-medium py-2"
                    onClick={() => setIsOpen(false)}
                  >
                    {link.label}
                  </a>
                )
              )}
              {!isLaunchMode() && (
                <div className="flex flex-col gap-2 pt-4 border-t border-border">
                  <Button variant="ghost" className="w-full justify-center" asChild>
                    <Link to={getLaunchUrl(siteData.externalUrls.login)}>{t("nav.login")}</Link>
                  </Button>
                  <Button variant="accent" className="w-full justify-center" asChild>
                    <Link to={getLaunchUrl(siteData.externalUrls.signup)}>{t("nav.signup")}</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
