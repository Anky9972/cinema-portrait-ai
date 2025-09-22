// src/hooks/useStoredState.ts
import * as React from 'react';
import { useState, useEffect } from 'react';
import { StorageManager } from '../utils/localStorage';

// Hook for auto-saving state to localStorage
export function useStoredState<T>(
  key: string,
  initialValue: T,
  autoSave: boolean = true
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    return StorageManager.getItem(key, initialValue);
  });

  useEffect(() => {
    if (autoSave) {
      StorageManager.setItem(key, state);
    }
  }, [key, state, autoSave]);

  return [state, setState];
}