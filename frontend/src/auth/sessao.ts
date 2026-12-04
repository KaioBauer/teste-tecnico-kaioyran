/** Sessão do usuário guardada no localStorage (token JWT + dados básicos). */

export type Usuario = { id: string; nome: string; email: string };

const TOKEN = "token";
const USUARIO = "usuario";

export function obterToken(): string | null {
  return localStorage.getItem(TOKEN);
}

export function obterUsuario(): Usuario | null {
  try {
    return JSON.parse(localStorage.getItem(USUARIO) ?? "null") as Usuario | null;
  } catch {
    return null;
  }
}

export function salvarSessao(token: string, usuario: Usuario) {
  localStorage.setItem(TOKEN, token);
  localStorage.setItem(USUARIO, JSON.stringify(usuario));
}

export function encerrarSessao() {
  localStorage.removeItem(TOKEN);
  localStorage.removeItem(USUARIO);
}
