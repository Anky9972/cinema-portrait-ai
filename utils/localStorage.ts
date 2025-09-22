// src/utils/localStorage.ts
import { GeneratedImage, StylePreset, GenerationSettings } from '../types';

// Storage keys
export const STORAGE_KEYS = {
  GENERATED_IMAGES: 'cinema_portrait_generated_images',
  USER_PREFERENCES: 'cinema_portrait_user_preferences',
  SELECTED_STYLES: 'cinema_portrait_selected_styles',
  GENERATION_SETTINGS: 'cinema_portrait_generation_settings',
  MODEL_SETTINGS: 'cinema_portrait_model_settings',
  FAVORITE_STYLES: 'cinema_portrait_favorite_styles',
  RECENT_PROMPTS: 'cinema_portrait_recent_prompts',
  APP_THEME: 'cinema_portrait_theme',
} as const;

// Types for localStorage data
export interface UserPreferences {
  selectedProvider: string;
  selectedModel: string;
  defaultResolution: string;
  autoSave: boolean;
  showTutorial: boolean;
  darkMode: boolean;
  language: string;
}

export interface ModelSettings {
  ollamaUrl: string;
  geminiApiKey?: string;
  openaiApiKey?: string;
  defaultTemperature: number;
  defaultTopP: number;
}

// Default values
export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  selectedProvider: 'ollama',
  selectedModel: 'llava:13b',
  defaultResolution: '1024x1024',
  autoSave: true,
  showTutorial: true,
  darkMode: true,
  language: 'en',
};

export const DEFAULT_GENERATION_SETTINGS: GenerationSettings = {
  background: 'preserve',
  resolution: '1024x1024',
  batchMode: false,
  qualityEnhancement: true,
  styleIntensity: 75,
  customPrompt: '',
};

export const DEFAULT_MODEL_SETTINGS: ModelSettings = {
  ollamaUrl: 'http://localhost:11434',
  defaultTemperature: 0.7,
  defaultTopP: 0.9,
};

// Storage utility class
export class StorageManager {
  // Generic storage methods
  static setItem<T>(key: string, value: T): boolean {
    try {
      const serializedValue = JSON.stringify(value);
      localStorage.setItem(key, serializedValue);
      return true;
    } catch (error) {
      console.error(`Error saving to localStorage (${key}):`, error);
      return false;
    }
  }

