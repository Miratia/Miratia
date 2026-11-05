import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-10 px-4 py-10">
      <h1 className="shine text-center text-6xl">Miratia</h1>
      <LoginForm />
    </main>
  );
}
