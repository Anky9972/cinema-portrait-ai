// components/ResultsStep.tsx - Enhanced version with better UX and functionality
import React, { useState, useEffect } from 'react';
import type { GeneratedImage } from '../types';
import { 
  Download, 
  Share2, 
  Eye, 
  RefreshCw, 
  CheckCircle, 
  AlertTriangle, 
  Save, 
  Copy,
  Heart,
  Star,
  ZoomIn,
  Edit3,
  Filter,
  Grid3X3,
  List,
  SortAsc,
  SortDesc,
  Clock,
  Palette,
  Info,
  ExternalLink,
  BookOpen,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Settings,
  MoreHorizontal,
  ImageIcon,
  Sparkles
} from 'lucide-react';
import ImageComparison from './ImageComparison';
import TroubleshootingGuide from './TroubleshootingGuide';

interface ResultsStepProps {
  images: GeneratedImage[];
  originalImage: string;
  onStartOver: () => void;
  onSaveToHistory?: (images: GeneratedImage[]) => void;
  onRegenerateImage?: (image: GeneratedImage) => void;
}

type ViewMode = 'grid' | 'list';
type SortBy = 'newest' | 'oldest' | 'model' | 'success';
type FilterBy = 'all' | 'successful' | 'failed';

const ResultsStep: React.FC<ResultsStepProps> = ({ 
  images, 
  originalImage, 
  onStartOver, 
  onSaveToHistory,
  onRegenerateImage 
}) => {
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
  const [showComparison, setShowComparison] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sortBy, setSortBy] = useState<SortBy>('newest');
  const [filterBy, setFilterBy] = useState<FilterBy>('all');
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [showPrompt, setShowPrompt] = useState<string | null>(null);
  const [copiedStates, setCopiedStates] = useState<{ [key: string]: boolean }>({});
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showImageModal, setShowImageModal] = useState(false);

  // Separate successful and failed images
  const successfulImages = images.filter(img => img.src && !img.error && img.src !== '');
  const failedImages = images.filter(img => img.error || !img.src || img.src === '');

  // Filter and sort images
  const getFilteredImages = () => {
    let filtered = [];
    switch (filterBy) {
      case 'successful':
        filtered = successfulImages;
        break;
      case 'failed':
        filtered = failedImages;
        break;
      default:
        filtered = [...successfulImages, ...failedImages];
    }

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return a.timestamp - b.timestamp;
        case 'model':
          return a.modelUsed.localeCompare(b.modelUsed);
        case 'success':
          return (b.src && !b.error ? 1 : 0) - (a.src && !a.error ? 1 : 0);
        case 'newest':
        default:
          return b.timestamp - a.timestamp;
      }
    });
  };

  const filteredImages = getFilteredImages();

  const handleDownload = async (image: GeneratedImage) => {
    if (!image.src || image.error) {
      console.warn('Cannot download failed generation');
      return;
    }

    try {
      // Create a more detailed filename
      const timestamp = new Date(image.timestamp).toISOString().slice(0, 10);
      const styleSlug = image.promptTitle.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
      const filename = `CinemaPortrait_${styleSlug}_${timestamp}_${Date.now()}.png`;
      
      const link = document.createElement('a');
      link.href = image.src;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  const handleShare = async (image: GeneratedImage) => {
    if (!image.src || image.error) {
      console.warn('Cannot share failed generation');
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: `My ${image.promptTitle} Portrait`,
          text: `Check out my cinematic portrait created with AI!`,
          url: window.location.href,
        });
      } catch (err) {
        console.log('Error sharing:', err);
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(window.location.href);
        // You could show a toast notification here
      } catch (err) {
        console.log('Error copying to clipboard:', err);
      }
    }
  };

  const handleCopyPrompt = async (prompt: string, imageId: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedStates(prev => ({ ...prev, [imageId]: true }));
      setTimeout(() => {
        setCopiedStates(prev => ({ ...prev, [imageId]: false }));
      }, 2000);
    } catch (err) {
      console.error('Failed to copy prompt:', err);
    }
  };

  const toggleFavorite = (imageId: string) => {
    setFavorites(prev => {
      const newFavorites = new Set(prev);
      if (newFavorites.has(imageId)) {
        newFavorites.delete(imageId);
      } else {
        newFavorites.add(imageId);
      }
      return newFavorites;
    });
  };

  const handleSaveToHistory = () => {
    if (onSaveToHistory && successfulImages.length > 0) {
      onSaveToHistory(successfulImages);
    }
  };

  const openImageModal = (image: GeneratedImage, index: number) => {
    setSelectedImage(image);
    setCurrentImageIndex(index);
    setShowImageModal(true);
  };

  const navigateImage = (direction: 'prev' | 'next') => {
    const newIndex = direction === 'prev' 
      ? Math.max(0, currentImageIndex - 1)
      : Math.min(filteredImages.length - 1, currentImageIndex + 1);
    
    setCurrentImageIndex(newIndex);
    setSelectedImage(filteredImages[newIndex]);
  };

  const renderImageCard = (image: GeneratedImage, index: number) => {
    const isError = image.error || !image.src || image.src === '';
    const isFavorite = favorites.has(image.id);
    
    if (viewMode === 'list') {
      return (
        <div 
          key={image.id} 
          className={`flex gap-4 p-4 rounded-xl shadow-lg transition-all duration-300 hover:shadow-xl ${
            isError ? 'bg-red-900/20 border border-red-700/50' : 'bg-gray-800'
          }`}
        >
          {/* Thumbnail */}
          <div className="flex-shrink-0">
            {isError ? (
              <div className="w-24 h-24 bg-gray-700 rounded-lg flex items-center justify-center cursor-pointer"
                   onClick={() => openImageModal(image, index)}>
                <AlertTriangle className="h-8 w-8 text-red-400" />
              </div>
            ) : (
              <img
                src={image.src}
                alt={`Generated portrait ${index + 1}`}
                className="w-24 h-24 object-cover rounded-lg cursor-pointer hover:scale-105 transition-transform"
                onClick={() => openImageModal(image, index)}
              />
            )}
          </div>

          {/* Content */}
          <div className="flex-grow">
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-bold text-lg text-white">{image.promptTitle}</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => toggleFavorite(image.id)}
                  className={`p-1 rounded transition-colors ${
                    isFavorite ? 'text-pink-400' : 'text-gray-400 hover:text-pink-400'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mb-3">
              <span className={`text-xs px-2 py-1 rounded-full text-white ${
                isError ? 'bg-red-600' : 'bg-purple-600'
              }`}>
                {image.modelUsed}
              </span>
              <span className="text-xs bg-cyan-600 text-white px-2 py-1 rounded-full">
                {new Date(image.timestamp).toLocaleDateString()}
              </span>
              {isError && (
                <span className="text-xs bg-red-600 text-white px-2 py-1 rounded-full">
                  Failed
                </span>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              {!isError && (
                <>
                  <button
                    onClick={() => handleDownload(image)}
                    className="flex items-center gap-1 py-1 px-3 bg-purple-600 text-white text-xs rounded hover:bg-purple-700 transition-colors"
                  >
                    <Download className="h-3 w-3" />
                    Download
                  </button>
                  <button
                    onClick={() => handleShare(image)}
                    className="flex items-center gap-1 py-1 px-3 bg-cyan-600 text-white text-xs rounded hover:bg-cyan-700 transition-colors"
                  >
                    <Share2 className="h-3 w-3" />
                    Share
                  </button>
                </>
              )}
              <button
                onClick={() => openImageModal(image, index)}
                className="flex items-center gap-1 py-1 px-3 bg-gray-600 text-white text-xs rounded hover:bg-gray-700 transition-colors"
              >
                <Info className="h-3 w-3" />
                Details
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Grid view
    return (
      <div 
        key={image.id} 
        className={`group relative overflow-hidden rounded-xl shadow-2xl transition-all duration-300 hover:scale-105 ${
          isError ? 'bg-red-900/20 border-2 border-red-700/50' : 'bg-gray-800'
        }`}
      >
        {/* Favorite button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(image.id);
          }}
          className={`absolute top-3 right-3 z-10 p-2 rounded-full transition-all ${
            isFavorite 
              ? 'bg-pink-600 text-white' 
              : 'bg-black/50 text-gray-300 hover:bg-pink-600 hover:text-white'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>

        {isError ? (
          <div className="w-full h-80 flex flex-col items-center justify-center bg-gray-800 cursor-pointer"
               onClick={() => openImageModal(image, index)}>
            <AlertTriangle className="h-12 w-12 text-red-400 mb-4" />
            <p className="text-red-300 font-medium mb-2">Generation Failed</p>
            <p className="text-red-200 text-sm text-center px-4">
              {image.promptTitle}
            </p>
            <p className="text-red-400 text-xs mt-2">Click for details</p>
          </div>
        ) : (
          <img
            src={image.src}
            alt={`Generated portrait ${index + 1}`}
            className="w-full h-80 object-cover cursor-pointer"
            onClick={() => openImageModal(image, index)}
          />
        )}
        
        <div className={`absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${
          isError ? 'from-red-900/80' : 'from-black/80'
        }`}>
          <div className="absolute bottom-0 left-0 right-0 p-4">
            <h3 className="font-bold text-lg text-white mb-2">
              {image.promptTitle}
            </h3>
            <div className="flex flex-wrap gap-2 mb-3">
              <span className={`text-xs px-2 py-1 rounded-full text-white ${
                isError ? 'bg-red-600' : 'bg-purple-600'
              }`}>
                {image.modelUsed}
              </span>
              <span className="text-xs bg-cyan-600 text-white px-2 py-1 rounded-full">
                {new Date(image.timestamp).toLocaleDateString()}
              </span>
              {isError && (
                <span className="text-xs bg-red-600 text-white px-2 py-1 rounded-full">
                  Failed
                </span>
              )}
            </div>
            
            {!isError && (
              <div className="flex gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownload(image);
                  }}
                  className="flex-1 flex items-center justify-center gap-1 py-2 px-3 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 transition-colors text-sm"
                >
                  <Download className="h-4 w-4" />
                  Download
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleShare(image);
                  }}
                  className="flex items-center justify-center gap-1 py-2 px-3 bg-cyan-600 text-white font-semibold rounded-lg hover:bg-cyan-700 transition-colors text-sm"
                >
                  <Share2 className="h-4 w-4" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openImageModal(image, index);
                  }}
                  className="flex items-center justify-center gap-1 py-2 px-3 bg-gray-600 text-white font-semibold rounded-lg hover:bg-gray-700 transition-colors text-sm"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-7xl mx-auto p-4 md:p-8">
      <div className="text-center mb-8">
        <div className="flex justify-center items-center gap-3 mb-4">
          <CheckCircle className="h-10 w-10 text-green-400" />
          <h2 className="text-4xl font-bold text-gray-200">Generation Complete!</h2>
        </div>
        
        {successfulImages.length > 0 && failedImages.length === 0 && (
          <p className="text-gray-400 text-lg">
            All {successfulImages.length} portraits generated successfully! Click any image for details.
          </p>
        )}
        
        {successfulImages.length > 0 && failedImages.length > 0 && (
          <div className="space-y-2">
            <p className="text-green-400 text-lg">
              {successfulImages.length} portraits generated successfully
            </p>
            <p className="text-red-400">
              {failedImages.length} generation{failedImages.length !== 1 ? 's' : ''} failed
            </p>
          </div>
        )}
        
        {successfulImages.length === 0 && failedImages.length > 0 && (
          <div className="bg-red-900/30 border border-red-700 rounded-lg p-4 mx-auto max-w-4xl">
            <AlertTriangle className="h-8 w-8 text-red-400 mx-auto mb-3" />
            <p className="text-red-300 text-lg mb-3">All generations failed</p>
            <p className="text-red-200 text-sm mb-4">
              Click the failed cards below for detailed error information:
            </p>
            <TroubleshootingGuide />
          </div>
        )}
      </div>

      {/* Controls Bar */}
      {filteredImages.length > 0 && (
        <div className="flex flex-wrap gap-4 items-center justify-between mb-6 p-4 bg-gray-800/50 rounded-xl">
          <div className="flex flex-wrap gap-2">
            {/* View Mode Toggle */}
            <div className="flex bg-gray-700 rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'grid' ? 'bg-purple-600 text-white' : 'text-gray-300'
                }`}
              >
                <Grid3X3 className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'list' ? 'bg-purple-600 text-white' : 'text-gray-300'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>

            {/* Filter */}
            <select
              value={filterBy}
              onChange={(e) => setFilterBy(e.target.value as FilterBy)}
              className="bg-gray-700 text-white rounded-lg px-3 py-2 text-sm"
            >
              <option value="all">All Images ({images.length})</option>
              <option value="successful">Successful ({successfulImages.length})</option>
              <option value="failed">Failed ({failedImages.length})</option>
            </select>

            {/* Sort */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="bg-gray-700 text-white rounded-lg px-3 py-2 text-sm"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="model">By Model</option>
              <option value="success">Success First</option>
            </select>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-4 text-sm text-gray-300">
            <span className="flex items-center gap-1">
              <ImageIcon className="h-4 w-4" />
              {filteredImages.length} shown
            </span>
            {favorites.size > 0 && (
              <span className="flex items-center gap-1">
                <Heart className="h-4 w-4 text-pink-400" />
                {favorites.size} favorite{favorites.size !== 1 ? 's' : ''}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Results Grid/List */}
      <div className={`mb-8 ${
        viewMode === 'grid' 
          ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' 
          : 'space-y-4'
      }`}>
        {filteredImages.map((image, index) => 
          renderImageCard(image, index)
        )}
      </div>

      {/* Enhanced Image Modal */}
      {showImageModal && selectedImage && (
        <div className="fixed inset-0 bg-black/95 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 rounded-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex justify-between items-center p-6 border-b border-gray-700">
              <div className="flex items-center gap-3">
                <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                  {selectedImage.error && <AlertTriangle className="h-6 w-6 text-red-400" />}
                  {selectedImage.promptTitle}
                </h3>
                {favorites.has(selectedImage.id) && (
                  <Heart className="h-5 w-5 text-pink-400 fill-current" />
                )}
              </div>
              <div className="flex items-center gap-2">
                {/* Navigation */}
                {filteredImages.length > 1 && (
                  <div className="flex items-center gap-1 mr-4">
                    <button
                      onClick={() => navigateImage('prev')}
                      disabled={currentImageIndex === 0}
                      className="p-2 text-gray-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <span className="text-sm text-gray-400 px-2">
                      {currentImageIndex + 1} of {filteredImages.length}
                    </span>
                    <button
                      onClick={() => navigateImage('next')}
                      disabled={currentImageIndex === filteredImages.length - 1}
                      className="p-2 text-gray-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                )}
                <button
                  onClick={() => setShowImageModal(false)}
                  className="text-gray-400 hover:text-white text-2xl font-bold w-8 h-8 flex items-center justify-center"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>
            
            {selectedImage.error ? (
              <div className="p-6">
                <div className="bg-red-900/30 border border-red-700 rounded-lg p-6 text-center">
                  <AlertTriangle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                  <h4 className="text-xl font-semibold text-red-300 mb-4">Generation Failed</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                    <div>
                      <span className="text-red-200 font-medium">Error: </span>
                      <span className="text-red-300">{selectedImage.error}</span>
                    </div>
                    <div>
                      <span className="text-red-200 font-medium">Style: </span>
                      <span className="text-red-300">{selectedImage.promptTitle}</span>
                    </div>
                    <div>
                      <span className="text-red-200 font-medium">Model: </span>
                      <span className="text-red-300">{selectedImage.modelUsed}</span>
                    </div>
                    <div>
                      <span className="text-red-200 font-medium">Time: </span>
                      <span className="text-red-300">{new Date(selectedImage.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                  
                  <div className="mt-6">
                    <TroubleshootingGuide />
                  </div>
                  
                  {onRegenerateImage && (
                    <button
                      onClick={() => onRegenerateImage(selectedImage)}
                      className="mt-4 flex items-center gap-2 mx-auto py-2 px-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Try Again
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-6">
                {/* Tab Navigation */}
                <div className="flex gap-4 mb-4 border-b border-gray-700">
                  <button
                    onClick={() => setShowComparison(false)}
                    className={`pb-2 px-1 font-medium border-b-2 transition-colors ${
                      !showComparison 
                        ? 'border-purple-500 text-white' 
                        : 'border-transparent text-gray-400 hover:text-white'
                    }`}
                  >
                    Generated Image
                  </button>
                  {originalImage && (
                    <button
                      onClick={() => setShowComparison(true)}
                      className={`pb-2 px-1 font-medium border-b-2 transition-colors flex items-center gap-2 ${
                        showComparison 
                          ? 'border-purple-500 text-white' 
                          : 'border-transparent text-gray-400 hover:text-white'
                      }`}
                    >
                      <Eye className="h-4 w-4" />
                      Compare with Original
                    </button>
                  )}
                </div>

                {/* Image Display */}
                <div className="mb-6">
                  {showComparison && originalImage ? (
                    <ImageComparison
                      originalSrc={originalImage}
                      generatedSrc={selectedImage.src}
                    />
                  ) : (
                    <img
                      src={selectedImage.src}
                      alt={selectedImage.promptTitle}
                      className="w-full max-h-96 object-contain rounded-lg"
                    />
                  )}
                </div>

                {/* Enhanced Actions */}
                <div className="flex flex-wrap gap-3 mb-6">
                  <button
                    onClick={() => handleDownload(selectedImage)}
                    className="flex items-center gap-2 py-2 px-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    Download HD
                  </button>
                  <button
                    onClick={() => handleShare(selectedImage)}
                    className="flex items-center gap-2 py-2 px-4 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors"
                  >
                    <Share2 className="h-4 w-4" />
                    Share
                  </button>
                  <button
                    onClick={() => toggleFavorite(selectedImage.id)}
                    className={`flex items-center gap-2 py-2 px-4 rounded-lg transition-colors ${
                      favorites.has(selectedImage.id)
                        ? 'bg-pink-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-pink-600 hover:text-white'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${favorites.has(selectedImage.id) ? 'fill-current' : ''}`} />
                    {favorites.has(selectedImage.id) ? 'Favorited' : 'Add to Favorites'}
                  </button>
                  {onRegenerateImage && (
                    <button
                      onClick={() => onRegenerateImage(selectedImage)}
                      className="flex items-center gap-2 py-2 px-4 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                    >
                      <Sparkles className="h-4 w-4" />
                      Regenerate
                    </button>
                  )}
                </div>

                {/* Enhanced Metadata Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Generation Details */}
                  <div className="bg-gray-800 rounded-lg p-4">
                    <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                      <Settings className="h-4 w-4" />
                      Generation Details
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Model:</span>
                        <span className="text-gray-200">{selectedImage.modelUsed}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Generated:</span>
                        <span className="text-gray-200">{new Date(selectedImage.timestamp).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Style:</span>
                        <span className="text-gray-200">{selectedImage.promptTitle}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Status:</span>
                        <span className="text-green-400 flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" />
                          Success
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Prompt Display */}
                  <div className="bg-gray-800 rounded-lg p-4">
                    <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                      <BookOpen className="h-4 w-4" />
                      Generation Prompt
                    </h4>
                    <div className="relative">
                      <div className="bg-gray-900 rounded p-3 text-sm text-gray-300 max-h-32 overflow-y-auto">
                        {selectedImage.enhancedPrompt || 'No prompt available'}
                      </div>
                      <button
                        onClick={() => handleCopyPrompt(selectedImage.enhancedPrompt || '', selectedImage.id)}
                        className="absolute top-2 right-2 p-1 bg-gray-700 hover:bg-gray-600 rounded transition-colors"
                        title="Copy prompt"
                      >
                        {copiedStates[selectedImage.id] ? (
                          <CheckCircle className="h-4 w-4 text-green-400" />
                        ) : (
                          <Copy className="h-4 w-4 text-gray-400" />
                        )}
                      </button>
                    </div>
                    {copiedStates[selectedImage.id] && (
                      <p className="text-green-400 text-xs mt-1">Prompt copied!</p>
                    )}
                  </div>
                </div>

                {/* Technical Details (Expandable) */}
                <div className="mt-4">
                  <details className="bg-gray-800 rounded-lg">
                    <summary className="cursor-pointer p-4 text-white font-medium hover:bg-gray-700 rounded-lg transition-colors">
                      <span className="flex items-center gap-2">
                        <Info className="h-4 w-4" />
                        Technical Information
                      </span>
                    </summary>
                    <div className="p-4 pt-0 border-t border-gray-700">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                          <span className="text-gray-400 block mb-1">Image ID:</span>
                          <span className="text-gray-200 font-mono text-xs">{selectedImage.id}</span>
                        </div>
                        <div>
                          <span className="text-gray-400 block mb-1">Service Used:</span>
                          <span className="text-gray-200">
                            {selectedImage.modelUsed.includes('stability') ? 'Stability AI' :
                             selectedImage.modelUsed.includes('replicate') ? 'Replicate' :
                             selectedImage.modelUsed.includes('huggingface') ? 'Hugging Face' : 'Local'}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-400 block mb-1">Generation Time:</span>
                          <span className="text-gray-200">
                            {selectedImage.processingTime ? `${(selectedImage.processingTime / 1000).toFixed(1)}s` : 'N/A'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </details>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="text-center space-y-4">
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={onStartOver}
            className="py-4 px-8 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-105 flex items-center gap-2 justify-center"
          >
            <RefreshCw className="h-5 w-5" />
            Create More Portraits
          </button>
          
          {onSaveToHistory && successfulImages.length > 0 && (
            <button
              onClick={handleSaveToHistory}
              className="py-4 px-8 bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold rounded-xl hover:from-cyan-700 hover:to-blue-700 transition-all duration-300 transform hover:scale-105 flex items-center gap-2 justify-center"
            >
              <Save className="h-5 w-5" />
              Save to History ({successfulImages.length})
            </button>
          )}
        </div>
        
        {/* Enhanced Summary Stats */}
        {(successfulImages.length > 0 || failedImages.length > 0) && (
          <div className="bg-gray-800/50 rounded-xl p-6 max-w-2xl mx-auto">
            <h4 className="text-white font-medium mb-4 flex items-center gap-2 justify-center">
              <Sparkles className="h-5 w-5" />
              Generation Summary
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">{successfulImages.length}</div>
                <div className="text-gray-400">Successful</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-400">{failedImages.length}</div>
                <div className="text-gray-400">Failed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-pink-400">{favorites.size}</div>
                <div className="text-gray-400">Favorites</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-cyan-400">
                  {images.reduce((acc, img) => acc + (img.modelUsed ? 1 : 0), 0)}
                </div>
                <div className="text-gray-400">Models Used</div>
              </div>
            </div>
            
            {/* Model breakdown */}
            {images.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-700">
                <h5 className="text-gray-300 font-medium mb-2 text-center">Models Used</h5>
                <div className="flex flex-wrap gap-2 justify-center">
                  {Array.from(new Set(images.map(img => img.modelUsed))).map(model => (
                    <span 
                      key={model}
                      className="px-2 py-1 bg-purple-600/20 text-purple-300 rounded text-xs"
                    >
                      {model} ({images.filter(img => img.modelUsed === model).length})
                    </span>
                  ))}
                </div>
              </div>
            )}
            
            {/* Quick actions */}
            <div className="mt-4 pt-4 border-t border-gray-700 flex flex-wrap gap-2 justify-center">
              <button
                onClick={() => setFilterBy('successful')}
                className="px-3 py-1 bg-green-600/20 text-green-300 rounded-full text-xs hover:bg-green-600/30 transition-colors"
              >
                View Successful Only
              </button>
              {failedImages.length > 0 && (
                <button
                  onClick={() => setFilterBy('failed')}
                  className="px-3 py-1 bg-red-600/20 text-red-300 rounded-full text-xs hover:bg-red-600/30 transition-colors"
                >
                  Review Failed
                </button>
              )}
              {favorites.size > 0 && (
                <button
                  onClick={() => {
                    const favoriteImages = images.filter(img => favorites.has(img.id));
                    if (favoriteImages.length > 0 && onSaveToHistory) {
                      onSaveToHistory(favoriteImages);
                    }
                  }}
                  className="px-3 py-1 bg-pink-600/20 text-pink-300 rounded-full text-xs hover:bg-pink-600/30 transition-colors"
                >
                  Save Favorites
                </button>
              )}
            </div>
          </div>
        )}
        
        {/* Tips for better results */}
        {failedImages.length > 0 && (
          <div className="bg-blue-900/20 border border-blue-700/50 rounded-xl p-4 max-w-2xl mx-auto">
            <h4 className="text-blue-300 font-medium mb-2 flex items-center gap-2 justify-center">
              <Info className="h-4 w-4" />
              Tips for Better Results
            </h4>
            <div className="text-blue-200 text-sm space-y-1">
              <p>• Ensure you have valid API keys configured</p>
              <p>• Try different AI models if one consistently fails</p>
              <p>• Check your internet connection and retry</p>
              <p>• Use clear, well-lit photos for better analysis</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResultsStep;