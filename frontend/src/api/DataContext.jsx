import { createContext, useCallback, useContext, useMemo, useState } from 'react'

// `version` increments whenever the client's data changes (upload / revert / settings),
// which makes every useApi() hook refetch automatically.
const DataContext = createContext({ version: 0, bump: () => {} })

export function DataProvider({ children }) {
  const [version, setVersion] = useState(0)
  const bump = useCallback(() => setVersion((v) => v + 1), [])
  const value = useMemo(() => ({ version, bump }), [version, bump])
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export const useData = () => useContext(DataContext)
