document.addEventListener('DOMContentLoaded', () => {
    const startButton = document.getElementById('start-tracking');
    const stopButton = document.getElementById('stop-tracking');
    const distanceElement = document.getElementById('distance');
    const durationElement = document.getElementById('duration');

    let map, marker, watchId, totalDistance = 0, startTime;

    function initMap() {
        map = L.map('map').setView([51.505, -0.09], 13);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {}).addTo(map);
    }

    function startTracking() {
        if (!navigator.geolocation) {
            alert('Geolocation is not supported by your browser.');
            return;
        }
        startTime = Date.now();
        watchId = navigator.geolocation.watchPosition(updatePosition, handleError);
        startButton.disabled = true;
        stopButton.disabled = false;
    }

    function stopTracking() {
        navigator.geolocation.clearWatch(watchId);
        const duration = Math.round((Date.now() - startTime) / 1000);
        durationElement.textContent = duration;
        startButton.disabled = false;
        stopButton.disabled = true;
        saveData(totalDistance, duration);
        totalDistance = 0;
    }

    function updatePosition(position) {
        const { latitude, longitude } = position.coords;
        if (!marker) {
            marker = L.marker([latitude, longitude]).addTo(map);
        } else {
            const prevLatLng = marker.getLatLng();
            const currentLatLng = L.latLng(latitude, longitude);
            totalDistance += prevLatLng.distanceTo(currentLatLng);
            distanceElement.textContent = Math.round(totalDistance);
            marker.setLatLng(currentLatLng);
        }
        map.setView([latitude, longitude]);
    }

    function handleError(error) {
        console.error('Error occurred:', error.message);
    }

    function saveData(distance, duration) {
        fetch('/track', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ latitude: 0, longitude: 0, distance, duration })
        }).then(response => response.json())
          .then(data => console.log(data))
          .catch(error => console.error('Error saving data:', error));
    }

    initMap();
    startButton.addEventListener('click', startTracking);
    stopButton.addEventListener('click', stopTracking);
});
