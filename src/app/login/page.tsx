import { redirect } from "next/navigation";
import { signIn, auth } from "@/auth";

async function login(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  await signIn("credentials", { email, password, redirect: false });
  redirect("/");
}

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/");

  return (
    <main className="login-page">
      <form className="login-card" action={login}>
        <div className="brand-mark" style={{ margin: "0 auto 18px" }}>SFA</div>
        <h1 style={{ textAlign: "center" }}>S.F.A. System</h1>
        <div className="subtitle" style={{ textAlign: "center" }}>Advanced Internal Management</div>
        <label htmlFor="email">Identyfikator / Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required />
        <label htmlFor="password">Hasło</label>
        <input id="password" name="password" type="password" minLength={8} autoComplete="current-password" required />
        <button className="button" type="submit">Zaloguj do systemu</button>
      </form>
    </main>
  );
}
