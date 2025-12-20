import { useState, useEffect } from 'react';

const WeatherNow = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [selectedCity, setSelectedCity] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [recentSearches, setRecentSearches] = useState(() => {
    //Recent Searches from Local Storage
    const saved = localStorage.getItem('recentSearches');
    return saved ? JSON.parse(saved) : [];
  });

  // Update localStorage when recentSearches changes
  useEffect(() => {
    localStorage.setItem('recentSearches', JSON.stringify(recentSearches));
  }, [recentSearches]);

  // Fetch City Suggestions (Geocoding API)
  //Function to fetch city names based on user input
  const fetchCities = async (query) => {
    // If input is empty → clear suggestions
    if (!query.trim()) {
      setSuggestions([]);
      return;
    }

    try {
      //Calls Open-Meteo Geocoding API
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`
      );
      //Converts response to JSON
      const data = await response.json();
      
      //Stores city suggestions if available
      if (data.results) {
        setSuggestions(data.results);
      } else {
        setSuggestions([]);
      }
      //Handles API failure
    } catch (err) {
      setError('Failed to fetch city suggestions');
      console.error('Error fetching cities:', err);
    }
  };

  //Fetches Weather Data using city coordinates
  const fetchWeather = async (latitude, longitude, city) => {
    //Show loader and clear previous error
    setLoading(true);
    setError(null);
    
    try {
      //Calls weather API
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&timezone=auto`
      );
      
      if (!response.ok) {
        throw new Error('Weather data not available');
      }
      //Parses response
      const data = await response.json();
      
      //Add the city to recent searches if it's not already there. Creates a new recent search object.
      const newSearch = {
        name: city.name,
        country: city.country,
        latitude: city.latitude,
        longitude: city.longitude,
        time: new Date().toISOString()
      };
      //Updates recent searches list
      setRecentSearches(prev => {
        // Remove if already exists
        const filtered = prev.filter(item => 
          item.name !== city.name || item.country !== city.country
        );
        // Adds new search to top, and limit list to 5
        return [newSearch, ...filtered].slice(0, 5);
      });
      //Store Weather Data in State. Stores temperature, wind speed, etc. Also attaches city name and country
      setWeather({
        ...data.current_weather,
        city: city.name,
        country: city.country
      });
      
    } catch (err) {
      setError('Failed to fetch weather data');
      console.error('Error fetching weather:', err);
      //Stops loader after API completes
    } finally {
      setLoading(false);
    }
  };
  //Handle Search Input
  const handleSearchChange = (e) => {
    const value = e.target.value;
    //Updates input state
    setSearchQuery(value);
    //Fetch suggestions only if input length > 2
    if (value.length > 2) {
      //Adds debouncing (waits 300ms)
      const debounceTimer = setTimeout(() => {
        fetchCities(value);
      }, 300);
      
      return () => clearTimeout(debounceTimer);
    } else {
      setSuggestions([]);
    }
  };

  //Select City from Suggestions
  const handleSelectCity = (city) => {
    setSelectedCity(city);
    //Displays selected city in input
    setSearchQuery(`${city.name}, ${city.country}`);
    setSuggestions([]);
    //Fetches weather data
    fetchWeather(city.latitude, city.longitude, city);
  };

  //Click Recent Search. Fetches weather again from stored search
  const handleRecentSearch = (search) => {
    const city = {
      name: search.name,
      country: search.country,
      latitude: search.latitude,
      longitude: search.longitude
    };
    setSelectedCity(city);
    setSearchQuery(`${city.name}, ${city.country}`);
    fetchWeather(city.latitude, city.longitude, city);
  };

  //Weather Emoji Function. Converts weather code → emoji (☀️ 🌧️ ❄️)
  const getWeatherEmoji = (weatherCode) => {
    // Simplified weather code mapping - you can expand this based on Open-Meteo's weather codes
    const emojiMap = {
      0: '☀️',  // Clear sky
      1: '🌤️',  // Mainly clear
      2: '⛅',  // Partly cloudy
      3: '☁️',  // Overcast
      45: '🌫️', // Fog
      48: '🌫️', // Depositing rime fog
      51: '🌧️', // Drizzle: Light
      53: '🌧️', // Drizzle: Moderate
      55: '🌧️', // Drizzle: Dense intensity
      56: '🌧️', // Freezing Drizzle: Light
      57: '🌧️', // Freezing Drizzle: Dense intensity
      61: '🌧️', // Rain: Slight
      63: '🌧️', // Rain: Moderate
      65: '🌧️', // Rain: Heavy intensity
      66: '🌨️', // Freezing Rain: Light
      67: '🌨️', // Freezing Rain: Heavy intensity
      71: '❄️', // Snow fall: Slight
      73: '❄️', // Snow fall: Moderate
      75: '❄️', // Snow fall: Heavy intensity
      77: '❄️', // Snow grains
      80: '🌦️', // Rain showers: Slight
      81: '🌦️', // Rain showers: Moderate
      82: '🌧️', // Rain showers: Violent
      85: '🌨️', // Snow showers: Slight
      86: '🌨️', // Snow showers: Heavy
      95: '⛈️',  // Thunderstorm: Slight or moderate
      96: '⛈️',  // Thunderstorm with slight hail
      99: '⛈️',  // Thunderstorm with heavy hail
    };
    //Default emoji if code not found
    return emojiMap[weatherCode] || '🌡️';
  };

  //Wind Direction Helper. Converts wind degrees into N, NE, SW, etc.
  const getWindDirection = (degrees) => {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const index = Math.round(((degrees %= 360) < 0 ? degrees + 360 : degrees) / 22.5) % 16;
    return directions[index];
  };

  // JSX Return (UI Rendering). Main container
  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      {/* Search Bar */}
      <div className="relative mb-6">
        <div className="flex items-center border rounded-lg overflow-hidden">
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search for a city..."
            className="flex-1 p-3 outline-none"
          />
          {loading && (
            <div className="px-4">
              <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}
        </div>
        
        {/* Search Suggestions */}
        {suggestions.length > 0 && (
          <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
            {suggestions.map((city) => (
              <div
                key={`${city.id || city.name}-${city.latitude}-${city.longitude}`}
                className="p-3 hover:bg-gray-100 cursor-pointer"
                onClick={() => handleSelectCity(city)}
              >
                {city.name}, {city.country}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 p-4 bg-red-100 text-red-700 rounded-md">
          {error}
        </div>
      )}

      {/* Weather Display */}
      {weather && (
        <div className="bg-blue-50 rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">{weather.city}, {weather.country}</h2>
              <p className="text-gray-600">Current Weather</p>
            </div>
            <div className="text-6xl">
              {getWeatherEmoji(weather.weathercode)}
            </div>
          </div>
          
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <p className="text-4xl font-bold">{weather.temperature}°C</p>
              <p className="text-gray-600">Temperature</p>
            </div>
            <div>
              <p className="text-2xl font-semibold">{weather.windspeed} km/h</p>
              <p className="text-gray-600">Wind {getWindDirection(weather.winddirection)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Recent Searches */}
      {recentSearches.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-2">Recent Searches</h3>
          <div className="space-y-2">
            {recentSearches.map((search, index) => (
              <div
                key={`${search.name}-${search.country}-${search.time}`}
                className="p-3 bg-gray-50 rounded-md hover:bg-gray-100 cursor-pointer flex justify-between items-center"
                onClick={() => handleRecentSearch(search)}
              >
                <span>{search.name}, {search.country}</span>
                <span className="text-sm text-gray-500">
                  {new Date(search.time).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default WeatherNow;
