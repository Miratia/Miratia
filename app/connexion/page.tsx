import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4">
      <h1 className="text-3xl font-semibold">Miratia</h1>
      <LoginForm />
    </main>
  );
}
