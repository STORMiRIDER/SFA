import { auth } from "@/auth";

export default auth((request) => {
  const isLogin = request.nextUrl.pathname === "/login";
  if (!request.auth && !isLogin) {
    return Response.redirect(new URL("/login", request.nextUrl));
  }
});

export const config = {
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico).*)"],
};
