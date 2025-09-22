// components/HistoryStep.tsx - Enhanced version with better functionality and UI
import React, { useState, useEffect, useMemo } from 'react';
import { GeneratedImage } from '../types';
import { useImageHistory } from '@/hooks/useImageHistory';
import {
  Camera,
  Download,
  History,
  Search,
  Filter,
  Grid3X3,
  List,
  Calendar,
  Clock,
  Star,
  Heart,
  Trash2,
  Archive,
  Share2,
  Copy,
  Eye,
  ZoomIn,
  SortAsc,
  SortDesc,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle,
  AlertTriangle,
  Settings,
  Info,
  Palette,
  Sparkles,
  Download as DownloadCloud,
  Upload,
  FileImage,
  Bookmark,
  Tag,
  MoreHorizontal
} from 'lucide-react';

interface HistoryStepProps {
  onBack: () => void;
}

type ViewMode = 'grid' | 'list';
type SortBy = 'newest' | 'oldest' | 'model' | 'title' | 'favorites';
type FilterBy = 'all' | 'successful' | 'failed' | 'favorites';
type GroupBy = 'none' | 'date' | 'model' | 'style';

const HistoryStep: React.FC<HistoryStepProps> = ({ onBack }) => {
  const { images, loading, removeImage, clearHistory, getRecentImages } = useImageHistory();
  
  // UI State
  const [selectedImage, setSelectedImage] = useState<GeneratedImage | null>(null);
  const [selectedImages, setSelectedImages] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sortBy, setSortBy] = useState<SortBy>('newest');
  const [filterBy, setFilterBy] = useState<FilterBy>('all');
  const [groupBy, setGroupBy] = useState<GroupBy>('none');
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  
  // Date range filter
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: '',
    end: ''
  });

  // Load favorites from localStorage on mount
  useEffect(() => {
    const savedFavorites = localStorage.getItem('imageFavorites');
    if (savedFavorites) {
      setFavorites(new Set(JSON.parse(savedFavorites)));
    }
  }, []);

  // Save favorites to localStorage
  useEffect(() => {
    localStorage.setItem('imageFavorites', JSON.stringify([...favorites]));
  }, [favorites]);

  // Filter and search logic
  const filteredAndSortedImages = useMemo(() => {
    let filtered = [...images];

    // Apply search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(img => 
        img.promptTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        img.modelUsed.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (img.enhancedPrompt && img.enhancedPrompt.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Apply status filter
    switch (filterBy) {
      case 'successful':
        filtered = filtered.filter(img => img.src && !img.error);
        break;
      case 'failed':
        filtered = filtered.filter(img => img.error || !img.src);
        break;
      case 'favorites':
        filtered = filtered.filter(img => favorites.has(img.id));
        break;
    }

    // Apply date range filter
    if (dateRange.start) {
      const startDate = new Date(dateRange.start).getTime();
      filtered = filtered.filter(img => img.timestamp >= startDate);
    }
    if (dateRange.end) {
      const endDate = new Date(dateRange.end).getTime() + 24 * 60 * 60 * 1000; // End of day
      filtered = filtered.filter(img => img.timestamp <= endDate);
    }

    // Sort images
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return a.timestamp - b.timestamp;
        case 'model':
          return a.modelUsed.localeCompare(b.modelUsed);
        case 'title':
          return a.promptTitle.localeCompare(b.promptTitle);
        case 'favorites':
          const aFav = favorites.has(a.id) ? 1 : 0;
          const bFav = favorites.has(b.id) ? 1 : 0;
          return bFav - aFav || b.timestamp - a.timestamp;
        case 'newest':
        default:
          return b.timestamp - a.timestamp;
      }
    });

    return filtered;
  }, [images, searchQuery, filterBy, dateRange, sortBy, favorites]);

  // Group images by specified criteria
  const groupedImages = useMemo(() => {
    if (groupBy === 'none') {
      return { 'All Images': filteredAndSortedImages };
    }

    const groups: { [key: string]: GeneratedImage[] } = {};

    filteredAndSortedImages.forEach(img => {
      let groupKey = '';
      
      switch (groupBy) {
        case 'date':
          groupKey = new Date(img.timestamp).toLocaleDateString();
          break;
        case 'model':
          groupKey = img.modelUsed;
          break;
        case 'style':
          groupKey = img.promptTitle.split(' ')[0] || 'Unknown';
          break;
      }

      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(img);
    });

    return groups;
  }, [filteredAndSortedImages, groupBy]);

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

  const handleDownload = (image: GeneratedImage) => {
    if (!image.src || image.error) return;
    
    const timestamp = new Date(image.timestamp).toISOString().slice(0, 10);
    const styleSlug = image.promptTitle.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    const filename = `CinemaPortrait_${styleSlug}_${timestamp}.png`;
    
    const link = document.createElement('a');
    link.href = image.src;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBulkDownload = async () => {
    const imagesToDownload = images.filter(img => selectedImages.has(img.id) && img.src && !img.error);
    
    for (const image of imagesToDownload) {
      await new Promise(resolve => {
        handleDownload(image);
        setTimeout(resolve, 100); // Small delay between downloads
      });
    }
    
    setSelectedImages(new Set());
  };

  const handleBulkDelete = () => {
    if (window.confirm(`Delete ${selectedImages.size} selected images? This cannot be undone.`)) {
      selectedImages.forEach(id => removeImage(id));
      setSelectedImages(new Set());
    }
  };

  const toggleImageSelection = (imageId: string) => {
    setSelectedImages(prev => {
      const newSelection = new Set(prev);
      if (newSelection.has(imageId)) {
        newSelection.delete(imageId);
      } else {
        newSelection.add(imageId);
      }
      return newSelection;
    });
  };

  const selectAll = () => {
    setSelectedImages(new Set(filteredAndSortedImages.map(img => img.id)));
  };

  const clearSelection = () => {
    setSelectedImages(new Set());
  };

  const openImageModal = (image: GeneratedImage, allImages: GeneratedImage[]) => {
    setSelectedImage(image);
    setCurrentImageIndex(allImages.findIndex(img => img.id === image.id));
  };

  const navigateImage = (direction: 'prev' | 'next', allImages: GeneratedImage[]) => {
    const newIndex = direction === 'prev' 
      ? Math.max(0, currentImageIndex - 1)
      : Math.min(allImages.length - 1, currentImageIndex + 1);
    
    setCurrentImageIndex(newIndex);
    setSelectedImage(allImages[newIndex]);
  };

  const renderImageCard = (image: GeneratedImage, allImages: GeneratedImage[]) => {
    const isSelected = selectedImages.has(image.id);
    const isFavorite = favorites.has(image.id);
    const isError = image.error || !image.src;

    if (viewMode === 'list') {
      return (
        <div 
          key={image.id}
          className={`flex gap-4 p-4 rounded-lg border-2 transition-all ${
            isSelected ? 'border-purple-500 bg-purple-900/20' : 
            isError ? 'border-red-500/30 bg-red-900/10' : 'border-gray-700 bg-gray-800/50'
          }`}
        >
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => toggleImageSelection(image.id)}
              className="w-4 h-4 text-purple-600 rounded"
            />
          </div>
          
          <div className="flex-shrink-0">
            {isError ? (
              <div className="w-16 h-16 bg-red-900/30 rounded-lg flex items-center justify-center">
                <AlertTriangle className="h-6 w-6 text-red-400" />
              </div>
            ) : (
              <img
                src={image.src}
                alt={image.promptTitle}
                className="w-16 h-16 object-cover rounded-lg cursor-pointer"
                onClick={() => openImageModal(image, allImages)}
              />
            )}
          </div>

          <div className="flex-grow">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-white font-medium">{image.promptTitle}</h4>
                <p className="text-gray-400 text-sm">{image.modelUsed}</p>
                <p className="text-gray-500 text-xs">
                  {new Date(image.timestamp).toLocaleString()}
                </p>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleFavorite(image.id)}
                  className={`p-1 rounded transition-colors ${
                    isFavorite ? 'text-pink-400' : 'text-gray-400 hover:text-pink-400'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                </button>
                
                {!isError && (
                  <button
                    onClick={() => handleDownload(image)}
                    className="p-1 text-gray-400 hover:text-white"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
            
            {isError && (
              <p className="text-red-400 text-sm mt-1">
                Error: {image.error || 'Generation failed'}
              </p>
            )}
          </div>
        </div>
      );
    }

    // Grid view
    return (
      <div 
        key={image.id}
        className={`group relative rounded-lg overflow-hidden border-2 transition-all ${
          isSelected ? 'border-purple-500 shadow-lg shadow-purple-500/20' : 
          isError ? 'border-red-500/30 bg-red-900/10' : 'border-gray-700 bg-gray-800'
        }`}
      >
        {/* Selection checkbox */}
        <div className="absolute top-2 left-2 z-10">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => toggleImageSelection(image.id)}
            className="w-4 h-4 text-purple-600 rounded"
          />
        </div>

        {/* Favorite button */}
        <button
          onClick={() => toggleFavorite(image.id)}
          className={`absolute top-2 right-2 z-10 p-1 rounded-full transition-colors ${
            isFavorite ? 'bg-pink-600 text-white' : 'bg-black/50 text-gray-300 hover:bg-pink-600 hover:text-white'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>

        {isError ? (
          <div className="h-48 flex flex-col items-center justify-center bg-red-900/20">
            <AlertTriangle className="h-8 w-8 text-red-400 mb-2" />
            <p className="text-red-300 text-sm text-center px-2">Generation Failed</p>
            <p className="text-red-400 text-xs mt-1">{image.promptTitle}</p>
          </div>
        ) : (
          <img
            src={image.src}
            alt={image.promptTitle}
            className="w-full h-48 object-cover cursor-pointer transition-transform group-hover:scale-105"
            onClick={() => openImageModal(image, allImages)}
          />
        )}

        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="absolute bottom-0 left-0 right-0 p-3">
            <h4 className="text-white font-medium text-sm truncate mb-1">{image.promptTitle}</h4>
            <div className="flex items-center gap-2 text-xs text-gray-300 mb-2">
              <span>{image.modelUsed}</span>
              <span>•</span>
              <span>{new Date(image.timestamp).toLocaleDateString()}</span>
            </div>
            
            {!isError && (
              <div className="flex gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownload(image);
                  }}
                  className="flex-1 py-1 px-2 bg-purple-600 text-white text-xs rounded hover:bg-purple-700"
                >
                  <Download className="h-3 w-3 inline mr-1" />
                  Download
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openImageModal(image, allImages);
                  }}
                  className="px-2 py-1 bg-gray-600 text-white text-xs rounded hover:bg-gray-700"
                >
                  <ZoomIn className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading your history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto p-4 md:p-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <History className="h-8 w-8 text-purple-400" />
          <h2 className="text-3xl font-bold text-gray-200">Generation History</h2>
          <span className="bg-gray-700 text-gray-300 px-3 py-1 rounded-full text-sm">
            {filteredAndSortedImages.length} of {images.length} images
          </span>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onBack}
            className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors flex items-center gap-2"
          >
            <ChevronLeft className="h-4 w-4" />
            Back to Generator
          </button>
          
          {images.length > 0 && (
            <button
              onClick={() => {
                if (window.confirm('Clear all history? This cannot be undone.')) {
                  clearHistory();
                }
              }}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Clear History
            </button>
          )}
        </div>
      </div>

      {images.length === 0 ? (
        <div className="text-center py-16">
          <Camera className="h-16 w-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-400 mb-2">No images in history</h3>
          <p className="text-gray-500">Generated images will appear here automatically</p>
        </div>
      ) : (
        <>
          {/* Search and Filters */}
          <div className="bg-gray-800/50 rounded-xl p-4 mb-6">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search images, prompts, or models..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none"
                />
              </div>

              {/* Controls */}
              <div className="flex flex-wrap gap-2">
                {/* View Mode */}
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
                  <option value="all">All Images</option>
                  <option value="successful">Successful Only</option>
                  <option value="failed">Failed Only</option>
                  <option value="favorites">Favorites Only</option>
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
                  <option value="title">By Title</option>
                  <option value="favorites">Favorites First</option>
                </select>

                {/* Group By */}
                <select
                  value={groupBy}
                  onChange={(e) => setGroupBy(e.target.value as GroupBy)}
                  className="bg-gray-700 text-white rounded-lg px-3 py-2 text-sm"
                >
                  <option value="none">No Grouping</option>
                  <option value="date">Group by Date</option>
                  <option value="model">Group by Model</option>
                  <option value="style">Group by Style</option>
                </select>

                {/* Advanced Filters Toggle */}
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                    showFilters ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-300'
                  }`}
                >
                  <Filter className="h-4 w-4" />
                  Filters
                </button>
              </div>
            </div>

            {/* Advanced Filters */}
            {showFilters && (
              <div className="mt-4 pt-4 border-t border-gray-600">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Date Range */}
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">From Date</label>
                    <input
                      type="date"
                      value={dateRange.start}
                      onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-1">To Date</label>
                    <input
                      type="date"
                      value={dateRange.end}
                      onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-700 text-white rounded border border-gray-600 text-sm"
                    />
                  </div>
                  
                  {/* Clear Filters */}
                  <div className="flex items-end">
                    <button
                      onClick={() => {
                        setDateRange({ start: '', end: '' });
                        setSearchQuery('');
                        setFilterBy('all');
                        setSortBy('newest');
                        setGroupBy('none');
                      }}
                      className="px-3 py-2 bg-gray-600 text-white rounded text-sm hover:bg-gray-500"
                    >
                      Clear Filters
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bulk Actions */}
          {selectedImages.size > 0 && (
            <div className="bg-purple-900/20 border border-purple-600/30 rounded-lg p-4 mb-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <span className="text-purple-300 font-medium">
                    {selectedImages.size} image{selectedImages.size !== 1 ? 's' : ''} selected
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={selectAll}
                      className="text-sm text-purple-300 hover:text-purple-200"
                    >
                      Select All ({filteredAndSortedImages.length})
                    </button>
                    <span className="text-gray-500">•</span>
                    <button
                      onClick={clearSelection}
                      className="text-sm text-purple-300 hover:text-purple-200"
                    >
                      Clear Selection
                    </button>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <button
                    onClick={handleBulkDownload}
                    className="px-3 py-1 bg-purple-600 text-white rounded text-sm hover:bg-purple-700 flex items-center gap-1"
                  >
                    <DownloadCloud className="h-4 w-4" />
                    Download Selected
                  </button>
                  <button
                    onClick={handleBulkDelete}
                    className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700 flex items-center gap-1"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Selected
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Results */}
          {filteredAndSortedImages.length === 0 ? (
            <div className="text-center py-12">
              <Search className="h-12 w-12 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-400 mb-2">No images found</h3>
              <p className="text-gray-500">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className="space-y-8">
              {Object.entries(groupedImages).map(([groupName, groupImages]) => (
                <div key={groupName}>
                  {groupBy !== 'none' && (
                    <h3 className="text-xl font-semibold text-gray-300 mb-4 flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-purple-400" />
                      {groupName}
                      <span className="text-sm font-normal text-gray-500">
                        ({groupImages.length} image{groupImages.length !== 1 ? 's' : ''})
                      </span>
                    </h3>
                  )}
                  
                  <div className={viewMode === 'grid' 
                    ? "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"
                    : "space-y-3"
                  }>
                    {groupImages.map((image) => renderImageCard(image, groupImages))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Enhanced Image Modal */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black/95 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex justify-between items-center p-6 border-b border-gray-700">
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-bold text-white">{selectedImage.promptTitle}</h3>
                {favorites.has(selectedImage.id) && (
                  <Heart className="h-5 w-5 text-pink-400 fill-current" />
                )}
                {selectedImage.error && (
                  <AlertTriangle className="h-5 w-5 text-red-400" />
                )}
              </div>
              <div className="flex items-center gap-2">
                {/* Navigation */}
                {Object.values(groupedImages).flat().length > 1 && (
                  <div className="flex items-center gap-1 mr-4">
                    <button
                      onClick={() => navigateImage('prev', Object.values(groupedImages).flat() as GeneratedImage[])}
                      disabled={currentImageIndex === 0}
                      className="p-2 text-gray-400 hover:text-white disabled:opacity-50"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="text-sm text-gray-400 px-2">
                      {currentImageIndex + 1} of {Object.values(groupedImages).flat().length}
                    </span>
                    <button
                      onClick={() => navigateImage('next', Object.values(groupedImages).flat() as GeneratedImage[])}
                      disabled={currentImageIndex === Object.values(groupedImages).flat().length - 1}
                      className="p-2 text-gray-400 hover:text-white disabled:opacity-50"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
                <button
                  onClick={() => setSelectedImage(null)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            <div className="p-6">
              {selectedImage.error ? (
                <div className="bg-red-900/30 border border-red-700 rounded-lg p-6 text-center">
                  <AlertTriangle className="h-12 w-12 text-red-400 mx-auto mb-4" />
                  <h4 className="text-xl font-semibold text-red-300 mb-4">Generation Failed</h4>
                  <div className="text-left space-y-2">
                    <div>
                      <span className="text-red-200 font-medium">Error: </span>
                      <span className="text-red-300">{selectedImage.error || 'Unknown error occurred'}</span>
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
                      <span className="text-red-200 font-medium">Attempted: </span>
                      <span className="text-red-300">{new Date(selectedImage.timestamp).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Image Display */}
                  <img
                    src={selectedImage.src}
                    alt={selectedImage.promptTitle}
                    className="w-full max-h-96 object-contain rounded-lg mb-6"
                  />

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-3 mb-6">
                    <button
                      onClick={() => handleDownload(selectedImage)}
                      className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                    >
                      <Download className="h-4 w-4" />
                      Download HD
                    </button>
                    
                    <button
                      onClick={() => toggleFavorite(selectedImage.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                        favorites.has(selectedImage.id)
                          ? 'bg-pink-600 text-white'
                          : 'bg-gray-700 text-gray-300 hover:bg-pink-600 hover:text-white'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${favorites.has(selectedImage.id) ? 'fill-current' : ''}`} />
                      {favorites.has(selectedImage.id) ? 'Remove from Favorites' : 'Add to Favorites'}
                    </button>
                    
                    <button
                      onClick={() => {
                        if (window.confirm('Remove this image from history?')) {
                          removeImage(selectedImage.id);
                          setSelectedImage(null);
                        }
                      }}
                      className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                  </div>

                  {/* Enhanced Metadata */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Generation Details */}
                    <div className="bg-gray-800 rounded-lg p-4">
                      <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                        <Settings className="h-4 w-4" />
                        Generation Details
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Model Used:</span>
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
                            Successful
                          </span>
                        </div>
                        {selectedImage.processingTime && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">Processing Time:</span>
                            <span className="text-gray-200">{(selectedImage.processingTime / 1000).toFixed(1)}s</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Prompt Information */}
                    <div className="bg-gray-800 rounded-lg p-4">
                      <h4 className="text-white font-medium mb-3 flex items-center gap-2">
                        <Palette className="h-4 w-4" />
                        Generation Prompt
                      </h4>
                      {selectedImage.enhancedPrompt ? (
                        <div className="relative">
                          <div className="bg-gray-900 rounded p-3 text-sm text-gray-300 max-h-32 overflow-y-auto">
                            {selectedImage.enhancedPrompt}
                          </div>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(selectedImage.enhancedPrompt || '');
                            }}
                            className="absolute top-2 right-2 p-1 bg-gray-700 hover:bg-gray-600 rounded transition-colors"
                            title="Copy prompt"
                          >
                            <Copy className="h-4 w-4 text-gray-400" />
                          </button>
                        </div>
                      ) : (
                        <p className="text-gray-400 text-sm">No prompt information available</p>
                      )}
                    </div>
                  </div>

                  {/* Technical Details */}
                  <div className="mt-6">
                    <details className="bg-gray-800 rounded-lg">
                      <summary className="cursor-pointer p-4 text-white font-medium hover:bg-gray-700 rounded-lg transition-colors flex items-center gap-2">
                        <Info className="h-4 w-4" />
                        Technical Information
                      </summary>
                      <div className="p-4 pt-0 border-t border-gray-700">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <div>
                            <span className="text-gray-400 block mb-1">Image ID:</span>
                            <span className="text-gray-200 font-mono text-xs break-all">{selectedImage.id}</span>
                          </div>
                          <div>
                            <span className="text-gray-400 block mb-1">Service:</span>
                            <span className="text-gray-200">
                              {selectedImage.modelUsed.includes('stability') ? 'Stability AI' :
                               selectedImage.modelUsed.includes('replicate') ? 'Replicate' :
                               selectedImage.modelUsed.includes('huggingface') ? 'Hugging Face' : 'Local Generation'}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-400 block mb-1">File Size:</span>
                            <span className="text-gray-200">
                              {selectedImage.src?.startsWith('data:') ? 'Base64 Encoded' : 'External URL'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </details>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Summary Statistics */}
      {images.length > 0 && (
        <div className="mt-8 bg-gray-800/30 rounded-xl p-6">
          <h3 className="text-white font-medium mb-4 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-purple-400" />
            Collection Summary
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-purple-400">{images.length}</div>
              <div className="text-gray-400 text-sm">Total Images</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-400">
                {images.filter(img => img.src && !img.error).length}
              </div>
              <div className="text-gray-400 text-sm">Successful</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-red-400">
                {images.filter(img => img.error || !img.src).length}
              </div>
              <div className="text-gray-400 text-sm">Failed</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-pink-400">{favorites.size}</div>
              <div className="text-gray-400 text-sm">Favorites</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-cyan-400">
                {new Set(images.map(img => img.modelUsed)).size}
              </div>
              <div className="text-gray-400 text-sm">Models Used</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-orange-400">
                {new Set(images.map(img => new Date(img.timestamp).toDateString())).size}
              </div>
              <div className="text-gray-400 text-sm">Days Active</div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="mt-6 pt-4 border-t border-gray-700">
            <h4 className="text-gray-300 font-medium mb-2">Recent Activity</h4>
            <div className="flex flex-wrap gap-2">
              {images.slice(0, 5).map(img => (
                <button
                  key={img.id}
                  onClick={() => openImageModal(img, images)}
                  className="flex items-center gap-2 px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded-full text-sm transition-colors"
                >
                  {img.error ? (
                    <AlertTriangle className="h-3 w-3 text-red-400" />
                  ) : (
                    <CheckCircle className="h-3 w-3 text-green-400" />
                  )}
                  <span className="text-gray-300 truncate max-w-24">{img.promptTitle}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistoryStep;