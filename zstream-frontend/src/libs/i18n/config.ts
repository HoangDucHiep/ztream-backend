export const COOKIE_NAME = 'language'
export const languages = ['en', 'vi'] as const
export const defaultLanguage = 'en'

export type Language = (typeof languages)[number]
