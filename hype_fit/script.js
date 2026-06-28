// Global variables
let map;
let marker;
let polyline;
let watchId = null;
let startTime = null;
let elapsedTime = 0;
let isRunning = false;
let runPoints = [];
let lastPosition = null;

// DOM Elements
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const stopBtn = document.getElementById('stopBtn');
const durationEl = document.getElementById('duration');
const distanceEl = document.getElementById('distance');
const paceEl = document.getElementById('pace');
const currentLocationEl = document.getElementById('currentLocation');
const signalStrengthEl = document.getElementById('signalStrength');
const runHistoryEl = document.getElementById('runHistory');

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    initializeMap();
    setupEventListeners();
    loadRunHistory();
});

// Initialize Leaflet map
function initializeMap() {
    // Create map centered at a default location
    map = L.map('map').setView([51.505, -0.09], 13);
    
    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    
    // Add a marker for current position
    marker = L.marker([51.505, -0.09]).addTo(map);
    
    // Add polyline for run path
    polyline = L.polyline([], {color: '#ff6b6b', weight: 4}).addTo(map);
    
    // Update map view to current location if available
    updateMapLocation();
}

// Setup event listeners
function setupEventListeners() {
    startBtn.addEventListener('click', startRun);
    pauseBtn.addEventListener('click', pauseRun);
    stopBtn.addEventListener('click', stopRun);
}

// Start the run tracking
function startRun() {
    if (isRunning) return;
    
    // Reset values
    elapsedTime = 0;
    runPoints = [];
    lastPosition = null;
    
    // Start GPS tracking
    if (navigator.geolocation) {
        watchId = navigator.geolocation.watchPosition(
            handlePositionUpdate,
            handleError,
            {
                enableHighAccuracy: true,
                maximumAge: 1000,
                timeout: 10000
            }
        );
        
        // Update UI
        isRunning = true;
        startBtn.disabled = true;
        pauseBtn.disabled = false;
        stopBtn.disabled = false;
        
        // Start timer
        startTime = Date.now() - elapsedTime;
        updateTimer();
        setInterval(updateTimer, 1000);
        
        // Show loading message
        currentLocationEl.textContent = "Tracking...";
        signalStrengthEl.textContent = "Searching...";
    } else {
        alert("Geolocation is not supported by this browser.");
    }
}

// Pause the run tracking
function pauseRun() {
    if (!isRunning) return;
    
    isRunning = false;
    clearInterval(updateTimer);
    
    // Stop GPS tracking
    if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
    }
    
    // Update UI
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    stopBtn.disabled = false;
}

// Stop the run tracking
function stopRun() {
    if (!isRunning && !pauseBtn.disabled) return;
    
    isRunning = false;
    clearInterval(updateTimer);
    
    // Stop GPS tracking
    if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
    }
    
    // Save run data
    saveRunData();
    
    // Update UI
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    stopBtn.disabled = true;
    
    // Reset timer
    resetTimer();
    
    // Clear map
    runPoints = [];
    polyline.setLatLngs([]);
    marker.setLatLng([51.505, -0.09]);
    
    // Show no location message
    currentLocationEl.textContent = "Location not available";
    signalStrengthEl.textContent = "No signal";
}

// Handle GPS position updates
function handlePositionUpdate(position) {
    const lat = position.coords.latitude;
    const lng = position.coords.longitude;
    const accuracy = position.coords.accuracy;
    
    // Update marker position
    marker.setLatLng([lat, lng]);
    
    // Add point to run path
    runPoints.push([lat, lng]);
    polyline.setLatLngs(runPoints);
    
    // Update map view to follow marker
    map.setView([lat, lng], 15);
    
    // Update stats
    updateStats(position);
    
    // Update location info
    currentLocationEl.textContent = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    signalStrengthEl.textContent = `${accuracy.toFixed(1)}m accuracy`;
    
    // Update last known position
    lastPosition = position;
}

// Handle GPS errors
function handleError(error) {
    switch(error.code) {
        case error.PERMISSION_DENIED:
            currentLocationEl.textContent = "Location access denied";
            break;
        case error.POSITION_UNAVAILABLE:
            currentLocationEl.textContent = "Location information unavailable";
            break;
        case error.TIMEOUT:
            currentLocationEl.textContent = "Location request timed out";
            break;
        default:
            currentLocationEl.textContent = "An unknown error occurred";
            break;
    }
    signalStrengthEl.textContent = "Error";
}

