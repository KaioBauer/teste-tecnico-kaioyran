import axios from "axios";

/**
 * Cliente HTTP da aplicação. Em produção o nginx repassa /api/* para o
 * backend; em dev o proxy do Vite faz o mesmo.
 */
export const api = axios.create({
  baseURL: "/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

/** Extrai a mensagem do formato de erro da API ({ erro, detalhes }). */
export function mensagemDeErro(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const erro = (error.response?.data as { erro?: string } | undefined)?.erro;
    if (erro) return erro;
    if (error.response) return `Erro ${error.response.status}`;
    return "Não foi possível conectar à API";
  }
  return "Erro inesperado";
}
