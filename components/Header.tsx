import React from 'react';

const Header: React.FC = () => (
  <header className="py-8 text-center">
    <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight">
      <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-pink-500 to-cyan-400">
        CinemaPortrait AI
      </span>
    </h1>
    <p className="mt-4 text-xl text-gray-400">
      Advanced Cinematic Portrait Generation with Multiple AI Models
    </p>
  </header>
);


export default Header;