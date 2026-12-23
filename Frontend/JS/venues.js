// ==========================================
// 1. College Venues
// ==========================================

const collegeVenues = {
    "main-hall": {
        name: "Main Hall",
        type: "Main Hall",
        description: "The main hall of the Faculty of Computers and Information.",
        keywords: ["main hall", "القاعة الكبرى"]
    },

    "lecture-hall-1": {
        name: "Lecture Hall 1",
        type: "Lecture Hall",
        description: "A lecture hall available for academic events and workshops.",
        keywords: ["lecture hall 1", "مدرج 1"]
    },

    "lecture-hall-2": {
        name: "Lecture Hall 2",
        type: "Lecture Hall",
        description: "A lecture hall available for academic events and workshops.",
        keywords: ["lecture hall 2", "مدرج 2"]
    },

    "physics-lab-1": {
        name: "Physics Lab 1",
        type: "Laboratory",
        description: "A physics laboratory inside the college.",
        keywords: ["physics lab 1", "معمل فيزياء 1"]
    },

    "physics-lab-2": {
        name: "Physics Lab 2",
        type: "Laboratory",
        description: "A physics laboratory inside the college.",
        keywords: ["physics lab 2", "معمل فيزياء 2"]
    }
};


// ==========================================
// 2. Get Saved Events
// ==========================================

function getVenueEvents() {

    try {

        const savedEvents = JSON.parse(
            localStorage.getItem("organizerEvents") || "[]"
        );

        return Array.isArray(savedEvents) ? savedEvents : [];

    } catch (error) {

        console.error("Unable to read saved events:", error);

        return [];
    }
}


// ==========================================
// 3. Get Events for Selected Venue
// ==========================================

