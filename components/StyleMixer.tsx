import React, { useState } from 'react';
import { StylePreset } from '../types';
import { STYLE_PRESETS } from '../constants';
import { Palette, Star } from 'lucide-react';
const StyleMixer: React.FC<{
  selectedStyles: StylePreset[];
  onStyleChange: (styles: StylePreset[]) => void;
}> = ({ selectedStyles, onStyleChange }) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  
  const categories = ['all', ...Array.from(new Set(STYLE_PRESETS.map(s => s.category)))];
  
  const filteredStyles = activeCategory === 'all' 
    ? STYLE_PRESETS 
    : STYLE_PRESETS.filter(s => s.category === activeCategory);
  
  const handleStyleToggle = (style: StylePreset) => {
    const isSelected = selectedStyles.some(s => s.id === style.id);
    if (isSelected) {
      onStyleChange(selectedStyles.filter(s => s.id !== style.id));
    } else {
      onStyleChange([...selectedStyles, style]);
    }
  };

  const handleIntensityChange = (styleId: string, intensity: number) => {
    const updatedStyles = selectedStyles.map(s => 
      s.id === styleId ? { ...s, intensity } : s
    );
    onStyleChange(updatedStyles);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Palette className="h-5 w-5 text-purple-400" />
        <h3 className="text-lg font-semibold text-gray-200">Style Mixing Studio</h3>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {categories.map(category => (
          <button
            key={category}
            onClick={() => setActiveCategory(category)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
              activeCategory === category
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            {category.charAt(0).toUpperCase() + category.slice(1)}
          </button>
        ))}
      </div>

      {/* Style Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredStyles.map(style => {
          const isSelected = selectedStyles.some(s => s.id === style.id);
          const selectedStyle = selectedStyles.find(s => s.id === style.id);
          
          return (
            <div
              key={style.id}
              className={`p-4 border rounded-lg transition-all duration-300 ${
                isSelected
                  ? 'border-purple-500 bg-purple-900/30 shadow-lg'
                  : 'border-gray-600 bg-gray-800/50 hover:bg-gray-700/70'
              }`}
            >
              <div
                className="cursor-pointer"
                onClick={() => handleStyleToggle(style)}
              >
                <h4 className="font-semibold text-white flex items-center gap-2">
                  {style.title}
                  {isSelected && <Star className="h-4 w-4 text-yellow-400 fill-current" />}
                </h4>
                <p className="text-sm text-gray-400 mt-1">{style.description}</p>
                <div className="mt-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    style.category === 'cinematic' ? 'bg-blue-900 text-blue-300' :
                    style.category === 'artistic' ? 'bg-purple-900 text-purple-300' :
                    style.category === 'professional' ? 'bg-green-900 text-green-300' :
                    style.category === 'vintage' ? 'bg-amber-900 text-amber-300' :
                    'bg-pink-900 text-pink-300'
                  }`}>
                    {style.category}
                  </span>
                </div>
              </div>
              
              {isSelected && (
                <div className="mt-4 space-y-2">
                  <label className="block text-sm font-medium text-gray-300">
                    Intensity: {selectedStyle?.intensity}%
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={selectedStyle?.intensity || 50}
                    onChange={(e) => handleIntensityChange(style.id, Number(e.target.value))}
                    className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StyleMixer;