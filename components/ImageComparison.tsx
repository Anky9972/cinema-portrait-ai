import React, { useState } from 'react';
const ImageComparison: React.FC<{
  originalSrc: string;
  generatedSrc: string;
}> = ({ originalSrc, generatedSrc }) => {
  const [sliderPosition, setSliderPosition] = useState(50);

  return (
    <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-gray-800">
      <div className="absolute inset-0">
        <img
          src={originalSrc}
          alt="Original"
          className="w-full h-full object-cover"
        />
      </div>
      <div 
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
      >
        <img
          src={generatedSrc}
          alt="Generated"
          className="w-full h-full object-cover"
        />
      </div>
      <div
        className="absolute top-0 bottom-0 w-1 bg-white cursor-col-resize z-10"
        style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
      />
      <input
        type="range"
        min="0"
        max="100"
        value={sliderPosition}
        onChange={(e) => setSliderPosition(Number(e.target.value))}
        className="absolute inset-0 w-full h-full opacity-0 cursor-col-resize"
      />
      <div className="absolute top-4 left-4 bg-black/70 text-white px-2 py-1 rounded text-sm">
        Original
      </div>
      <div className="absolute top-4 right-4 bg-black/70 text-white px-2 py-1 rounded text-sm">
        Generated
      </div>
    </div>
  );
};
export default ImageComparison;