function normalizeVenueName(value) {

    return String(value || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
}


function getEventsForVenue(venue) {

    const allEvents = getVenueEvents();

    const venueKeywords = venue.keywords.map(function(keyword) {

        return normalizeVenueName(keyword);

    });

    return allEvents.filter(function(event) {

        const eventLocation = normalizeVenueName(event.location);

        return venueKeywords.includes(eventLocation);

    });
}


// ==========================================
// 4. Display Events at Venue
// ==========================================

function displayVenueEvents(venueEvents) {

    const eventsContainer = document.createElement("div");

    eventsContainer.className = "venue-events";

    const eventsTitle = document.createElement("h3");

    eventsTitle.textContent = "Events at this Venue";

    eventsContainer.appendChild(eventsTitle);


    if (venueEvents.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.textContent =
            "No events are currently scheduled at this venue.";

        eventsContainer.appendChild(emptyMessage);

        return eventsContainer;
    }


    venueEvents.forEach(function(event) {

        const eventCard = document.createElement("div");

        eventCard.className = "venue-event-card";


        const eventName = document.createElement("h4");

        eventName.textContent = event.name || "Untitled Event";


        const eventCategory = document.createElement("p");

        eventCategory.textContent =
            "Category: " + (event.category || "Not specified");


        const eventDescription = document.createElement("p");

        eventDescription.textContent =
            event.description || "No description available.";


        eventCard.appendChild(eventName);

        eventCard.appendChild(eventCategory);

        eventCard.appendChild(eventDescription);

        eventsContainer.appendChild(eventCard);

    });


    return eventsContainer;
}


// ==========================================
// 5. Display Selected Venue
// ==========================================

function displayVenue(venueId) {

    const venue = collegeVenues[venueId];

    const venueDetails = document.getElementById("venueDetails");


    if (!venue || !venueDetails) {

        return;
    }


    venueDetails.innerHTML = "";


    const venueTitle = document.createElement("h2");

    venueTitle.textContent = venue.name;


    const venueType = document.createElement("p");

    venueType.textContent = "Type: " + venue.type;


    const venueDescription = document.createElement("p");

    venueDescription.textContent = venue.description;


    venueDetails.appendChild(venueTitle);

    venueDetails.appendChild(venueType);

    venueDetails.appendChild(venueDescription);


    const venueEvents = getEventsForVenue(venue);

    const eventsSection = displayVenueEvents(venueEvents);


    venueDetails.appendChild(eventsSection);
}


// ==========================================
// 6. Venue Map Markers
// ==========================================

const venueMarkers = document.querySelectorAll(".map-marker");


venueMarkers.forEach(function(marker) {

    marker.addEventListener("click", function() {

        venueMarkers.forEach(function(item) {

            item.classList.remove("active");

        });


        this.classList.add("active");


        const venueId = this.dataset.venue;

        displayVenue(venueId);

    });

});


// ==========================================
// 7. College Location API
// ==========================================

const LOCATION_CACHE_KEY = "collegeLocationCache";

const LOCATION_CACHE_DURATION = 7 * 24 * 60 * 60 * 1000;


function getCachedCollegeLocation() {

    try {

        const cachedData = JSON.parse(
            localStorage.getItem(LOCATION_CACHE_KEY) || "null"
        );

        if (!cachedData || !cachedData.timestamp || !cachedData.location) {

            return null;
        }


        const cacheAge = Date.now() - cachedData.timestamp;

        if (cacheAge > LOCATION_CACHE_DURATION) {

            localStorage.removeItem(LOCATION_CACHE_KEY);

            return null;
        }


        return cachedData.location;

    } catch (error) {

        console.error("Unable to read location cache:", error);

        return null;
    }
}


function saveCollegeLocation(locationData) {

    try {

        const cacheData = {

            timestamp: Date.now(),

            location: locationData

        };


        localStorage.setItem(
            LOCATION_CACHE_KEY,
            JSON.stringify(cacheData)
        );

    } catch (error) {

        console.error("Unable to save location cache:", error);
    }
}


// ==========================================
// 8. Display College Location
// ==========================================

function displayCollegeLocation(locationData) {

    const resultElement = document.getElementById(
        "collegeLocationResult"
    );

    if (!resultElement) {

        return;
    }


    resultElement.innerHTML = "";


    const locationCard = document.createElement("div");

    locationCard.className = "location-card";


    const locationTitle = document.createElement("h3");

    locationTitle.textContent = locationData.display_name;


    const latitude = document.createElement("p");

    latitude.textContent = "Latitude: " + locationData.lat;


    const longitude = document.createElement("p");

    longitude.textContent = "Longitude: " + locationData.lon;


    const source = document.createElement("p");

    source.textContent = "Data Source: OpenStreetMap";


    const attribution = document.createElement("p");

    attribution.textContent = "© OpenStreetMap contributors";


    const sourceLink = document.createElement("a");

    sourceLink.href = "https://www.openstreetmap.org/copyright";

    sourceLink.target = "_blank";

    sourceLink.rel = "noopener noreferrer";

    sourceLink.textContent = "Copyright and license";


    locationCard.appendChild(locationTitle);

    locationCard.appendChild(latitude);

    locationCard.appendChild(longitude);

    locationCard.appendChild(source);

    locationCard.appendChild(attribution);

    locationCard.appendChild(sourceLink);


    resultElement.appendChild(locationCard);
}


// ==========================================
// 9. Find College Location
// ==========================================

async function getCollegeLocation() {

    const statusElement = document.getElementById(
        "collegeLocationStatus"
    );

    const resultElement = document.getElementById(
        "collegeLocationResult"
    );


    if (!statusElement || !resultElement) {

        return;
    }


    statusElement.textContent = "Finding college location...";

    resultElement.innerHTML = "";


    // Check cached location first

    const cachedLocation = getCachedCollegeLocation();


    if (cachedLocation) {

        statusElement.textContent =
            "College location loaded successfully!";

        displayCollegeLocation(cachedLocation);

        return;
    }


    const searchQueries = [

        "Faculty of Computers and Information Damanhour University",

        "Damanhour University Egypt"

    ];


    try {

        let locationData = null;


        for (let i = 0; i < searchQueries.length; i++) {

            // Wait before sending the fallback request

            if (i > 0) {

                await new Promise(function(resolve) {

                    setTimeout(resolve, 1100);

                });
            }


            const url = new URL(
                "https://nominatim.openstreetmap.org/search"
            );


            url.searchParams.append("q", searchQueries[i]);

            url.searchParams.append("format", "jsonv2");

            url.searchParams.append("limit", "1");

            url.searchParams.append("addressdetails", "1");


            const response = await fetch(url);


            if (!response.ok) {

                throw new Error(
                    "Unable to connect to the location API."
                );
            }


            const data = await response.json();


            if (data.length > 0) {

                locationData = data[0];

                break;
            }
        }


        if (!locationData) {

            statusElement.textContent =
                "College location was not found.";

            return;
        }


        saveCollegeLocation(locationData);


        statusElement.textContent =
            "College location found successfully!";


        displayCollegeLocation(locationData);


    } catch (error) {

        statusElement.textContent =
            "Unable to load college location. Please try again.";

        console.error("Location API Error:", error);
    }
}


// ==========================================
// 10. Location Button
// ==========================================

const locationButton = document.getElementById(
    "getCollegeLocationBtn"
);


if (locationButton) {

    locationButton.addEventListener(
        "click",
        getCollegeLocation
    );

}