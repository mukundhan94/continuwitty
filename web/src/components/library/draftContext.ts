import { createContext, useContext } from 'react'

export const DraftContext = createContext<(dirty: boolean) => void>(() => {})
export function useDraftState() { return useContext(DraftContext) }
