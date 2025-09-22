import React from 'react';
import { Sliders } from 'lucide-react';
import { BACKGROUND_OPTIONS } from '../constants';
const AdvancedOptions: React.FC<{
  background: string;
  setBackground: (bg: string) => void;
  resolution: string;
  setResolution: (res: string) => void;
  batchMode: boolean;
  setBatchMode: (batch: boolean) => void;
}> = ({ background, setBackground, resolution, setResolution, batchMode, setBatchMode }) => (
  <div className="space-y-6">
    <div className="flex items-center gap-2">
      <Sliders className="h-5 w-5 text-cyan-400" />
      <h3 className="text-lg font-semibold text-gray-200">Advanced Options</h3>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="space-y-3">
        <label className="block text-sm font-medium text-gray-300">
          Background Setting
        </label>
        <select
          value={background}
          onChange={(e) => setBackground(e.target.value)}
          className="w-full p-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-cyan-500"
        >
          <option value="preserve">Preserve Original</option>
          {BACKGROUND_OPTIONS.map(bg => (
            <option key={bg} value={bg}>{bg}</option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        <label className="block text-sm font-medium text-gray-300">
          Output Resolution
        </label>
        <select
          value={resolution}
          onChange={(e) => setResolution(e.target.value)}
          className="w-full p-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-cyan-500"
        >
          <option value="1024x1024">1024x1024 (Standard)</option>
          <option value="1536x1536">1536x1536 (High)</option>
          <option value="2048x2048">2048x2048 (Ultra)</option>
          <option value="custom">Custom Size</option>
        </select>
      </div>
    </div>

    <div className="flex items-center space-x-3">
      <input
        type="checkbox"
        id="batchMode"
        checked={batchMode}
        onChange={(e) => setBatchMode(e.target.checked)}
        className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
      />
      <label htmlFor="batchMode" className="text-gray-300">
        Enable batch processing for multiple images
      </label>
    </div>
  </div>
);

export default AdvancedOptions;