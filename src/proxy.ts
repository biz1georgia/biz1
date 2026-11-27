import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing, type AppLocale } from "./i18n/routing";
import {
  DRAFT_PREVIEW_COOKIE,
  DRAFT_SUBDOMAIN_SUFFIX,
  RESERVED_SLUGS,
} from "./modules/websites/constants";

const intlMiddleware = createMiddleware(routing);

function extractSubdomain(hostHeader: string | null): string | null {
  if (!hostHeader) return null;
  const hostname = hostHeader.split(":")[0].toLowerCase().trim();
  if (!hostname || hostname === "localhost" || hostname === "127.0.0.1") {
    return null;
  }

  if (hostname.endsWith(".localhost")) {
    const sub = hostname.slice(0, -".localhost".length);
    return sub && !sub.includes(".") ? sub : null;
  }

  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN?.toLowerCase().trim();
  if (rootDomain && hostname.endsWith(`.${rootDomain}`)) {
    const sub = hostname.slice(0, -`.${rootDomain}`.length);
    return sub && !sub.includes(".") ? sub : null;
  }

  return null;
}

function parseLocaleFromPath(pathname: string): {
  locale: AppLocale;
  restPath: string;
} {
  for (const locale of routing.locales) {
    if (pathname === `/${locale}`) {
      return { locale, restPath: "" };
    }
    if (pathname.startsWith(`/${locale}/`)) {
      return { locale, restPath: pathname.slice(locale.length + 1) };
    }
  }

  return {
    locale: routing.defaultLocale,
    restPath: pathname === "/" ? "" : pathname,
  };
}

export default function proxy(request: NextRequest) {
  const subdomain = extractSubdomain(request.headers.get("host"));

  if (subdomain && !RESERVED_SLUGS.has(subdomain)) {
    const previewToken = request.nextUrl.searchParams.get("preview");
    if (previewToken && subdomain.endsWith(DRAFT_SUBDOMAIN_SUFFIX)) {
      const cleanUrl = request.nextUrl.clone();
      cleanUrl.searchParams.delete("preview");
      const response = NextResponse.redirect(cleanUrl, 302);
      response.cookies.set(DRAFT_PREVIEW_COOKIE, previewToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 30 * 60,
      });
      return response;
    }

    const { pathname } = request.nextUrl;

    if (!pathname.startsWith("/s/") && !/^\/(ka|en|ru)\/s\//.test(pathname)) {
      const { locale, restPath } = parseLocaleFromPath(pathname);
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname = `/${locale}/s/${subdomain}${restPath}`;

      const requestHeaders = new Headers(request.headers);
      requestHeaders.set("x-next-intl-locale", locale);

      return NextResponse.rewrite(rewriteUrl, {
        request: { headers: requestHeaders },
      });
    }
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
