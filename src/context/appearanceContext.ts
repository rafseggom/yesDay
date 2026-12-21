import { createContext } from 'react'
import { DEFAULT_APPEARANCE } from '@/lib/appearance'
import type { AppearanceSettings } from '@/lib/appearance'

export const AppearanceContext = createContext<AppearanceSettings>(DEFAULT_APPEARANCE)
