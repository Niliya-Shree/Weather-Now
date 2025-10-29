import React from 'react';
import WeatherNow from './components/WeatherNow';
import './App.css';

function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold text-blue-800 mb-2">Weather Now</h1>
          <p className="text-gray-600">Quick current conditions for any city — powered by Open-Meteo.</p>
        </header>
        
        <WeatherNow />
        
        <footer className="mt-12 text-center text-sm text-gray-500">
          <p>Data from Open-Meteo · No API key required · Built with React + Tailwind</p>
        </footer>
      </div>
    </div>
  );
}

export default App;
