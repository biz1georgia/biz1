"use client";

import { useEffect, useState } from "react";
import { HomeIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { usePathname, useRouter } from "@/i18n/navigation";

interface WebsiteHomeButtonProps {
  className?: string;
}

const SCROLL_SHOW_THRESHOLD_PX = 200;

export function WebsiteHomeButton({ className }: WebsiteHomeButtonProps) {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  const router = useRouter();
  const [scrolledDown, setScrolledDown] = useState(false);

  const sitePathMatch = /^\/sites\/([^/]+)/.exec(pathname);
  const siteRootPath = sitePathMatch ? `/sites/${sitePathMatch[1]}` : "/";
  const isOnSiteRoot = pathname === siteRootPath;

  useEffect(() => {
    const updateScroll = () => {
      setScrolledDown(window.scrollY > SCROLL_SHOW_THRESHOLD_PX);
    };
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("hashchange", updateScroll);
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("hashchange", updateScroll);
    };
  }, [pathname]);

  const visible = !isOnSiteRoot || scrolledDown;
  if (!visible) return null;

  const handleClick = () => {
    if (isOnSiteRoot) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (window.location.hash) {
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${window.location.search}`
        );
      }
      return;
    }

    router.push(siteRootPath);
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={handleClick}
      aria-label={t("home")}
      title={t("home")}
      className={className}
    >
      <HomeIcon className="size-4" />
    </Button>
  );
}
