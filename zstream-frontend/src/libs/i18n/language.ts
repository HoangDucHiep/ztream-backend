'use server'

import { cookies } from 'next/headers'
import { COOKIE_NAME, defaultLanguage, Language } from './config'

export async function getCurrentLanguage(): Promise<Language> {
	const cookiesStore = await cookies()

	const language = cookiesStore.get(COOKIE_NAME)?.value ?? defaultLanguage

	return language as Language
}

export async function setLanguage(language: Language) {
	const cookiesStore = await cookies()

	return cookiesStore.set(COOKIE_NAME, language)
}
