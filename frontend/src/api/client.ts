import axios from "axios";
import { encerrarSessao, obterToken } from "../auth/sessao";

/**
 * Cliente HTTP da aplicação. Em produção o nginx repassa /api/* para o
 * backend; em dev o proxy do Vite faz o mesmo.
 */
export const api = axios.create({
  baseURL: "/api",
});

api.interceptors.request.use((config) => {
  const token = obterToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Páginas públicas: um 401 nelas (ex.: senha errada) não deve redirecionar.
const PAGINAS_PUBLICAS = ["/login", "/registro"];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      encerrarSessao();
      if (!PAGINAS_PUBLICAS.includes(window.location.pathname)) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

type ErroApi = { erro?: string; detalhes?: { campo?: string; mensagem?: string }[] };

/** Extrai a mensagem do formato de erro da API ({ erro, detalhes }). */
export function mensagemDeErro(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const erro = (error.response?.data as ErroApi | undefined)?.erro;
    if (erro) return erro;
    if (error.response) return `Erro ${error.response.status}`;
    return "Não foi possível conectar à API";
  }
  return "Erro inesperado";
}

/** Mensagens por campo de um erro 400 de validação (lista vazia se não houver). */
export function detalhesDeErro(error: unknown): string[] {
  if (!axios.isAxiosError(error)) return [];
  const detalhes = (error.response?.data as ErroApi | undefined)?.detalhes ?? [];
  return detalhes.map((d) => d.mensagem).filter((m): m is string => Boolean(m));
}