// Update statistics
function updateStats(position) {
    // Calculate distance (simple approximation)
    let distance = 0;
    
    if (lastPosition && runPoints.length > 1) {
        const prevLat = lastPosition.coords.latitude;
        const prevLng = lastPosition.coords.longitude;
        const currentLat = position.coords.latitude;
        const currentLng = position.coords.longitude;
        
        // Simple distance calculation (in kilometers)
        const R = 6371; // Earth radius in km
        const dLat = deg2rad(currentLat - prevLat);
        const dLon = deg2rad(currentLng - prevLng);
        const a = 
            Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(deg2rad(prevLat)) * Math.cos(deg2rad(currentLat)) * 
            Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        distance = R * c;
    }
    
    // Update distance (accumulate over time)
    const totalDistance = calculateTotalDistance();
    distanceEl.textContent = `${totalDistance.toFixed(2)} km`;
    
    // Update pace
    const durationSeconds = elapsedTime / 1000;
    if (durationSeconds > 0) {
        const paceMinutes = (durationSeconds / 60) / totalDistance;
        const minutes = Math.floor(paceMinutes);
        const seconds = Math.round((paceMinutes - minutes) * 60);
        paceEl.textContent = `${minutes}:${seconds.toString().padStart(2, '0')} min/km`;
    } else {
        paceEl.textContent = "0:00 min/km";
    }
}

// Helper function to convert degrees to radians
function deg2rad(deg) {
    return deg * (Math.PI/180);
}

// Calculate total distance from run points
function calculateTotalDistance() {
    let totalDistance = 0;
    
    if (runPoints.length < 2) return 0;
    
    // Use the first point as reference
    const startLat = runPoints[0][0];
    const startLng = runPoints[0][1];
    
    // Calculate cumulative distance
    for (let i = 1; i < runPoints.length; i++) {
        const lat1 = runPoints[i-1][0];
        const lng1 = runPoints[i-1][1];
        const lat2 = runPoints[i][0];
        const lng2 = runPoints[i][1];
        
        const R = 6371; // Earth radius in km
        const dLat = deg2rad(lat2 - lat1);
        const dLon = deg2rad(lng2 - lng1);
        const a = 
            Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
            Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        const distance = R * c;
        
        totalDistance += distance;
    }
    
    return totalDistance;
}

// Update timer display
function updateTimer() {
    if (!isRunning) return;
    
    elapsedTime = Date.now() - startTime;
    
    const hours = Math.floor(elapsedTime / (1000 * 60 * 60));
    const minutes = Math.floor((elapsedTime % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((elapsedTime % (1000 * 60)) / 1000);
    
    durationEl.textContent = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// Reset timer
function resetTimer() {
    elapsedTime = 0;
    durationEl.textContent = "00:00:00";
    distanceEl.textContent = "0.00 km";
    paceEl.textContent = "0:00 min/km";
}

// Save run data to localStorage
function saveRunData() {
    const runData = {
        id: Date.now(),
        date: new Date().toISOString(),
        duration: elapsedTime,
        distance: calculateTotalDistance(),
        points: runPoints
    };
    
    // Get existing runs
    let runs = JSON.parse(localStorage.getItem('hypeFitRuns') || '[]');
    
    // Add new run
    runs.unshift(runData);
    
    // Keep only last 10 runs
    if (runs.length > 10) {
        runs = runs.slice(0, 10);
    }
    
    // Save back to localStorage
    localStorage.setItem('hypeFitRuns', JSON.stringify(runs));
    
    // Update history display
    loadRunHistory();
}

// Load run history from localStorage
function loadRunHistory() {
    const runs = JSON.parse(localStorage.getItem('hypeFitRuns') || '[]');
    
    if (runs.length === 0) {
        runHistoryEl.innerHTML = '<div class="empty-state">No runs recorded yet</div>';
        return;
    }
    
    runHistoryEl.innerHTML = '';
    
    runs.forEach(run => {
        const runDate = new Date(run.date);
        const duration = run.duration;
        const hours = Math.floor(duration / (1000 * 60 * 60));
        const minutes = Math.floor((duration % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((duration % (1000 * 60)) / 1000);
        const durationStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        const runCard = document.createElement('div');
        runCard.className = 'run-card';
        runCard.innerHTML = `
            <h3>Run #${run.id.toString().slice(-4)}</h3>
            <p><i class="fas fa-calendar"></i> ${runDate.toLocaleDateString()}</p>
            <p><i class="fas fa-clock"></i> ${durationStr}</p>
            <p><i class="fas fa-route"></i> ${(run.distance).toFixed(2)} km</p>
            <div class="run-stats">
                <span><i class="fas fa-tachometer-alt"></i> ${(run.distance > 0 ? (run.duration / 60000 / run.distance).toFixed(2) : 0)} min/km</span>
                <span><i class="fas fa-map-marker-alt"></i> ${run.points.length} points</span>
            </div>
        `;
        
        runHistoryEl.appendChild(runCard);
    });
}

// Update map location
function updateMapLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            function(position) {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                map.setView([lat, lng], 15);
                marker.setLatLng([lat, lng]);
            },
            function() {
                // Fallback to default location if geolocation fails
                map.setView([51.505, -0.09], 13);
            }
        );
    }
}
