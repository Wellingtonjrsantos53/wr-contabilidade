import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { motion } from "motion/react";
import { AlertCircle, Loader2, LockKeyhole } from "lucide-react";
import { apiPost, ApiError } from "@/lib/api";

interface AdminMe {
  username: string;
}

const DEFAULT_NEXT = "/wr/index.html?admin=1";

// Only same-origin relative paths are allowed as redirect targets.
function safeNext(): string {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : DEFAULT_NEXT;
}

export default function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const login = useMutation({
    mutationFn: () => apiPost<AdminMe>("/auth/login", { username: username.trim(), password }),
    onSuccess: () => window.location.assign(safeNext()),
  });

  const errorMessage = login.error
    ? login.error instanceof ApiError && login.error.status === 429
      ? "Muitas tentativas. Aguarde 15 minutos e tente novamente."
      : login.error instanceof ApiError && login.error.status === 401
        ? "Usuário ou senha inválidos"
        : "Não foi possível conectar. Tente novamente."
    : null;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!login.isPending) login.mutate();
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#092b29] px-4 py-10 font-sans">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -left-32 h-[480px] w-[480px] rounded-full bg-[#e2b75f]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -bottom-48 h-[520px] w-[520px] rounded-full bg-[#103b39] blur-3xl"
      />

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="relative w-full max-w-md rounded-2xl border border-[#e2b75f]/25 bg-[#103b39] p-6 shadow-[0_12px_40px_rgba(0,0,0,0.45)] sm:p-10"
        data-testid="admin-login-card"
      >
        <div className="mb-8 flex items-center gap-4">
          <span
            className="grid h-14 w-14 place-items-center rounded-xl border-2 border-[#e2b75f] bg-[#092b29] font-heading text-xl font-extrabold tracking-tighter text-[#e2b75f]"
            aria-hidden="true"
          >
            WR
          </span>
          <div>
            <p className="text-xs font-semibold tracking-[0.15em] text-[#e2b75f] uppercase">WR Contabilidade</p>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-white" data-testid="admin-login-title">
              Área do administrador
            </h1>
          </div>
        </div>

        <p className="mb-6 text-sm leading-relaxed text-[#b5c9c6]">
          Acesso restrito. Entre com seu usuário e senha para gerenciar o conteúdo do site e os chamados.
        </p>

        <form onSubmit={onSubmit} className="space-y-5" noValidate data-testid="admin-login-form">
          <div className="space-y-2">
            <label htmlFor="admin-username" className="text-xs font-semibold tracking-[0.15em] text-[#e2b75f] uppercase">
              Usuário de acesso
            </label>
            <input
              id="admin-username"
              name="username"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Digite seu usuário"
              className="h-12 w-full rounded-lg border border-[#255350] bg-[#0d2e2c] px-4 text-white transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-[#6f8a86] focus:border-[#e2b75f] focus:ring-1 focus:ring-[#e2b75f]"
              data-testid="admin-login-username-input"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="admin-password" className="text-xs font-semibold tracking-[0.15em] text-[#e2b75f] uppercase">
              Senha de acesso
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Digite sua senha"
              className="h-12 w-full rounded-lg border border-[#255350] bg-[#0d2e2c] px-4 text-white transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-[#6f8a86] focus:border-[#e2b75f] focus:ring-1 focus:ring-[#e2b75f]"
              data-testid="admin-login-password-input"
            />
          </div>

          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-[#7f1d1d] bg-[#2a1215] px-4 py-3 text-sm text-[#fca5a5]"
              data-testid="admin-login-error-message"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {errorMessage}
            </motion.div>
          )}

          <button
            type="submit"
            disabled={login.isPending || !username.trim() || !password}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#e2b75f] font-semibold tracking-wide text-[#092b29] shadow-md shadow-black/20 transition-[background-color,transform,opacity] duration-150 hover:bg-[#cfa34b] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            data-testid="admin-login-submit-button"
          >
            {login.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Validando acesso...
              </>
            ) : (
              <>
                <LockKeyhole className="h-4 w-4" aria-hidden="true" /> Entrar no painel
              </>
            )}
          </button>
        </form>

        <a
          href="/wr/index.html"
          className="mt-8 inline-block text-sm text-[#e2b75f] transition-colors duration-150 hover:text-[#f5d38a]"
          data-testid="admin-login-back-link"
        >
          ← Voltar ao site institucional
        </a>
      </motion.section>
    </main>
  );
}
