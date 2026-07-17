import { createContext, useContext, useState, ReactNode } from "react";

type ActiveCircleContextType = {
  activeCircleId: string | null;
  activeCircleName: string | null;
  setActiveCircle: (id: string | null, name: string | null) => void;
};

const ActiveCircleContext = createContext<ActiveCircleContextType>({
  activeCircleId: null,
  activeCircleName: null,
  setActiveCircle: () => {},
});

export const useActiveCircle = () => useContext(ActiveCircleContext);

export function ActiveCircleProvider({ children }: { children: ReactNode }) {
  const [activeCircleId, setActiveCircleId] = useState<string | null>(null);
  const [activeCircleName, setActiveCircleName] = useState<string | null>(null);

  function setActiveCircle(id: string | null, name: string | null) {
    setActiveCircleId(id);
    setActiveCircleName(name);
  }

  return (
    <ActiveCircleContext.Provider value={{ activeCircleId, activeCircleName, setActiveCircle }}>
      {children}
    </ActiveCircleContext.Provider>
  );
}
