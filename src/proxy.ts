import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing, type AppLocale } from "./i18n/routing";
import {
  DRAFT_PREVIEW_COOKIE,
  DRAFT_SUBDOMAIN_SUFFIX,
} from "./modules/websites/constants";
import {
  getRootProtocol,
  getWwwRedirectHost,
  parseHost,
} from "./modules/auth/host";

const intlMiddleware = createMiddleware(routing);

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
  const host = request.headers.get("host");
  const rootHost = process.env.NEXT_PUBLIC_ROOT_DOMAIN;
  const isDevelopment = process.env.NODE_ENV === "development";
  const wwwRedirectHost = getWwwRedirectHost(
    host,
    rootHost,
    isDevelopment
  );

  if (wwwRedirectHost) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.host = wwwRedirectHost;
    return NextResponse.redirect(redirectUrl, 308);
  }

  if (
    request.nextUrl.pathname === "/api/auth" ||
    request.nextUrl.pathname.startsWith("/api/auth/")
  ) {
    return NextResponse.next();
  }

  const parsedHost = parseHost(
    host,
    rootHost,
    isDevelopment
  );
  const subdomain =
    parsedHost?.type === "business" ? parsedHost.slug : null;

  if (subdomain) {
    const previewToken = request.nextUrl.searchParams.get("preview");
    if (previewToken && subdomain.endsWith(DRAFT_SUBDOMAIN_SUFFIX)) {
      const cleanUrl = request.nextUrl.clone();
      cleanUrl.searchParams.delete("preview");
      const response = NextResponse.redirect(cleanUrl, 302);
      response.cookies.set(DRAFT_PREVIEW_COOKIE, previewToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: getRootProtocol(rootHost, isDevelopment) === "https",
        path: "/",
        maxAge: 30 * 60,
      });
      return response;
    }

    const { pathname } = request.nextUrl;

    if (!pathname.startsWith("/sites/") && !/^\/(ka|en|ru)\/sites\//.test(pathname)) {
      const { locale, restPath } = parseLocaleFromPath(pathname);
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname = `/${locale}/sites/${subdomain}${restPath}`;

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
  matcher: [
    "/api/auth/:path*",
    "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
  ],
};
