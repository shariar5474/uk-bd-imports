import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/config";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const pathname = request.nextUrl.pathname;

  if (isSupabaseConfigured()) {
    const { url, publishableKey } = getSupabaseEnv();
    const supabase = createServerClient(url, publishableKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (pathname.startsWith("/account") && !user) {
      return NextResponse.redirect(new URL("/login?redirect=/account", request.url));
    }

    if (pathname.startsWith("/wholesale/portal") && !user) {
      return NextResponse.redirect(new URL("/login?redirect=/wholesale/portal", request.url));
    }

    if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
      if (!user) {
        return NextResponse.redirect(new URL("/admin/login", request.url));
      }
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id);
      const isAdmin = (roles || []).some(
        (r) => r.role === "admin" || r.role === "staff"
      );
      if (!isAdmin) {
        return NextResponse.redirect(new URL("/admin/login?error=forbidden", request.url));
      }
    }

    return response;
  }

  // Local preview mode quick cookie presence check (full HMAC + role check runs inside Server Components & API routes)
  const hasPreviewCookie = Boolean(request.cookies.get("ukbd_preview_session")?.value);
  if (pathname.startsWith("/account") && !hasPreviewCookie) {
    return NextResponse.redirect(new URL("/login?redirect=/account", request.url));
  }
  if (pathname.startsWith("/wholesale/portal") && !hasPreviewCookie) {
    return NextResponse.redirect(new URL("/login?redirect=/wholesale/portal", request.url));
  }
  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !hasPreviewCookie) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
