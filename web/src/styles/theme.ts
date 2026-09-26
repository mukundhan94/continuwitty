export type ThemeMode = 'light' | 'dark'

export interface ThemeColors {
  bgSoft: string
  bgStrong: string
  bgGlowPrimary: string
  bgGlowSecondary: string
  ink: string
  inkMuted: string
  onAccent: string
  accent: string
  accentAlt: string
  card: string
  line: string
  success: string
  error: string
  surfaceGlass: string
  surfaceGlassBorder: string
  surfaceRaised: string
  surfaceRaisedBorder: string
  surfaceMute: string
  inputBg: string
  noticeBg: string
  noticeBorder: string
  bubbleUserStart: string
  bubbleUserEnd: string
  bubbleAssistantStart: string
  bubbleAssistantEnd: string
  markdownCodeBg: string
  markdownBlockquoteBorder: string
  markdownBlockquoteBg: string
  markdownTableBorder: string
  markdownTableHeaderBg: string
  modalBackdrop: string
  modalBorder: string
  scrollbarTrack: string
  scrollbarThumb: string
  scrollbarThumbHover: string
  sessionActiveBg: string
  sessionActiveBorder: string
  sessionActiveShadow: string
}

export const fontTokens = {
  display: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  body: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
} as const

export const radiusTokens = {
  md: '8px',
  lg: '12px',
  xl: '16px',
} as const

type ShadowTokens = {
  panel: string
  nav: string
  card: string
  modal: string
}

const lightShadowTokens: ShadowTokens = {
  panel: '0 2px 8px rgba(25, 36, 30, 0.04)',
  nav: 'none', card: '0 8px 24px rgba(25, 36, 30, 0.06)', modal: '0 24px 72px rgba(25, 36, 30, 0.18)',
}
const darkShadowTokens: ShadowTokens = {
  panel: '0 2px 8px rgba(0, 0, 0, 0.12)',
  nav: 'none', card: '0 8px 24px rgba(0, 0, 0, 0.16)', modal: '0 24px 72px rgba(0, 0, 0, 0.4)',
}

const lightColors: ThemeColors = {
  bgSoft: '#f6f7f5',
  bgStrong: '#f6f7f5',
  bgGlowPrimary: 'transparent',
  bgGlowSecondary: 'transparent',
  ink: '#202a25',
  inkMuted: '#5c6760',
  onAccent: '#ffffff',
  accent: '#286653',
  accentAlt: '#286653',
  card: '#ffffff',
  line: '#dce2dd',
  success: '#286653',
  error: '#b33434',
  surfaceGlass: '#ffffff',
  surfaceGlassBorder: '#dce2dd',
  surfaceRaised: '#ffffff',
  surfaceRaisedBorder: '#dce2dd',
  surfaceMute: '#eef1ed',
  inputBg: '#ffffff',
  noticeBg: 'rgba(15, 118, 110, 0.12)',
  noticeBorder: 'rgba(15, 118, 110, 0.34)',
  bubbleUserStart: '#7ed8cc',
  bubbleUserEnd: '#62c7bb',
  bubbleAssistantStart: '#d6ebfb',
  bubbleAssistantEnd: '#b8d9f5',
  markdownCodeBg: 'rgba(12, 74, 110, 0.09)',
  markdownBlockquoteBorder: 'rgba(15, 118, 110, 0.34)',
  markdownBlockquoteBg: 'rgba(45, 212, 191, 0.1)',
  markdownTableBorder: 'rgba(15, 118, 110, 0.22)',
  markdownTableHeaderBg: 'rgba(45, 212, 191, 0.14)',
  modalBackdrop: 'rgba(3, 18, 26, 0.5)',
  modalBorder: 'rgba(15, 118, 110, 0.24)',
  scrollbarTrack: 'rgba(146, 191, 185, 0.36)',
  scrollbarThumb: 'rgba(15, 118, 110, 0.52)',
  scrollbarThumbHover: 'rgba(12, 74, 110, 0.68)',
  sessionActiveBg: '#e7f0e9',
  sessionActiveBorder: '#286653',
  sessionActiveShadow: 'rgba(40, 102, 83, 0.12)',
}

const darkColors: ThemeColors = {
  bgSoft: '#171c19',
  bgStrong: '#171c19',
  bgGlowPrimary: 'transparent',
  bgGlowSecondary: 'transparent',
  ink: '#edf1ed',
  inkMuted: '#a5b2a9',
  onAccent: '#14231c',
  accent: '#9cd6bc',
  accentAlt: '#9cd6bc',
  card: '#202722',
  line: '#374139',
  success: '#9cd6bc',
  error: '#ffaaa3',
  surfaceGlass: '#202722',
  surfaceGlassBorder: '#374139',
  surfaceRaised: '#252e28',
  surfaceRaisedBorder: '#374139',
  surfaceMute: '#29332c',
  inputBg: '#1b221d',
  noticeBg: 'rgba(45, 212, 191, 0.2)',
  noticeBorder: 'rgba(99, 226, 209, 0.44)',
  bubbleUserStart: 'rgba(45, 212, 191, 0.3)',
  bubbleUserEnd: 'rgba(20, 184, 166, 0.42)',
  bubbleAssistantStart: 'rgba(15, 82, 112, 0.54)',
  bubbleAssistantEnd: 'rgba(14, 116, 144, 0.42)',
  markdownCodeBg: 'rgba(204, 251, 241, 0.18)',
  markdownBlockquoteBorder: 'rgba(99, 226, 209, 0.5)',
  markdownBlockquoteBg: 'rgba(99, 226, 209, 0.12)',
  markdownTableBorder: 'rgba(99, 226, 209, 0.26)',
  markdownTableHeaderBg: 'rgba(99, 226, 209, 0.18)',
  modalBackdrop: 'rgba(1, 7, 13, 0.86)',
  modalBorder: 'rgba(99, 226, 209, 0.36)',
  scrollbarTrack: 'rgba(12, 49, 67, 0.84)',
  scrollbarThumb: 'rgba(99, 226, 209, 0.62)',
  scrollbarThumbHover: 'rgba(167, 244, 231, 0.86)',
  sessionActiveBg: '#2b3f33',
  sessionActiveBorder: '#9cd6bc',
  sessionActiveShadow: 'rgba(156, 214, 188, 0.12)',
}

export interface ThemeDefinition {
  colors: ThemeColors
  fonts: typeof fontTokens
  radius: typeof radiusTokens
  shadows: ShadowTokens
}

export const lightTheme: ThemeDefinition = {
  colors: lightColors,
  fonts: fontTokens,
  radius: radiusTokens,
  shadows: lightShadowTokens,
}

export const darkTheme: ThemeDefinition = {
  colors: darkColors,
  fonts: fontTokens,
  radius: radiusTokens,
  shadows: darkShadowTokens,
}

export const appThemes: Record<ThemeMode, ThemeDefinition> = {
  light: lightTheme,
  dark: darkTheme,
}

export type AppTheme = ThemeDefinition
