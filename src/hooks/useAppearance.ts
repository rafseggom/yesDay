import { useContext } from 'react'
import { AppearanceContext } from '@/context/appearanceContext'

export function useAppearance() {
  return useContext(AppearanceContext)
}
