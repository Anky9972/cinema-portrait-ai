// src/hooks/useImageHistory.ts
import { useState, useEffect, useCallback } from 'react';
import { GeneratedImage } from '../types';
import { StorageManager } from '../utils/localStorage';

export function useImageHistory() {
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [loading, setLoading] = useState(true);

  // Load images from storage on mount
  useEffect(() => {
    const loadImages = async () => {
      setLoading(true);
      try {
        const storedImages = StorageManager.getGeneratedImages();
        setImages(storedImages);
      } catch (error) {
        console.error('Error loading image history:', error);
      } finally {
        setLoading(false);
      }
    };

    loadImages();
  }, []);

  // Add new images to history
  const addImages = useCallback((newImages: GeneratedImage[]) => {
    const updatedImages = [...newImages, ...images];
    const limitedImages = updatedImages.slice(0, 100); // Keep only last 100
    
    setImages(limitedImages);
    StorageManager.saveGeneratedImages(limitedImages);
  }, [images]);

  // Remove image from history
  const removeImage = useCallback((imageId: string) => {
    const filteredImages = images.filter(img => img.id !== imageId);
    setImages(filteredImages);
    StorageManager.saveGeneratedImages(filteredImages);
  }, [images]);

  // Clear all history
  const clearHistory = useCallback(() => {
    setImages([]);
    StorageManager.saveGeneratedImages([]);
  }, []);

  // Get images by style
  const getImagesByStyle = useCallback((styleId: string) => {
    return images.filter(img => img.style === styleId);
  }, [images]);

  // Get recent images
  const getRecentImages = useCallback((count: number = 10) => {
    return images.slice(0, count);
  }, [images]);

  return {
    images,
    loading,
    addImages,
    removeImage,
    clearHistory,
    getImagesByStyle,
    getRecentImages,
    count: images.length,
  };
}