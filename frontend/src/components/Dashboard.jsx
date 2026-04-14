import { useState, useEffect } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

const Dashboard = () => {
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [subDistricts, setSubDistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [selectedState, setSelectedState] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedSubDistrict, setSelectedSubDistrict] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchStates();
  }, []);

  const fetchStates = async () => {
    try {
      const response = await axios.get(`${apiUrl}/api/states`, { headers });
      setStates(response.data);
    } catch (error) {
      console.error('Error fetching states:', error);
    }
  };

  const fetchDistricts = async (stateId) => {
    try {
      const response = await axios.get(`${apiUrl}/api/districts/${stateId}`, { headers });
      setDistricts(response.data);
    } catch (error) {
      console.error('Error fetching districts:', error);
    }
  };

  const fetchSubDistricts = async (districtId) => {
    try {
      const response = await axios.get(`${apiUrl}/api/subdistricts/${districtId}`, { headers });
      setSubDistricts(response.data);
    } catch (error) {
      console.error('Error fetching subdistricts:', error);
    }
  };

  const fetchVillages = async (subDistrictId) => {
    try {
      const response = await axios.get(`${apiUrl}/api/villages/subdistrict/${subDistrictId}`, { headers });
      setVillages(response.data);
    } catch (error) {
      console.error('Error fetching villages:', error);
    }
  };

  const handleStateChange = (e) => {
    const stateId = e.target.value;
    setSelectedState(stateId);
    setSelectedDistrict('');
    setSelectedSubDistrict('');
    setDistricts([]);
    setSubDistricts([]);
    setVillages([]);
    if (stateId) fetchDistricts(stateId);
  };

  const handleDistrictChange = (e) => {
    const districtId = e.target.value;
    setSelectedDistrict(districtId);
    setSelectedSubDistrict('');
    setVillages([]);
    if (districtId) fetchSubDistricts(districtId);
  };

  const handleSubDistrictChange = (e) => {
    const subDistrictId = e.target.value;
    setSelectedSubDistrict(subDistrictId);
    setVillages([]);
    if (subDistrictId) fetchVillages(subDistrictId);
  };

  const handleSearch = async () => {
    if (!searchQuery) return;
    try {
      const response = await axios.get(`${apiUrl}/api/search?q=${encodeURIComponent(searchQuery)}`, { headers });
      setSearchResults(response.data);
    } catch (error) {
      console.error('Error searching:', error);
    }
  };

  // Sample data for chart
  const chartData = [
    { name: 'States', count: states.length },
    { name: 'Districts', count: districts.length },
    { name: 'Villages', count: villages.length },
  ];

  return (
    <div className="dashboard">
      <h1>Village Geodata Dashboard</h1>
      
      <div className="selectors">
        <select value={selectedState} onChange={handleStateChange}>
          <option value="">Select State</option>
          {states.map(state => (
            <option key={state.id} value={state.id}>{state.name}</option>
          ))}
        </select>
        
        <select value={selectedDistrict} onChange={handleDistrictChange} disabled={!selectedState}>
          <option value="">Select District</option>
          {districts.map(district => (
            <option key={district.id} value={district.id}>{district.name}</option>
          ))}
        </select>

        <select value={selectedSubDistrict} onChange={handleSubDistrictChange} disabled={!selectedDistrict}>
          <option value="">Select Sub-District</option>
          {subDistricts.map(subDistrict => (
            <option key={subDistrict.id} value={subDistrict.id}>{subDistrict.name}</option>
          ))}
        </select>
      </div>
      
      <div className="villages">
        <h3>Villages in selected subdistrict:</h3>
        <ul>
          {villages.map(village => (
            <li key={village.id}>{village.name}</li>
          ))}
        </ul>
      </div>
      
      <div className="search">
        <input
          type="text"
          placeholder="Search villages"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <button onClick={handleSearch}>Search</button>
        <ul>
          {searchResults.map(village => (
            <li key={village.id}>{village.label}</li>
          ))}
        </ul>
      </div>
      
      <div className="chart">
        <BarChart width={600} height={300} data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar dataKey="count" fill="#8884d8" />
        </BarChart>
      </div>
    </div>
  );
};

export default Dashboard;