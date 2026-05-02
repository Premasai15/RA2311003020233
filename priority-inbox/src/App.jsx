import { useState, useEffect } from 'react';
import './App.css';

const API_URL = 'http://20.207.122.201/evaluation-service/notifications';
const WEIGHTS = { Placement: 3, Result: 2, Event: 1 };

function calculatePriority(type, timestampStr) {
  // Case-insensitive weight lookup
  const normalizedType = Object.keys(WEIGHTS).find(
    k => k.toLowerCase() === (type || '').toLowerCase()
  );
  const weight = normalizedType ? WEIGHTS[normalizedType] : 0;
  
  let recencyScore = 0;
  try {
    const date = new Date(timestampStr);
    if (!isNaN(date.getTime())) {
      // Use seconds since epoch for recency
      recencyScore = Math.floor(date.getTime() / 1000);
      
      // To keep weights dominant over a ~1.7B epoch, 
      // we can offset the recency from a more current date (e.g. 2026-01-01) 
      // or scale the weight by a larger constant. 
      // Using 10,000,000 as base multiplier ensures it acts as the primary sort key.
      const baseEpoch = Math.floor(new Date('2026-01-01').getTime() / 1000);
      recencyScore = Math.max(0, recencyScore - baseEpoch);
    }
  } catch (error) {
    console.error('Date parsing error', error);
  }
  
  // Requirement: Priority Score = (weight * 1000000) + recency_score
  return (weight * 10000000) + recencyScore;
}

function processNotifications(data) {
  // Handle different API payload structures gracefully
  let items = [];
  if (Array.isArray(data)) {
    items = data;
  } else if (data && typeof data === 'object') {
    if (Array.isArray(data.data)) items = data.data;
    else if (Array.isArray(data.notifications)) items = data.notifications;
    else items = [data]; // Fallback to single item array
  }

  // Parse and calculate priority
  const processed = items.map(notif => {
    // Graceful handling of different key casing from APIs
    const type = notif.type || notif.Type || 'Unknown';
    const timestamp = notif.timestamp || notif.Timestamp || '';
    const id = notif.id || notif.ID || 'N/A';
    const message = notif.message || notif.Message || '';
    
    return {
      id,
      type,
      message,
      timestamp,
      priorityScore: calculatePriority(type, timestamp),
    };
  }).filter(n => n.type !== 'Unknown' && n.timestamp !== '');

  // Sort by priorityScore descending
  processed.sort((a, b) => b.priorityScore - a.priorityScore);

  // Return all notifications as requested instead of slicing to top 10
  return processed;
}

function App() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchNotifs = async () => {
      try {
        setLoading(true);
        // Using AbortController for setting a timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);
        
        const response = await fetch('/evaluation-service/notifications', { 
          signal: controller.signal,
          headers: {
            'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiJwZzgzNDNAc3JtaXN0LmVkdS5pbiIsImV4cCI6MTc3NzcwNTAxOSwiaWF0IjoxNzc3NzA0MTE5LCJpc3MiOiJBZmZvcmQgTWVkaWNhbCBUZWNobm9sb2dpZXMgUHJpdmF0ZSBMaW1pdGVkIiwianRpIjoiMjYxMjI2YjctNjFhYS00ZDVmLTk0MmEtM2YwMWEzZjk0NTVmIiwibG9jYWxlIjoiZW4tSU4iLCJuYW1lIjoiZy5yLnByZW1hc2FpIGNob3dkYXJ5Iiwic3ViIjoiNjUzZDZkYjUtMWJlMS00MDQwLTgyYWItOGNlZWViMTA5OTM0In0sImVtYWlsIjoicGc4MzQzQHNybWlzdC5lZHUuaW4iLCJuYW1lIjoiZy5yLnByZW1hc2FpIGNob3dkYXJ5Iiwicm9sbE5vIjoicmEyMzExMDAzMDIwMjMzIiwiYWNjZXNzQ29kZSI6IlFrYnB4SCIsImNsaWVudElEIjoiNjUzZDZkYjUtMWJlMS00MDQwLTgyYWItOGNlZWViMTA5OTM0IiwiY2xpZW50U2VjcmV0IjoiUHhhcWRVc2pHQmZnd3BYUCJ9.AL-wQnbA0BXTFqavXJxZ111UqZKXRCVgk79sCd6q0kw'
          }
        });
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          if (response.status === 401) {
            throw new Error('HTTP 401 Unauthorized. The API endpoint requires Authentication (a token or login) to access.');
          }
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        setNotifications(processNotifications(data));
      } catch (err) {
        console.error('API Fetch failed:', err.message);
        setError(`Failed to fetch notifications: ${err.message}`);
        setNotifications([]);
      } finally {
        setLoading(false);
      }
    };

    fetchNotifs();
  }, []);

  const getTypeStyle = (type) => {
    switch (type.toLowerCase()) {
      case 'placement': return 'tag-placement';
      case 'result': return 'tag-result';
      case 'event': return 'tag-event';
      default: return '';
    }
  };

  const formatDate = (isoString) => {
    const d = new Date(isoString);
    return !isNaN(d.getTime()) ? d.toLocaleString() : isoString;
  };

  return (
    <div className="container">
      <header className="header">
        <h1>Priority Inbox</h1>
        <p>Sorted listing of all vital campus notifications</p>
      </header>

      {error && (
        <div className="error-banner">
          <span className="icon">⚠️</span> {error}
        </div>
      )}

      {loading ? (
        <div className="loader">
          <div className="spinner"></div>
          <p>Processing queue...</p>
        </div>
      ) : (
        <div className="notification-list">
          {notifications.length === 0 ? (
            <div className="empty-state">No notifications available.</div>
          ) : (
            notifications.map((notif, index) => (
              <div key={notif.id || index} className="notification-card">
                <div className="card-left">
                  <span className={`tag ${getTypeStyle(notif.type)}`}>
                    {notif.type}
                  </span>
                  <div className="message-container">
                    <p className="message">{notif.message}</p>
                    <p className="timestamp">{formatDate(notif.timestamp)}</p>
                  </div>
                </div>
                <div className="card-right">
                  <div className="score-badge">
                    <span className="score-label">Priority Score</span>
                    <span className="score-value">{notif.priorityScore.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default App;
