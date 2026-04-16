import { useLocation, useNavigate, useParams as useReactRouterParams, Navigate } from "react-router-dom"

export function useRouter() {
  const navigate = useNavigate()

  return {
    push: (href: string) => navigate(href),
    replace: (href: string) => navigate(href, { replace: true }),
    back: () => navigate(-1),
    forward: () => navigate(1),
    refresh: () => window.location.reload(),
  }
}

export function usePathname() {
  const location = useLocation()
  return location.pathname
}

export function useParams<T extends Record<string, string | undefined> = Record<string, string | undefined>>() {
  return useReactRouterParams() as T
}

export function redirect(path: string) {
  return Navigate({ to: path, replace: true })
}