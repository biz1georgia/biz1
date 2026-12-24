import type { ReactNode } from "react";
import { buildThemeCss, resolveThemeForTemplate } from "../registry";

interface SiteThemeRootProps {
  templateKey: string;
  themeKey: string;
  children: ReactNode;
}

/**
 * Applies one template's theme pack to a public or draft site tree.
 * Tokens stay on this element and never override the platform `:root`.
 */
export function SiteThemeRoot({
  templateKey,
  themeKey,
  children,
}: SiteThemeRootProps) {
  const pack = resolveThemeForTemplate(templateKey, themeKey);
  const scheme = "light" as const;

  return (
    <div
      data-site-template={templateKey}
      data-site-theme={pack.key}
      data-site-scheme={scheme}
      data-button-shape={pack.behavior.buttonShape}
      data-card={pack.behavior.card}
      data-image-frame={pack.behavior.imageFrame}
      data-hover={pack.behavior.hover}
      data-density={pack.behavior.density}
      className="site-theme flex min-h-full flex-1 flex-col bg-background font-sans text-foreground"
    >
      <style>{buildThemeCss(pack, scheme)}</style>
      {children}
    </div>
  );
}