  static getItem<T>(key: string, defaultValue: T): T {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.error(`Error reading from localStorage (${key}):`, error);
      return defaultValue;
    }
  }

  static removeItem(key: string): boolean {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`Error removing from localStorage (${key}):`, error);
      return false;
    }
  }

  static clear(): boolean {
    try {
      localStorage.clear();
      return true;
    } catch (error) {
      console.error('Error clearing localStorage:', error);
      return false;
    }
  }

  // Specific storage methods
  static saveGeneratedImages(images: GeneratedImage[]): boolean {
    return this.setItem(STORAGE_KEYS.GENERATED_IMAGES, images);
  }

  static getGeneratedImages(): GeneratedImage[] {
    return this.getItem<GeneratedImage[]>(STORAGE_KEYS.GENERATED_IMAGES, []);
  }

  static addGeneratedImage(image: GeneratedImage): boolean {
    const existingImages = this.getGeneratedImages();
    const updatedImages = [image, ...existingImages].slice(0, 100); // Keep only last 100
    return this.saveGeneratedImages(updatedImages);
  }

  static removeGeneratedImage(imageId: string): boolean {
    const existingImages = this.getGeneratedImages();
    const filteredImages = existingImages.filter(img => img.id !== imageId);
    return this.saveGeneratedImages(filteredImages);
  }

  static saveUserPreferences(preferences: UserPreferences): boolean {
    return this.setItem(STORAGE_KEYS.USER_PREFERENCES, preferences);
  }

  static getUserPreferences(): UserPreferences {
    return this.getItem<UserPreferences>(STORAGE_KEYS.USER_PREFERENCES, DEFAULT_USER_PREFERENCES);
  }

  static saveSelectedStyles(styles: StylePreset[]): boolean {
    return this.setItem(STORAGE_KEYS.SELECTED_STYLES, styles);
  }

  static getSelectedStyles(): StylePreset[] {
    return this.getItem<StylePreset[]>(STORAGE_KEYS.SELECTED_STYLES, []);
  }

  static saveGenerationSettings(settings: GenerationSettings): boolean {
    return this.setItem(STORAGE_KEYS.GENERATION_SETTINGS, settings);
  }

  static getGenerationSettings(): GenerationSettings {
    return this.getItem<GenerationSettings>(STORAGE_KEYS.GENERATION_SETTINGS, DEFAULT_GENERATION_SETTINGS);
  }

  static saveModelSettings(settings: ModelSettings): boolean {
    return this.setItem(STORAGE_KEYS.MODEL_SETTINGS, settings);
  }

  static getModelSettings(): ModelSettings {
    return this.getItem<ModelSettings>(STORAGE_KEYS.MODEL_SETTINGS, DEFAULT_MODEL_SETTINGS);
  }

  static saveFavoriteStyles(styleIds: string[]): boolean {
    return this.setItem(STORAGE_KEYS.FAVORITE_STYLES, styleIds);
  }

  static getFavoriteStyles(): string[] {
    return this.getItem<string[]>(STORAGE_KEYS.FAVORITE_STYLES, []);
  }

  static addFavoriteStyle(styleId: string): boolean {
    const favorites = this.getFavoriteStyles();
    if (!favorites.includes(styleId)) {
      const updatedFavorites = [...favorites, styleId];
      return this.saveFavoriteStyles(updatedFavorites);
    }
    return true;
  }

  static removeFavoriteStyle(styleId: string): boolean {
    const favorites = this.getFavoriteStyles();
    const updatedFavorites = favorites.filter(id => id !== styleId);
    return this.saveFavoriteStyles(updatedFavorites);
  }

  static saveRecentPrompts(prompts: string[]): boolean {
    return this.setItem(STORAGE_KEYS.RECENT_PROMPTS, prompts);
  }

  static getRecentPrompts(): string[] {
    return this.getItem<string[]>(STORAGE_KEYS.RECENT_PROMPTS, []);
  }

  static addRecentPrompt(prompt: string): boolean {
    const recent = this.getRecentPrompts();
    const filteredRecent = recent.filter(p => p !== prompt);
    const updatedRecent = [prompt, ...filteredRecent].slice(0, 10); // Keep only last 10
    return this.saveRecentPrompts(updatedRecent);
  }

  // Export/Import functionality
  static exportData(): string {
    const data = {
      generatedImages: this.getGeneratedImages(),
      userPreferences: this.getUserPreferences(),
      selectedStyles: this.getSelectedStyles(),
      generationSettings: this.getGenerationSettings(),
      modelSettings: this.getModelSettings(),
      favoriteStyles: this.getFavoriteStyles(),
      recentPrompts: this.getRecentPrompts(),
      exportDate: new Date().toISOString(),
    };
    return JSON.stringify(data, null, 2);
  }

  static importData(jsonString: string): boolean {
    try {
      const data = JSON.parse(jsonString);
      
      if (data.generatedImages) this.saveGeneratedImages(data.generatedImages);
      if (data.userPreferences) this.saveUserPreferences(data.userPreferences);
      if (data.selectedStyles) this.saveSelectedStyles(data.selectedStyles);
      if (data.generationSettings) this.saveGenerationSettings(data.generationSettings);
      if (data.modelSettings) this.saveModelSettings(data.modelSettings);
      if (data.favoriteStyles) this.saveFavoriteStyles(data.favoriteStyles);
      if (data.recentPrompts) this.saveRecentPrompts(data.recentPrompts);

      return true;
    } catch (error) {
      console.error('Error importing data:', error);
      return false;
    }
  }

  // Storage size management
  static getStorageUsage(): { used: number; available: number; percentage: number } {
    try {
      let used = 0;
      for (let key in localStorage) {
        if (localStorage.hasOwnProperty(key)) {
          used += localStorage[key].length + key.length;
        }
      }
      
      const available = 5 * 1024 * 1024; // ~5MB typical limit
      const percentage = (used / available) * 100;
      
      return { used, available, percentage };
    } catch (error) {
      return { used: 0, available: 0, percentage: 0 };
    }
  }

  static cleanupOldImages(maxAge: number = 30): number {
    const images = this.getGeneratedImages();
    const cutoffDate = Date.now() - (maxAge * 24 * 60 * 60 * 1000);
    const recentImages = images.filter(img => img.timestamp > cutoffDate);
    
    if (recentImages.length !== images.length) {
      this.saveGeneratedImages(recentImages);
      return images.length - recentImages.length;
    }
    
    return 0;
  }
}