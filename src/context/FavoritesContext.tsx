import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

interface FavoritesContextType {
  favorites: string[];
  isFavorite: (toolId: string) => boolean;
  addFavorite: (toolId: string) => Promise<void>;
  removeFavorite: (toolId: string) => Promise<void>;
  toggleFavorite: (toolId: string) => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

export const FavoritesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('toolvault_favorites');
      return saved ? JSON.parse(saved) : ['tool-img-compress', 'tool-qr-generator', 'tool-json-format', 'tool-gpa-calc'];
    } catch {
      return ['tool-img-compress', 'tool-qr-generator', 'tool-json-format', 'tool-gpa-calc'];
    }
  });

  useEffect(() => {
    api.getFavorites().then((data) => {
      if (Array.isArray(data.favorites)) {
        setFavorites(data.favorites);
      }
    });
  }, []);

  const isFavorite = (toolId: string) => favorites.includes(toolId);

  const addFavorite = async (toolId: string) => {
    if (favorites.includes(toolId)) return;
    const next = [...favorites, toolId];
    setFavorites(next);
    await api.addFavorite(toolId);
  };

  const removeFavorite = async (toolId: string) => {
    const next = favorites.filter((id) => id !== toolId);
    setFavorites(next);
    await api.removeFavorite(toolId);
  };

  const toggleFavorite = async (toolId: string) => {
    if (favorites.includes(toolId)) {
      await removeFavorite(toolId);
    } else {
      await addFavorite(toolId);
    }
  };

  return (
    <FavoritesContext.Provider value={{ favorites, isFavorite, addFavorite, removeFavorite, toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error('useFavorites must be used within FavoritesProvider');
  return context;
};
