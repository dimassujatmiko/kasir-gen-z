"use client";

import * as React from "react";

interface NewOrderContextType {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  selectedCategory: string | null;
  setSelectedCategory: (category: string | null) => void;
}

const NewOrderContext = React.createContext<NewOrderContextType | null>(null);

export function NewOrderProvider({ children }: { children: React.ReactNode }) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<string | null>(null);

  const value = {
    searchTerm,
    setSearchTerm,
    selectedCategory,
    setSelectedCategory,
  };

  return (
    <NewOrderContext.Provider value={value}>
      {children}
    </NewOrderContext.Provider>
  );
}

export const useNewOrder = () => {
  const context = React.useContext(NewOrderContext);
  if (context === null) {
    throw new Error("useNewOrder must be used within a NewOrderProvider");
  }
  return context;
};
