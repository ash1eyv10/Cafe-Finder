const map = L.map('map').setView([38.4496, -78.8689], 13);
const locatorPin = L.icon({
            iconUrl: "images/pin.png",
            iconSize: [24, 36],
            iconAnchor: [12, 36]
        });
const cafePin = L.icon({
            iconUrl: "images/locatorPin_espresso.png",
            iconSize: [24, 36],
            iconAnchor: [12, 36]
        });

let cafes = L.layerGroup().addTo(map);
let nationalBrands = ["starbucks", "panera", "dunkin", "dutch bros", "peet's", "tim hortons", "greenberry's coffee"];

// shows the map in the background of the website
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors' 
}).addTo(map);

// moves zoom in/out buttons
map.zoomControl.setPosition("topright");

// location button
const locateBtn = document.getElementById('locateBtn');
//status message
const stat = document.getElementById('statusMessage');
let userMarker = null;
locateBtn.addEventListener('click', () => {
    stat.textContent = "Locating...";
    navigator.geolocation.getCurrentPosition(position => {
        // reads user location
        let lat = position.coords.latitude;
        let lon = position.coords.longitude;
        // moves map to location
        map.setView([lat, lon], 17);
        // drop pin
        if (userMarker) {
            userMarker.remove();
            userMarker = null;
        }
        userMarker = L.marker([lat, lon], { icon: locatorPin}).addTo(map);
        stat.textContent = "Found!";
        findNearbyCafes(lat, lon);
    })
})

async function findNearbyCafes(userLat, userLon) {
    let search = encodeURIComponent(`[out:json][timeout:10];nwr["amenity"="cafe"](around:3200,${userLat},${userLon});out center;`);
    let url = "https://overpass-api.de/api/interpreter?data=" + search;

    try {
        stat.textContent = "Searching nearby cafes...";
        let response = await fetch(url);
        if (!response.ok) {
            // resorts to another system in case
            url = 'https://maps.mail.ru/osm/tools/overpass/api/interpreter?data=' + search;
            response = await fetch(url);
        }
        if (!response.ok) {
            // rechecks in case both servers are busy
            throw new Error("Server's are busy!");
        }
        const data = await response.json();
        console.log(data.elements);
        // clears each time a new search happens
        cafes.clearLayers();
        data.elements.forEach(element => {
            let name = element.tags?.name || "Unnamed Cafe";
            let cafeLat = element.lat || element.center?.lat;
            let cafeLon = element.lon || element.center?.lon;
            // in case of no lat/lon to skip the cafe
            if (!cafeLat || !cafeLon) {
                return;
            }
            let miles = calculateDistance(userLat, userLon, cafeLat, cafeLon);
            L.marker([cafeLat, cafeLon], { icon: cafePin}).addTo(cafes).bindPopup(`${name} - ${miles} miles away`).addEventListener('click', () => {
                displayCard(element.tags, miles);
            });

        });
        stat.textContent = "Found nearby cafes!"
    } catch (err) {
        console.error(err);
        stat.textContent = "Could not load cafes at the time, try again later!";
    }
}

function calculateDistance(userLat, userLon, cafeLat, cafeLon) {
    let userLocation = L.latLng(userLat, userLon);
    let cafeLocation = L.latLng(cafeLat, cafeLon);
    // calculates distance between user and cafe
    let distanceBetweenMiles = userLocation.distanceTo(cafeLocation) / 1609;
    // rounds to nearest 2 decimals
    return Math.round(distanceBetweenMiles * 100) / 100;
}

function displayCard(element, miles) {
    let family = false;
    let bakery = false; 
    // checking if family owned
    let lowerName = (element.tags?.name || "").toLowerCase();
    if (!(nationalBrands.some(brand => lowerName.includes(brand)))) {
        family = true;
    }
    // checking if bakery is involved in the cafe
    let lowerCuisine = (element.tags?.cuisine || "").toLowerCase();
    if (lowerCuisine.includes("bakery") ||
        lowerCuisine.includes("pastry") ||
        element.tags?.bakery === "yes") {
        bakery = true;
    }

    let cafeName = element.tags?.name || "Unnamed Cafe";
    let familyOwned = (family ? "Family-Owned" : "Brand");
    let averageCost = "$5.50 to $6.50";

    if (family) {
        averageCost = "$4.75 to $5.75";
    }

    let bakeryLabel = bakery ? "Bakery Included" : "Light snacks / check menu!";
}