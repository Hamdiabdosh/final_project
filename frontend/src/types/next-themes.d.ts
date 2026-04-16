declare module "next-themes" {
  import * as React from "react"

  export interface ThemeProviderProps {
    children?: React.ReactNode
    attribute?: string
    defaultTheme?: string
    enableSystem?: boolean
    disableTransitionOnChange?: boolean
    [key: string]: any
  }

  export const ThemeProvider: React.ComponentType<ThemeProviderProps>
}

