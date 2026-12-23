const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.onsubmit = async function(event) {

        event.preventDefault();

        console.log("Registration submission started");

        const password = document.getElementById("password");
        const confirmPassword = document.getElementById("confirmPassword");
        const passwordError = document.getElementById("passwordError");
        const successMessage = document.getElementById("successMessage");

        if (password.value !== confirmPassword.value) {
            passwordError.textContent = "Passwords do not match!";
            successMessage.textContent = "";
            return;
        }

        const student = {
            fullname: document.getElementById("fullname").value.trim(),
            email: document.getElementById("email").value.trim(),
            student_id: document.getElementById("studentId").value.trim(),
            password: password.value
        };

        try {

            const response = await fetch(
                "http://127.0.0.1:8000/api/accounts/register/",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(student)
                }
            );

            const data = await response.json();

            if (!response.ok) {

                const errorMessage = Object.values(data)
                    .flat()
                    .join(" ");

                passwordError.textContent =
                    errorMessage || "Registration failed!";

                successMessage.textContent = "";
                return;
            }

            passwordError.textContent = "";

            successMessage.textContent = "Account created successfully!";

registerForm.reset();

window.location.assign("/Frontend/login.html");

        } catch (error) {

            passwordError.textContent =
                "Unable to connect to the server. Please try again.";

            successMessage.textContent = "";

            console.error("Registration Error:", error);
        }
    };
}

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();

        const loginEmail = document.getElementById("email").value.trim();
        const loginPassword = document.getElementById("password").value;

        try {

            const response = await fetch(
                "http://127.0.0.1:8000/api/accounts/login/",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email: loginEmail,
                        password: loginPassword
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {

                alert(
                    data.non_field_errors?.join(" ") ||
                    "Invalid email or password."
                );

                return;
            }

            localStorage.setItem("authToken", data.token);

            const student = {
                id: data.user.id,
                fullname: data.user.fullname,
                email: data.user.email,
                studentId: data.user.student_id,
                role: data.user.role
            };

            localStorage.setItem(
                "currentStudent",
                JSON.stringify(student)
            );

            alert("Login successful!");

            if (student.role === "student") {
                window.location.assign("student-dashboard.html");

            } else if (student.role === "organizer") {
                window.location.assign("organizer-dashboard.html");

            } else if (student.role === "admin") {
                window.location.assign("admin-dashboard.html");
            }

        } catch (error) {

            console.error("Login Error:", error);

            alert("Unable to connect to the server. Please try again.");
        }

    });

}


const savedStudent = localStorage.getItem("currentStudent");

let currentStudent = savedStudent
    ? JSON.parse(savedStudent)
    : null;

// Clear the API session when the user logs out from any dashboard.
document.querySelectorAll('a[href="login.html"]').forEach(link => {
    link.addEventListener("click", () => {
        localStorage.removeItem("authToken");
        localStorage.removeItem("currentStudent");
    });
});

let allRegistrations = JSON.parse(
    localStorage.getItem("eventRegistrations") || "[]"
);

let registeredEvents = allRegistrations.filter(function(registration) {
    return currentStudent &&
        String(registration.studentId) === String(currentStudent.studentId);
});

let organizerEvents = [];
let allApiEvents = [];
let apiRegistrations = [];

const defaultEvents = [
    { id: "1", name: "Scientific Conference" },
    { id: "2", name: "University Sports Day" },
    { id: "3", name: "University Job Fair" }
];


const eventModal = document.getElementById("eventModal");
const modalTitle = document.getElementById("modalTitle");
const modalDescription = document.getElementById("modalDescription");
const closeModal = document.getElementById("closeModal");

function openEventModal(eventCard, button) {
    if (!eventModal || !modalTitle || !modalDescription) {
        return;
    }

    const title = eventCard.querySelector("h3");
    const description = button.dataset.description || "";

    modalTitle.textContent = title
        ? title.textContent
        : "Event Details";

    modalDescription.textContent = description;

    eventModal.style.display = "flex";
}

if (closeModal && eventModal) {
    closeModal.addEventListener("click", function() {
        eventModal.style.display = "none";
    });

    eventModal.addEventListener("click", function(event) {
        if (event.target === eventModal) {
            eventModal.style.display = "none";
        }
    });
}

const registeredEventsCount = document.getElementById(
    "registeredEventsCount"
);

const registeredEventsList = document.getElementById(
    "registeredEventsList"
);

const noRegisteredEvents = document.getElementById(
    "noRegisteredEvents"
);

function displayRegisteredEvents() {
    if (!registeredEventsList) {
        return;
    }

    registeredEventsList.innerHTML = "";

    if (registeredEvents.length === 0) {
        if (noRegisteredEvents) {
            noRegisteredEvents.style.display = "block";
            registeredEventsList.appendChild(noRegisteredEvents);
        }
    } else {
        if (noRegisteredEvents) {
            noRegisteredEvents.style.display = "none";
        }

        registeredEvents.forEach(function(registration) {
            const eventItem = document.createElement("div");
            eventItem.classList.add("registered-event-item");
            eventItem.dataset.registrationId = String(registration.id);

            const eventTitle = document.createElement("span");
            eventTitle.textContent = registration.eventName;
            // Generate QR Code for student registration
const qrContainer = document.createElement("div");
qrContainer.classList.add("student-qr-code");

if (registration.referenceCode && typeof QRCode !== "undefined") {
    new QRCode(qrContainer, {
        text: registration.referenceCode,
        width: 160,
        height: 160,
        correctLevel: QRCode.CorrectLevel.M
    });
} else {
    qrContainer.textContent = "QR Code unavailable";
}

            const cancelButton = document.createElement("button");
            cancelButton.type = "button";
            cancelButton.textContent = "Cancel Registration";
            cancelButton.classList.add("cancel-registration-btn");

            eventItem.appendChild(eventTitle);
            eventItem.appendChild(qrContainer);
            eventItem.appendChild(cancelButton);
            registeredEventsList.appendChild(eventItem);

            cancelButton.addEventListener("click", function() {
                allRegistrations = allRegistrations.filter(function(item) {
                    return !(
                        String(item.studentId) === String(registration.studentId) &&
                        String(item.eventId) === String(registration.eventId)
                    );
                });

                localStorage.setItem(
                    "eventRegistrations",
                    JSON.stringify(allRegistrations)
                );

                registeredEvents = allRegistrations.filter(function(item) {
                    return currentStudent &&
                        String(item.studentId) === String(currentStudent.studentId);
                });

                displayRegisteredEvents();
                updateStudentEventButtons();
                updateOrganizerParticipantsCount();
            });
        });
    }

    updateRegistrationCount();
}

function updateRegistrationCount() {
    if (registeredEventsCount) {
        registeredEventsCount.textContent = registeredEvents.length;
    }
}


function updateStudentEventButtons() {
    const registerButtons = document.querySelectorAll(
        ".register-event-btn"
    );

    registerButtons.forEach(function(button) {
        const eventCard = button.closest(".student-event-card");

        if (!eventCard) {
            return;
        }

        const eventId = eventCard.dataset.eventId;

        const alreadyRegistered = registeredEvents.some(function(registration) {
            return String(registration.eventId) === String(eventId);
        });

        if (alreadyRegistered) {
            button.textContent = "Registered";
            button.disabled = true;
        } else {
            button.textContent = "Register Now";
            button.disabled = false;
        }
    });
}



function registerStudentForEvent(eventCard) {
    if (!currentStudent) {
        alert("Please login first!");
        return;
    }

    const eventId = eventCard.dataset.eventId;
    const eventTitle = eventCard.querySelector("h3");

    if (!eventTitle) {
        return;
    }

    const eventName = eventTitle.textContent;

    const alreadyRegistered = registeredEvents.some(function(registration) {
        return String(registration.eventId) === String(eventId);
    });

    if (alreadyRegistered) {
        alert("You are already registered for this event!");
        return;
    }

    const newRegistration = {
        eventId: eventId,
        eventName: eventName,
        studentId: currentStudent.studentId,
        studentName: currentStudent.fullname,
        email: currentStudent.email
    };

    allRegistrations.push(newRegistration);

    localStorage.setItem(
        "eventRegistrations",
        JSON.stringify(allRegistrations)
    );

    registeredEvents.push(newRegistration);

    displayRegisteredEvents();
    updateStudentEventButtons();
    updateOrganizerParticipantsCount();

    alert("You have successfully registered for " + eventName);
}

const availableEventsList = document.getElementById(
    "availableEventsList"
);

if (availableEventsList) {
    availableEventsList.addEventListener("click", function(event) {
        const viewButton = event.target.closest(".view-details-btn");
        const registerButton = event.target.closest(".register-event-btn");

        if (viewButton) {
            const eventCard = viewButton.closest(".student-event-card");

            if (eventCard) {
                openEventModal(eventCard, viewButton);
            }
        }

        if (registerButton && !registerButton.disabled) {
            const eventCard = registerButton.closest(".student-event-card");

            if (eventCard) {
                registerStudentForEvent(eventCard);
            }
        }
    });
}


function displayAvailableOrganizerEvents() {
    if (!availableEventsList) {
        return;
    }

    const oldEventCards = availableEventsList.querySelectorAll(
    ".student-event-card"
);

oldEventCards.forEach(function(card) {
    card.remove();
});
    const emptyMessage = document.getElementById("noAvailableEvents");
    if (emptyMessage) emptyMessage.style.display = organizerEvents.length ? "none" : "block";

    organizerEvents.forEach(function(event) {
        const eventCard = document.createElement("div");

        eventCard.classList.add(
            "student-event-card",
            "organizer-student-event-card"
        );

        eventCard.dataset.eventId = String(event.id);

        const eventTitle = document.createElement("h3");
        eventTitle.textContent = event.name;

        const eventCategory = document.createElement("p");
        eventCategory.textContent = "Category: " + event.category;

        const eventDescription = document.createElement("p");
        eventDescription.textContent = event.description;

        const eventDate = document.createElement("p");
        eventDate.textContent = "Date: " + event.date;

        const eventLocation = document.createElement("p");
        eventLocation.textContent = "Location: " + event.location;

        const viewButton = document.createElement("button");
        viewButton.type = "button";
        viewButton.textContent = "View Details";
        viewButton.classList.add("view-details-btn");
        viewButton.dataset.description = event.description;

        const registerButton = document.createElement("button");
        registerButton.type = "button";
        registerButton.textContent = "Register Now";
        registerButton.classList.add("register-event-btn");

        eventCard.appendChild(eventTitle);
        eventCard.appendChild(eventCategory);
        eventCard.appendChild(eventDescription);
        eventCard.appendChild(eventDate);
        eventCard.appendChild(eventLocation);
        eventCard.appendChild(viewButton);
        eventCard.appendChild(registerButton);

        availableEventsList.appendChild(eventCard);
    });

    updateStudentEventButtons();
}

function updateUpcomingEventsCount() {
    const upcomingEventsCount = document.getElementById(
        "upcomingEventsCount"
    );

    if (!upcomingEventsCount) {
        return;
    }

    const today = new Date().toISOString().split("T")[0];

    const upcomingEvents = organizerEvents.filter(function(event) {
        return event.date >= today;
    });

    upcomingEventsCount.textContent = upcomingEvents.length;
}

const studentWelcome = document.getElementById("studentWelcome");

if (studentWelcome && currentStudent) {
    studentWelcome.textContent = "Welcome, " + currentStudent.fullname + "!";
}

const adminEventsList = document.getElementById("adminEventsList");
const adminCertificatesList = document.getElementById("adminCertificatesList");
const totalStudentsElement = document.getElementById("totalStudents");
const totalEventsElement = document.getElementById("totalEvents");
const totalRegistrationsElement = document.getElementById("totalRegistrations");
const totalCertificatesElement = document.getElementById("totalCertificates");

function getAllEvents() {
    const savedOrganizerEvents = JSON.parse(
        localStorage.getItem("organizerEvents") || "[]"
    );

    return [
        ...defaultEvents.map(function(event) {
            return {
                id: String(event.id),
                name: event.name,
                category: event.category || "University Event",
                date: event.date || "",
                location: event.location || "",
                isOrganizerEvent: false
            };
        }),
        ...savedOrganizerEvents.map(function(event) {
            return {
                id: String(event.id),
                name: event.name,
                category: event.category,
                date: event.date,
                location: event.location,
                isOrganizerEvent: true
            };
        })
    ];
}

function getSavedRegistrations() {
    return JSON.parse(
        localStorage.getItem("eventRegistrations") || "[]"
    );
}

function displayAdminStatistics() {
    // Statistics are populated from API responses in refreshApiData().
    if (totalStudentsElement && currentStudent?.role !== "admin") totalStudentsElement.textContent = "0";
    if (totalEventsElement) totalEventsElement.textContent = allApiEvents.length;
    if (totalRegistrationsElement) totalRegistrationsElement.textContent = apiRegistrations.length;
}


function displayAdminEvents() {
    if (!adminEventsList) return;
    adminEventsList.innerHTML = "";
    if (!allApiEvents.length) {
        adminEventsList.textContent = "No events available.";
        return;
    }

    allApiEvents.forEach(event => {
        const card = document.createElement("div");
        card.className = "admin-event-card";
        card.dataset.eventId = event.id;
        const title = document.createElement("h3");
        title.textContent = event.name;
        const category = document.createElement("p");
        category.textContent = `Category: ${event.category || "—"}`;
        const status = document.createElement("p");
        status.textContent = `Approval status: ${event.status}`;
        const date = document.createElement("p");
        date.textContent = `Date: ${event.date || "—"}`;
        const organizer = document.createElement("p");
        organizer.textContent = `Organizer: ${event.organizer_name || "—"}`;
        card.append(title, category, status, date, organizer);

        if (event.status === "pending") {
            const approve = document.createElement("button");
            approve.type = "button";
            approve.textContent = "Approve";
            approve.className = "api-approve-event-btn";
            const reject = document.createElement("button");
            reject.type = "button";
            reject.textContent = "Reject";
            reject.className = "api-reject-event-btn";
            card.append(approve, reject);
        }
        adminEventsList.appendChild(card);
    });
}

if (adminEventsList) {
    adminEventsList.addEventListener("click", function(event) {
        const eventCard = event.target.closest(".admin-event-card");

        if (!eventCard) {
            return;
        }

        const eventId = eventCard.dataset.eventId;

        
if (event.target.classList.contains("admin-edit-event-btn")) {
    const savedEvents = JSON.parse(
        localStorage.getItem("organizerEvents") || "[]"
    );

    const selectedEvent = savedEvents.find(function(item) {
        return String(item.id) === String(eventId);
    });

    if (!selectedEvent) {
        return;
    }

    const newName = prompt(
        "Enter the new event name:",
        selectedEvent.name
    );

    if (newName === null || newName.trim() === "") {
        return;
    }

    selectedEvent.name = newName.trim();

    localStorage.setItem(
        "organizerEvents",
        JSON.stringify(savedEvents)
    );

    organizerEvents = savedEvents;

    const registrations = getSavedRegistrations();

    registrations.forEach(function(registration) {
        if (String(registration.eventId) === String(eventId)) {
            registration.eventName = selectedEvent.name;
        }
    });

    localStorage.setItem(
        "eventRegistrations",
        JSON.stringify(registrations)
    );

    allRegistrations = registrations;

    registeredEvents = allRegistrations.filter(function(item) {
        return currentStudent &&
            String(item.studentId) === String(currentStudent.studentId);
    });

    displayAdminEvents();
    displayAdminCertificates();
    displayAdminStatistics();

    displayAvailableOrganizerEvents();
    displayRegisteredEvents();
    updateStudentEventButtons();

    displayOrganizerEvents();
    displayOrganizerParticipants();
    displayAttendanceList();

    alert("Event updated successfully!");
}


        if (event.target.classList.contains("admin-delete-event-btn")) {
            const confirmDelete = confirm(
                "Deleting this event will also delete its registrations and attendance records. Continue?"
            );

            if (!confirmDelete) {
                return;
            }

            const savedEvents = JSON.parse(
                localStorage.getItem("organizerEvents") || "[]"
            ).filter(function(item) {
                return String(item.id) !== eventId;
            });

            const registrations = getSavedRegistrations().filter(function(item) {
                return String(item.eventId) !== eventId;
            });

            const attendanceRecords = JSON.parse(
                localStorage.getItem("attendanceRecords") || "[]"
            ).filter(function(item) {
                return String(item.eventId) !== eventId;
            });

            localStorage.setItem("organizerEvents", JSON.stringify(savedEvents));
            localStorage.setItem("eventRegistrations", JSON.stringify(registrations));
            localStorage.setItem("attendanceRecords", JSON.stringify(attendanceRecords));

            
            allRegistrations = registrations;

            organizerEvents = savedEvents;
allRegistrations = registrations;

registeredEvents = allRegistrations.filter(function(item) {
    return currentStudent &&
        String(item.studentId) === String(currentStudent.studentId);
});

displayAdminEvents();
displayAdminCertificates();
displayAdminStatistics();

displayAvailableOrganizerEvents();
displayRegisteredEvents();
updateStudentEventButtons();

displayOrganizerEvents();
displayOrganizerParticipants();
displayAttendanceList();

updateUpcomingEventsCount();
updateOrganizerParticipantsCount();

alert("Event deleted successfully!");
        }
    });
}

const adminStudentsList = document.getElementById("adminStudentsList");

function displayAdminStudents() {
    if (!adminStudentsList) {
        return;
    }

    adminStudentsList.innerHTML = "";

    const students = JSON.parse(
        localStorage.getItem("registeredStudents") || "[]"
    );

    if (students.length === 0) {
        adminStudentsList.textContent = "No registered students found.";
        displayAdminStatistics();
        return;
    }

    students.forEach(function(student) {
        const studentCard = document.createElement("div");
        studentCard.classList.add("admin-student-card");
        studentCard.dataset.studentId = student.studentId;

        const studentName = document.createElement("h3");
        studentName.textContent = student.fullname;

        const studentId = document.createElement("p");
        studentId.textContent = "Student ID: " + student.studentId;

        const studentEmail = document.createElement("p");
        studentEmail.textContent = "Email: " + student.email;

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.textContent = "Remove Student";

        removeButton.addEventListener("click", function() {
            const confirmRemove = confirm(
                "Are you sure you want to remove " +
                student.fullname + "?"
            );

            if (!confirmRemove) {
                return;
            }

            const updatedStudents = JSON.parse(
                localStorage.getItem("registeredStudents") || "[]"
            ).filter(function(item) {
                return String(item.studentId) !== String(student.studentId);
            });

            allRegistrations = getSavedRegistrations().filter(function(item) {
                return String(item.studentId) !== String(student.studentId);
            });

            let attendanceRecords = JSON.parse(
                localStorage.getItem("attendanceRecords") || "[]"
            ).filter(function(item) {
                return String(item.studentId) !== String(student.studentId);
            });

            localStorage.setItem(
                "registeredStudents",
                JSON.stringify(updatedStudents)
            );

            localStorage.setItem(
                "eventRegistrations",
                JSON.stringify(allRegistrations)
            );

            localStorage.setItem(
                "attendanceRecords",
                JSON.stringify(attendanceRecords)
            );

            if (
                currentStudent &&
                String(currentStudent.studentId) === String(student.studentId)
            ) {
                localStorage.removeItem("currentStudent");
                currentStudent = null;
                registeredEvents = [];
            }

            displayAdminStudents();
            displayAdminStatistics();
            displayAdminCertificates();
            displayOrganizerParticipants();
            displayAttendanceList();
            updateOrganizerParticipantsCount();

            alert("Student removed successfully!");
        });

        studentCard.appendChild(studentName);
        studentCard.appendChild(studentId);
        studentCard.appendChild(studentEmail);
        studentCard.appendChild(removeButton);

        adminStudentsList.appendChild(studentCard);
    });

    displayAdminStatistics();
}


function displayAdminCertificates() {
    if (!adminCertificatesList) {
        return;
    }

    adminCertificatesList.innerHTML = "";

    const events = getAllEvents();
    const registrations = getSavedRegistrations();

    events.forEach(function(event) {
        const participants = registrations.filter(function(registration) {
            return String(registration.eventId) === String(event.id);
        });

        const eventGroup = document.createElement("div");
        eventGroup.classList.add("certificate-event-group");
        eventGroup.dataset.eventId = event.id;

        const eventTitle = document.createElement("h3");
        eventTitle.textContent = event.name;

        const participantCount = document.createElement("p");
        participantCount.textContent =
            "Registered Participants: " + participants.length;

        const participantsContainer = document.createElement("div");
        participantsContainer.classList.add("certificate-participants");

        if (participants.length === 0) {
            participantsContainer.textContent =
                "No participants registered yet.";
        } else {
            participants.forEach(function(participant) {
                const participantItem = document.createElement("p");
                participantItem.textContent =
                    participant.studentName + " - " + participant.email;

                participantsContainer.appendChild(participantItem);
            });
        }

        const printButton = document.createElement("button");
        printButton.type = "button";
        printButton.textContent = "Print All Certificates";
        printButton.classList.add("print-all-certificates-btn");
        printButton.disabled = participants.length === 0;

        eventGroup.appendChild(eventTitle);
        eventGroup.appendChild(participantCount);
        eventGroup.appendChild(participantsContainer);
        eventGroup.appendChild(printButton);

        adminCertificatesList.appendChild(eventGroup);
    });

    displayAdminStatistics();
}

function printEventCertificates(eventGroup) {

    const eventId = eventGroup.dataset.eventId;
    const events = getAllEvents();

    const selectedEvent = events.find(function(item) {
        return String(item.id) === String(eventId);
    });

    if (!selectedEvent) {
        alert("Event not found.");
        return;
    }

    const participants = getSavedRegistrations().filter(function(registration) {
        return String(registration.eventId) === String(eventId);
    });

    if (participants.length === 0) {
        alert("There are no registered participants for this event.");
        return;
    }

    let printContainer = document.getElementById(
        "certificatePrintContainer"
    );

    if (!printContainer) {
        printContainer = document.createElement("div");
        printContainer.id = "certificatePrintContainer";
        document.body.appendChild(printContainer);
    }

    printContainer.innerHTML = "";

    participants.forEach(function(participant) {

        const certificate = document.createElement("div");
        certificate.classList.add("printable-certificate");

        const innerBorder = document.createElement("div");
        innerBorder.classList.add("certificate-inner-border");
        const logos = document.createElement("div");
        logos.classList.add("certificate-logos");

        const collegeLogo = document.createElement("img");
        collegeLogo.src = "images/college-logo.jpg";
        collegeLogo.alt = "Faculty Logo";

        collegeLogo.onerror = function() {
            collegeLogo.style.display = "none";
        };

        const universityLogo = document.createElement("img");
        universityLogo.src = "images/university-logo.jpg";
        universityLogo.alt = "University Logo";

        universityLogo.onerror = function() {
            universityLogo.style.display = "none";
        };

        logos.appendChild(collegeLogo);
        logos.appendChild(universityLogo);
        const heading = document.createElement("h1");
        heading.textContent = "CERTIFICATE OF PARTICIPATION";

        const subtitle = document.createElement("p");
        subtitle.classList.add("certificate-subtitle");
        subtitle.textContent = "This certificate is proudly presented to";

        const studentName = document.createElement("h2");
        studentName.classList.add("certificate-student-name");
        studentName.textContent = participant.studentName;
        const description = document.createElement("p");
        description.classList.add("certificate-description");
        description.textContent =
            "In recognition of attending and participating in";

            const eventName = document.createElement("h3");
        eventName.classList.add("certificate-event-name");
        eventName.textContent = selectedEvent.name;

        const closing = document.createElement("p");
        closing.classList.add("certificate-closing");
        closing.textContent =
            "Thank you for your valuable participation.";

        const bottomSection = document.createElement("div");
        bottomSection.classList.add("certificate-bottom");

        const signature = document.createElement("div");
        signature.classList.add("certificate-signature");

        const signatureLine = document.createElement("div");
        signatureLine.classList.add("signature-line");

        const signatureText = document.createElement("p");
        signatureText.textContent = "Authorized Signature";

        signature.appendChild(signatureLine);
        signature.appendChild(signatureText);

        const seal = document.createElement("div");
        seal.classList.add("certificate-seal");
        seal.textContent = "OFFICIAL";

        bottomSection.appendChild(signature);
        bottomSection.appendChild(seal);

        const issueDate = document.createElement("p");
        issueDate.classList.add("certificate-date");
        issueDate.textContent =
            "Issued on: " + new Date().toLocaleDateString();

        innerBorder.appendChild(logos);
        innerBorder.appendChild(heading);
        innerBorder.appendChild(subtitle);
        innerBorder.appendChild(studentName);
        innerBorder.appendChild(description);
        innerBorder.appendChild(eventName);
        innerBorder.appendChild(closing);
        innerBorder.appendChild(bottomSection);
        innerBorder.appendChild(issueDate);

        certificate.appendChild(innerBorder);

        printContainer.appendChild(certificate);
    });

    let printStyle = document.getElementById("certificatePrintStyle");

    if (!printStyle) {

        printStyle = document.createElement("style");
        printStyle.id = "certificatePrintStyle";

        printStyle.textContent = `

            #certificatePrintContainer {
                display: none;
            }

            @media print {

                @page {
                    size: A4 landscape;
                    margin: 8mm;
                }

                body.printing-certificates > *:not(#certificatePrintContainer) {
                    display: none !important;
                }

                body.printing-certificates #certificatePrintContainer {
                    display: block !important;
                    width: 100%;
                }

                .printable-certificate {
                    width: 100%;
                    height: 190mm;
                    box-sizing: border-box;
                    padding: 8mm;
                    background: #FDFBF5 !important;
                    color: #173B67;
                    font-family: Georgia, serif;
                    text-align: center;
                    border: 5px double #173B67;
                    page-break-after: always;
                    position: relative;
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }

                .printable-certificate:last-child {
                    page-break-after: auto;
                }

                .certificate-inner-border {
                    height: 100%;
                    box-sizing: border-box;
                    border: 2px solid #A87924;
                    padding: 8mm 15mm;
                    position: relative;
                }

                .certificate-logos {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 5mm;
                }

                .certificate-logos img {
                    width: 27mm;
                    height: 27mm;
                    object-fit: contain;
                }

                .printable-certificate h1 {
                    font-size: 27pt;
                    color: #173B67;
                    margin: 5mm 0;
                    letter-spacing: 2px;
                }

                .certificate-subtitle {
                    font-size: 14pt;
                    margin: 5mm 0;
                    color: #64748B;
                }

                .certificate-student-name {
                    font-size: 32pt;
                    color: #A87924;
                    margin: 7mm 0;
                }

                .certificate-description {
                    font-size: 14pt;
                    margin: 5mm 0;
                }

                .certificate-event-name {
                    display: inline-block;
                    font-size: 20pt;
                    color: #173B67;
                    border: 2px solid #A87924;
                    padding: 4mm 12mm;
                    margin: 5mm 0;
                }

                .certificate-closing {
                    font-size: 13pt;
                    margin: 5mm 0;
                    color: #64748B;
                }

                .certificate-bottom {
                    display: flex;
                    justify-content: space-around;
                    align-items: center;
                    margin-top: 9mm;
                }

                .certificate-signature {
                    width: 55mm;
                    text-align: center;
                }

                .signature-line {
                    border-top: 1px solid #173B67;
                    margin-bottom: 3mm;
                }

                .certificate-signature p {
                    font-size: 11pt;
                }

                .certificate-seal {
                    width: 25mm;
                    height: 25mm;
                    border: 3px double #A87924;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #A87924;
                    font-size: 10pt;
                    font-weight: bold;
                }

                .certificate-date {
                    font-size: 10pt;
                    color: #64748B;
                    margin-top: 5mm;
                }
            }
        `;

        document.head.appendChild(printStyle);
    }

    document.body.classList.add("printing-certificates");

    window.addEventListener("afterprint", function cleanupCertificates() {

        document.body.classList.remove("printing-certificates");
        printContainer.innerHTML = "";

    }, { once: true });

    window.print();
}


const addEventBtn = document.getElementById("addEventBtn");
const organizerEventForm = document.getElementById("organizerEventForm");
const cancelEventBtn = document.getElementById("cancelEventBtn");
const organizerEventList = document.getElementById("organizerEventsList");
const organizerEventsCount = document.getElementById("organizerEventsCount");
const eventDateInput = document.getElementById("eventDate");
if (eventDateInput) eventDateInput.min = getLocalDateString();

if (addEventBtn && organizerEventForm) {
    addEventBtn.addEventListener("click", function() {
        organizerEventForm.hidden = false;
    });
}

if (cancelEventBtn && organizerEventForm) {
    cancelEventBtn.addEventListener("click", function() {
        editingEventId = null;

        organizerEventForm.reset();
        organizerEventForm.hidden = true;
    });
}


function displayOrganizerEvents() {
    if (!organizerEventList) {
        return;
    }

    const savedCards = organizerEventList.querySelectorAll(
        ".saved-organizer-event-card"
    );

    savedCards.forEach(function(card) {
        card.remove();
    });
    const emptyMessage = document.getElementById("noOrganizerEvents");
    if (emptyMessage) emptyMessage.style.display = organizerEvents.length ? "none" : "block";

    organizerEvents.forEach(function(event) {
        const eventCard = document.createElement("div");

        eventCard.classList.add(
            "organizer-event-card",
            "saved-organizer-event-card"
        );

        eventCard.dataset.eventId = event.id;

        const eventTitle = document.createElement("h3");
        eventTitle.textContent = event.name;

        const eventCategory = document.createElement("p");
        eventCategory.textContent = "Category: " + event.category;

        const eventDescription = document.createElement("p");
        eventDescription.textContent = "Description: " + event.description;

        const eventDate = document.createElement("p");
        eventDate.textContent = "Date: " + event.date;

        const eventLocation = document.createElement("p");
        eventLocation.textContent = "Location: " + event.location;

        const eventStatus = document.createElement("p");
        const today = getLocalDateString();
        const scheduleStatus = event.date >= today ? "Upcoming" : "Completed";
        eventStatus.textContent = `Approval: ${event.status} | ${scheduleStatus}`;

        const actions = document.createElement("div");
        actions.classList.add("event-actions");

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.classList.add("edit-event-btn");

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.classList.add("delete-event-btn");

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        eventCard.appendChild(eventTitle);
        eventCard.appendChild(eventCategory);
        eventCard.appendChild(eventDescription);
        eventCard.appendChild(eventDate);
        eventCard.appendChild(eventLocation);
        eventCard.appendChild(eventStatus);
        eventCard.appendChild(actions);

        organizerEventList.appendChild(eventCard);
    });

    updateOrganizerStatistics();
    loadOrganizerEventOptions();
    loadAttendanceEventOptions();
    displayOrganizerParticipants();
    displayAttendanceList();
}

function updateOrganizerStatistics() {
    if (!organizerEventList) {
        return;
    }

    const today = new Date().toISOString().split("T")[0];

    const totalCount = organizerEvents.length;

    const upcomingCount = organizerEvents.filter(function(event) {
        return event.date >= today;
    }).length;

    const completedCount = organizerEvents.filter(function(event) {
        return event.date < today;
    }).length;

    if (organizerEventsCount) {
        organizerEventsCount.textContent = totalCount;
    }

    const upcomingElement = document.getElementById(
        "organizerUpcomingCount"
    );

    if (upcomingElement) {
        upcomingElement.textContent = upcomingCount;
    }

    const completedElement = document.getElementById(
        "organizerCompletedCount"
    );

    if (completedElement) {
        completedElement.textContent = completedCount;
    }
}

let editingEventId = null;
if (organizerEventForm) {
    organizerEventForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const eventData = {
            name: document.getElementById("eventName").value.trim(),
            category: document.getElementById("eventCategory").value,
            description: document.getElementById("eventDescription").value.trim(),
            date: document.getElementById("eventDate").value,
            location: document.getElementById("eventLocation").value.trim()
        };

        if (editingEventId !== null) {

            organizerEvents = organizerEvents.map(function(item) {
                if (String(item.id) === String(editingEventId)) {
                    return {
                        ...item,
                        ...eventData
                    };
                }

                return item;
            });

            const registrations = getSavedRegistrations();

            registrations.forEach(function(registration) {
                if (String(registration.eventId) === String(editingEventId)) {
                    registration.eventName = eventData.name;
                }
            });

            localStorage.setItem(
                "eventRegistrations",
                JSON.stringify(registrations)
            );

            allRegistrations = registrations;

            editingEventId = null;

            alert("Event updated successfully!");

        } else {

            const newEvent = {
                id: Date.now(),
                ...eventData
            };

            organizerEvents.push(newEvent);

            alert("Event added successfully!");
        }

        localStorage.setItem(
            "organizerEvents",
            JSON.stringify(organizerEvents)
        );

        displayOrganizerEvents();
        displayAvailableOrganizerEvents();
        displayRegisteredEvents();
        displayAdminEvents();
        displayAdminCertificates();
        displayAdminStatistics();

        organizerEventForm.reset();
        organizerEventForm.hidden = true;

        updateUpcomingEventsCount();
    });
}

if (organizerEventList) {
    organizerEventList.addEventListener("click", function(event) {

        // Edit Event
        const editButton = event.target.closest(".edit-event-btn");

        if (editButton) {
            const eventCard = editButton.closest(
                ".saved-organizer-event-card"
            );

            if (!eventCard) {
                return;
            }

            const eventId = eventCard.dataset.eventId;

            const selectedEvent = organizerEvents.find(function(item) {
                return String(item.id) === String(eventId);
            });

            if (!selectedEvent) {
                return;
            }

            editingEventId = selectedEvent.id;

            document.getElementById("eventName").value =
                selectedEvent.name;

            document.getElementById("eventCategory").value =
                selectedEvent.category;

            document.getElementById("eventDescription").value =
                selectedEvent.description;

            document.getElementById("eventDate").value =
                selectedEvent.date;

            document.getElementById("eventLocation").value =
                selectedEvent.location;

            organizerEventForm.hidden = false;

            organizerEventForm.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

            return;
        }

        // Delete Event
        const deleteButton = event.target.closest(".delete-event-btn");

        if (!deleteButton) {
            return;
        }

        const eventCard = deleteButton.closest(
            ".saved-organizer-event-card"
        );

        if (!eventCard) {
            return;
        }

        const eventId = eventCard.dataset.eventId;

        const confirmDelete = confirm(
            "Are you sure you want to delete this event?"
        );

        if (!confirmDelete) {
            return;
        }

        organizerEvents = organizerEvents.filter(function(item) {
            return String(item.id) !== String(eventId);
        });

        allRegistrations = getSavedRegistrations().filter(function(item) {
            return String(item.eventId) !== String(eventId);
        });

        let attendanceRecords = JSON.parse(
            localStorage.getItem("attendanceRecords") || "[]"
        );

        attendanceRecords = attendanceRecords.filter(function(item) {
            return String(item.eventId) !== String(eventId);
        });

        localStorage.setItem(
            "organizerEvents",
            JSON.stringify(organizerEvents)
        );

        localStorage.setItem(
            "eventRegistrations",
            JSON.stringify(allRegistrations)
        );

        localStorage.setItem(
            "attendanceRecords",
            JSON.stringify(attendanceRecords)
        );

        registeredEvents = allRegistrations.filter(function(item) {
            return currentStudent &&
                String(item.studentId) === String(currentStudent.studentId);
        });

        displayOrganizerEvents();
        displayAvailableOrganizerEvents();
        displayRegisteredEvents();
        updateStudentEventButtons();
        updateUpcomingEventsCount();

        displayAdminEvents();
        displayAdminCertificates();
        displayAdminStatistics();

        updateOrganizerParticipantsCount();

        alert("Event deleted successfully!");

    });
}

const organizerEventSelect = document.getElementById(
    "organizerEventSelect"
);

const organizerParticipantsList = document.getElementById(
    "organizerParticipantsList"
);

const organizerParticipantsCount = document.getElementById(
    "organizerParticipantsCount"
);

function loadOrganizerEventOptions() {
    if (!organizerEventSelect) {
        return;
    }

    const selectedValue = organizerEventSelect.value;

    organizerEventSelect.innerHTML =
        '<option value="">Select an Event</option>';

    const allEvents = organizerEvents.map(event => ({ id: String(event.id), name: event.name }));

    allEvents.forEach(function(event) {
        const option = document.createElement("option");

        option.value = event.id;
        option.textContent = event.name;

        organizerEventSelect.appendChild(option);
    });

    if (allEvents.some(function(event) {
        return event.id === selectedValue;
    })) {
        organizerEventSelect.value = selectedValue;
    }
}

function displayOrganizerParticipants() {
    if (!organizerEventSelect || !organizerParticipantsList) {
        return;
    }

    const selectedEventId = organizerEventSelect.value;

    organizerParticipantsList.innerHTML = "";

    if (selectedEventId === "") {
        organizerParticipantsList.textContent =
            "Please select an event.";

        return;
    }

    const participants = apiRegistrations.filter(function(registration) {
        return String(registration.event) === String(selectedEventId) && registration.status === "registered";
    });

    if (participants.length === 0) {
        organizerParticipantsList.textContent =
            "No participants registered yet.";
    } else {
        participants.forEach(function(participant) {
            const participantItem = document.createElement("div");
            participantItem.classList.add("participant-item");

            const studentName = document.createElement("p");
            studentName.textContent =
                "Student Name: " + participant.student_name;

            const studentEmail = document.createElement("p");
            studentEmail.textContent =
                "Email: " + participant.student_email;

            participantItem.appendChild(studentName);
            participantItem.appendChild(studentEmail);

            organizerParticipantsList.appendChild(participantItem);
        });
    }
}

function updateOrganizerParticipantsCount() {
    if (!organizerParticipantsCount) return;
    const eventIds = new Set(organizerEvents.map(event => String(event.id)));
    const count = apiRegistrations.filter(reg => eventIds.has(String(reg.event)) && reg.status === "registered").length;
    organizerParticipantsCount.textContent = String(count);
}

if (organizerEventSelect) {
    organizerEventSelect.addEventListener(
        "change",
        displayOrganizerParticipants
    );
}


const attendanceEventSelect = document.getElementById(
    "attendanceEventSelect"
);

const attendanceList = document.getElementById("attendanceList");

const saveAttendanceBtn = document.getElementById("saveAttendanceBtn");


function loadAttendanceEventOptions() {
    if (!attendanceEventSelect) {
        return;
    }

    const selectedValue = attendanceEventSelect.value;

    attendanceEventSelect.innerHTML =
        '<option value="">Select an Event</option>';

    const allEvents = organizerEvents.map(event => ({
        id: String(event.id),
        name: event.name
    }));

    allEvents.forEach(function(event) {
        const option = document.createElement("option");

        option.value = event.id;
        option.textContent = event.name;

        attendanceEventSelect.appendChild(option);
    });

    if (allEvents.some(function(event) {
        return event.id === selectedValue;
    })) {
        attendanceEventSelect.value = selectedValue;
    }
}



function displayAttendanceList() {
    if (!attendanceEventSelect || !attendanceList) {
        return;
    }

    const selectedEventId = attendanceEventSelect.value;

    attendanceList.innerHTML = "";

    if (selectedEventId === "") {
        attendanceList.textContent =
            "Please select an event to manage attendance.";

        return;
    }

    const registrations = JSON.parse(
        localStorage.getItem("eventRegistrations") || "[]"
    );

    const participants = registrations.filter(function(registration) {
       return String(registration.eventId) === String(selectedEventId);
    });

    if (participants.length === 0) {
        attendanceList.textContent =
            "No students registered for this event yet.";

        return;
    }

    const attendanceRecords = JSON.parse(
        localStorage.getItem("attendanceRecords") || "[]"
    );

    participants.forEach(function(participant) {
        const studentRow = document.createElement("div");
        studentRow.classList.add("attendance-student");

        const studentName = document.createElement("span");

        studentName.textContent =
            participant.studentName + " - " + participant.email;

        const attendanceLabel = document.createElement("label");

        const attendanceCheckbox = document.createElement("input");

        attendanceCheckbox.type = "checkbox";
        attendanceCheckbox.classList.add("attendance-checkbox");

        attendanceCheckbox.dataset.studentId = participant.studentId;
        attendanceCheckbox.dataset.eventId = selectedEventId;

        const savedRecord = attendanceRecords.find(function(record) {
           return (
                String(record.eventId) === String(selectedEventId) &&
                String(record.studentId) === String(participant.studentId)
            );
        });

        if (savedRecord && savedRecord.status === "Present") {
            attendanceCheckbox.checked = true;
        }

        attendanceLabel.appendChild(attendanceCheckbox);
        attendanceLabel.appendChild(
            document.createTextNode(" Present")
        );

        studentRow.appendChild(studentName);
        studentRow.appendChild(attendanceLabel);

        attendanceList.appendChild(studentRow);
    });
}


function saveAttendance() {
    if (!attendanceEventSelect || !attendanceList) {
        return;
    }

    const selectedEventId = attendanceEventSelect.value;

    if (selectedEventId === "") {
        alert("Please select an event first!");
        return;
    }

    const checkboxes = attendanceList.querySelectorAll(
        ".attendance-checkbox"
    );

    if (checkboxes.length === 0) {
        alert("There are no students to record attendance for!");
        return;
    }

    let attendanceRecords = JSON.parse(
        localStorage.getItem("attendanceRecords") || "[]"
    );

    checkboxes.forEach(function(checkbox) {
        const studentId = checkbox.dataset.studentId;

        attendanceRecords = attendanceRecords.filter(function(record) {
            return !(
                String(record.eventId) === String(selectedEventId) &&
                String(record.studentId) === String(studentId)
            );
        });

        const attendanceRecord = {
            eventId: selectedEventId,
            studentId: studentId,
            status: checkbox.checked ? "Present" : "Absent"
        };

        attendanceRecords.push(attendanceRecord);
    });

    localStorage.setItem(
        "attendanceRecords",
        JSON.stringify(attendanceRecords)
    );

    alert("Attendance saved successfully!");
}


if (attendanceEventSelect) {
    attendanceEventSelect.addEventListener(
        "change",
        displayAttendanceList
    );
}

if (saveAttendanceBtn) {
    saveAttendanceBtn.addEventListener(
        "click",
        saveAttendance
    );
}


displayAvailableOrganizerEvents();
displayRegisteredEvents();
updateStudentEventButtons();
updateUpcomingEventsCount();

displayAdminEvents();
displayAdminCertificates();
displayAdminStatistics();
displayAdminStudents();

displayOrganizerEvents();
loadOrganizerEventOptions();
loadAttendanceEventOptions();
updateOrganizerParticipantsCount();
displayOrganizerParticipants();
displayAttendanceList();

if (adminCertificatesList) {
    adminCertificatesList.addEventListener("click", function(event) {

        const printButton = event.target.closest(
            ".print-all-certificates-btn"
        );

        if (!printButton) {
            return;
        }

        const eventGroup = printButton.closest(
            ".certificate-event-group"
        );

        if (eventGroup) {
            printEventCertificates(eventGroup);
        }

    });
}
/* =========================
   UniEvents API Integration
   ========================= */
const API_BASE_URL = "http://127.0.0.1:8000/api/accounts";

function getAuthHeaders(json = true) {
    const headers = { "Authorization": `Token ${localStorage.getItem("authToken") || ""}` };
    if (json) headers["Content-Type"] = "application/json";
    return headers;
}

async function apiRequest(path, options = {}) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: { ...getAuthHeaders(options.body !== undefined), ...(options.headers || {}) }
    });
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (_) { data = text; }
    if (!response.ok) {
        const message = data && typeof data === "object"
            ? Object.values(data).flat().join(" ")
            : "The request could not be completed.";
        throw new Error(message || `Request failed (${response.status}).`);
    }
    return data;
}

function mapApiRegistration(item) {
    return {
        id: item.id,
        eventId: String(item.event),
        eventName: item.event_name,
        studentId: String(item.student),
        studentName: item.student_name,
        email: item.student_email,
        referenceCode: item.reference_code,
        status: item.status,
        attended: item.attended,
        registeredAt: item.registered_at
    };
}

function mapApiEvent(item) {
    return {
        ...item,
        id: String(item.id),
        eventId: String(item.id),
        isOrganizerEvent: true
    };
}

function toApiDateTime(localValue) {
    if (!localValue) return null;
    const date = new Date(localValue);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function toLocalDateTimeInput(apiValue) {
    if (!apiValue) return "";
    const date = new Date(apiValue);
    if (Number.isNaN(date.getTime())) return "";
    const pad = value => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getLocalDateString(date = new Date()) {
    const pad = value => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function refreshApiData() {
    if (!currentStudent || !localStorage.getItem("authToken")) return;
    try {
        const [eventsData, registrationsData] = await Promise.all([
            apiRequest("/events/"),
            apiRequest("/registrations/")
        ]);
        const events = eventsData.map(mapApiEvent);
        allApiEvents = events;
        apiRegistrations = registrationsData;
        allRegistrations = registrationsData
            .filter(item => item.status === "registered")
            .map(mapApiRegistration);
        registeredEvents = allRegistrations.filter(item =>
            String(item.studentId) === String(currentStudent.id)
        );
        organizerEvents = currentStudent.role === "organizer"
            ? events
            : events.filter(item => item.status === "approved");

        if (availableEventsList) displayAvailableOrganizerEvents();
        displayRegisteredEvents();
        updateStudentEventButtons();
        updateUpcomingEventsCount();
        if (organizerEventList) {
            displayOrganizerEvents();
            if (organizerEventSelect?.value) await loadApiParticipants(organizerEventSelect.value);
            if (attendanceEventSelect?.value) await loadApiAttendance(attendanceEventSelect.value);
        }
        if (adminEventsList) displayAdminEvents();
        if (adminCertificatesList) await refreshAdminCertificatesFromApi();
        if (adminStudentsList) await refreshAdminUsersFromApi();
        if (document.getElementById("certificatesList")) await refreshStudentCertificatesFromApi();
        displayAdminStatistics();
        updateOrganizerParticipantsCount();
    } catch (error) {
        console.error("API loading error:", error);
        if (!window.__unievApiLoadWarned) {
            window.__unievApiLoadWarned = true;
            alert(`Could not load project data from the API: ${error.message}`);
        }
    }
}


async function refreshStudentCertificatesFromApi() {
    const list = document.getElementById("certificatesList");
    const count = document.getElementById("myCertificatesCount");

    if (!list) return;

    const certificates = await apiRequest("/certificates/");

    console.log("Student Certificates:", certificates);

    list.innerHTML = "";
    if (count) count.textContent = String(certificates.length);
    if (!certificates.length) {
        list.textContent = "You don't have any certificates yet.";
        return;
    }
    certificates.forEach(certificate => {
        const item = document.createElement("div");
        item.className = "student-certificate-item";
        const title = document.createElement("h3");
        title.textContent = certificate.event_name;
        const number = document.createElement("p");
        number.textContent = `Certificate number: ${certificate.certificate_number}`;
        const issued = document.createElement("p");
        issued.textContent = `Issued: ${new Date(certificate.issued_at).toLocaleDateString()}`;
        item.append(title, number, issued);
        list.appendChild(item);
    });
}

async function refreshAdminCertificatesFromApi() {
    const certificates = await apiRequest("/certificates/");
    const registrations = await apiRequest("/registrations/");
    const issuedIds = new Set(certificates.map(c => String(c.registration)));
    const eligible = registrations.filter(r => r.attended && r.status === "registered");
    if (totalCertificatesElement) totalCertificatesElement.textContent = String(certificates.length);
    if (!adminCertificatesList) return;
    adminCertificatesList.innerHTML = "";
    if (!eligible.length) {
        adminCertificatesList.textContent = "No attended participants are available for certificates yet.";
        return;
    }
    eligible.forEach(reg => {
        const row = document.createElement("div");
        row.className = "certificate-participant-row";
        const label = document.createElement("span");
        label.textContent = `${reg.student_name} — ${reg.event_name}`;
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = issuedIds.has(String(reg.id)) ? "Issued" : "Issue Certificate";
        button.disabled = issuedIds.has(String(reg.id));
        button.dataset.registrationId = reg.id;
        button.className = "api-issue-certificate-btn";
        row.append(label, button);
        if (issuedIds.has(String(reg.id))) {
            const certificate = certificates.find(c => String(c.registration) === String(reg.id));
            const printButton = document.createElement("button");
            printButton.type = "button";
            printButton.textContent = "Print Certificate";
            printButton.className = "api-print-certificate-btn";
            printButton.dataset.certificateId = certificate.id;
            printButton.dataset.studentName = certificate.student_name || reg.student_name;
            printButton.dataset.eventName = certificate.event_name || reg.event_name;
            printButton.dataset.certificateNumber = certificate.certificate_number;
            printButton.dataset.issuedAt = certificate.issued_at;
            row.appendChild(printButton);
        }
        adminCertificatesList.appendChild(row);
    });
    if (totalCertificatesElement) totalCertificatesElement.textContent = certificates.length;
}

async function refreshAdminUsersFromApi() {
    const users = await apiRequest("/admin/users/");
    if (!adminStudentsList) return;
    adminStudentsList.innerHTML = "";
    users.forEach(user => {
        const card = document.createElement("div");
        card.className = "admin-student-card";
        const details = document.createElement("p");
        details.textContent = `${user.first_name} ${user.last_name} — ${user.email} — ${user.role} — ${user.is_active ? "Active" : "Inactive"}`;
        const role = document.createElement("select");
        ["student", "organizer", "admin"].forEach(value => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value;
            role.appendChild(option);
        });
        role.value = user.role;
        role.dataset.userId = user.id;
        role.className = "api-user-role";
        const active = document.createElement("input");
        active.type = "checkbox";
        active.checked = user.is_active;
        active.dataset.userId = user.id;
        active.className = "api-user-active";
        const save = document.createElement("button");
        save.type = "button";
        save.textContent = "Save User";
        save.dataset.userId = user.id;
        save.className = "api-save-user-btn";
        card.append(details, role, active, document.createTextNode(" Active "), save);
        adminStudentsList.appendChild(card);
    });
    if (totalStudentsElement) totalStudentsElement.textContent = users.filter(u => u.role === "student").length;
}

// Student event registration: intercept before legacy localStorage handlers.
if (availableEventsList) {
    availableEventsList.addEventListener("click", async function(event) {
        const button = event.target.closest(".register-event-btn");
        if (!button) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const card = button.closest(".student-event-card");
        if (!card) return;
        button.disabled = true;
        try {
            await apiRequest("/registrations/", {
                method: "POST",
                body: JSON.stringify({ event: Number(card.dataset.eventId) })
            });
            alert("Registration completed successfully.");
            await refreshApiData();
        } catch (error) {
            alert(error.message);
            button.disabled = false;
        }
    }, true);
}

// Cancel a student's registration through the API.
if (registeredEventsList) {
    registeredEventsList.addEventListener("click", async function(event) {
        const button = event.target.closest(".cancel-registration-btn");
        if (!button) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const item = button.closest(".registered-event-item");
        const registrationId = item?.dataset.registrationId;
        const registration = registeredEvents.find(r => String(r.id) === String(registrationId));
        if (!registration) return;
        if (!confirm("Cancel this event registration?")) return;
        try {
            await apiRequest(`/registrations/${registration.id}/cancel/`, { method: "POST" });
            await refreshApiData();
        } catch (error) { alert(error.message); }
    }, true);
}

// Organizer create/update event.
if (organizerEventForm) {
    organizerEventForm.addEventListener("submit", async function(event) {
        event.preventDefault();
        event.stopImmediatePropagation();
        const payload = {
            name: document.getElementById("eventName").value.trim(),
            category: document.getElementById("eventCategory").value,
            description: document.getElementById("eventDescription").value.trim(),
            date: document.getElementById("eventDate").value,
            start_time: document.getElementById("eventStartTime")?.value || null,
            end_time: document.getElementById("eventEndTime")?.value || null,
            location: document.getElementById("eventLocation").value.trim(),
            capacity: Number(document.getElementById("eventCapacity")?.value || 1),
            registration_deadline: toApiDateTime(document.getElementById("registrationDeadline")?.value)
        };
        const deadlineInput = document.getElementById("registrationDeadline")?.value;
        const eventStartValue = payload.date && payload.start_time ? `${payload.date}T${payload.start_time}` : null;
        if (deadlineInput && eventStartValue && new Date(deadlineInput) > new Date(eventStartValue)) {
            alert("Registration deadline must be before the event start time.");
            return;
        }
        if (payload.date && payload.date < getLocalDateString()) {
            alert("Event date cannot be in the past.");
            return;
        }
        try {
            const editing = editingEventId !== null;
            await apiRequest(editing ? `/events/${editingEventId}/` : "/events/", {
                method: editing ? "PATCH" : "POST",
                body: JSON.stringify(payload)
            });
            editingEventId = null;
            organizerEventForm.reset();
            organizerEventForm.hidden = true;
            alert(editing ? "Event updated and submitted for approval." : "Event submitted for admin approval.");
            await refreshApiData();
        } catch (error) { alert(error.message); }
    }, true);
}

// Organizer edit/delete actions.
if (organizerEventList) {
    organizerEventList.addEventListener("click", async function(event) {
        const edit = event.target.closest(".edit-event-btn");
        const remove = event.target.closest(".delete-event-btn");
        if (!edit && !remove) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const card = event.target.closest(".saved-organizer-event-card");
        const id = card?.dataset.eventId;
        const selected = organizerEvents.find(item => String(item.id) === String(id));
        if (!selected) return;
        if (edit) {
            editingEventId = selected.id;
            ["eventName", "eventCategory", "eventDescription", "eventDate", "eventLocation"].forEach((field, index) => {
                const input = document.getElementById(field);
                if (input) input.value = [selected.name, selected.category, selected.description, selected.date, selected.location][index] || "";
            });
            if (document.getElementById("eventStartTime")) document.getElementById("eventStartTime").value = selected.start_time || "";
            if (document.getElementById("eventEndTime")) document.getElementById("eventEndTime").value = selected.end_time || "";
            if (document.getElementById("eventCapacity")) document.getElementById("eventCapacity").value = selected.capacity || 1;
            if (document.getElementById("registrationDeadline")) document.getElementById("registrationDeadline").value = toLocalDateTimeInput(selected.registration_deadline);
            organizerEventForm.hidden = false;
            organizerEventForm.scrollIntoView({ behavior: "smooth", block: "start" });
            return;
        }
        if (!confirm("Cancel this event? Registered students will be notified.")) return;
        try {
            await apiRequest(`/events/${id}/`, { method: "DELETE" });
            await refreshApiData();
            alert("Event cancelled successfully.");
        } catch (error) { alert(error.message); }
    }, true);
}

// Refresh participants and attendance using API records.
async function loadApiParticipants(eventId) {
    if (!eventId || !organizerParticipantsList) return;
    try {
        const rows = await apiRequest("/registrations/");
        const participants = rows.filter(r => String(r.event) === String(eventId) && r.status === "registered");
        organizerParticipantsList.innerHTML = "";
        participants.forEach(p => {
            const row = document.createElement("div");
            row.className = "participant-item";
            row.textContent = `${p.student_name} — ${p.student_email}`;
            organizerParticipantsList.appendChild(row);
        });
        if (!participants.length) organizerParticipantsList.textContent = "No participants registered yet.";
        if (organizerParticipantsCount) organizerParticipantsCount.textContent = rows.filter(r => r.status === "registered").length;
    } catch (error) { organizerParticipantsList.textContent = error.message; }
}

async function loadApiAttendance(eventId) {
    if (!eventId || !attendanceList) return;
    try {
        const rows = await apiRequest(`/events/${eventId}/attendance/`);
        attendanceList.innerHTML = "";
        rows.forEach(p => {
            const row = document.createElement("div");
            row.className = "attendance-student";
            const label = document.createElement("label");
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.className = "attendance-checkbox";
            checkbox.dataset.registrationId = p.id;
            checkbox.checked = p.attended;
            label.append(checkbox, document.createTextNode(` ${p.student_name} — ${p.student_email}`));
            row.appendChild(label);
            attendanceList.appendChild(row);
        });
        if (!rows.length) attendanceList.textContent = "No students registered for this event yet.";
    } catch (error) { attendanceList.textContent = error.message; }
}

if (organizerEventSelect) organizerEventSelect.addEventListener("change", () => loadApiParticipants(organizerEventSelect.value));
if (attendanceEventSelect) attendanceEventSelect.addEventListener("change", () => loadApiAttendance(attendanceEventSelect.value));
if (saveAttendanceBtn) {
    saveAttendanceBtn.addEventListener("click", async function(event) {
        event.preventDefault();
        event.stopImmediatePropagation();
        const eventId = attendanceEventSelect?.value;
        if (!eventId) { alert("Please select an event first."); return; }
        try {
            const checks = [...attendanceList.querySelectorAll(".attendance-checkbox")];
            for (const checkbox of checks) {
                await apiRequest(`/events/${eventId}/attendance/`, {
                    method: "POST",
                    body: JSON.stringify({ registration_id: Number(checkbox.dataset.registrationId), attended: checkbox.checked })
                });
            }
            alert("Attendance saved successfully.");
        } catch (error) { alert(error.message); }
    }, true);
}

// Admin approves or rejects organizer-submitted events through the API.
if (adminEventsList) {
    adminEventsList.addEventListener("click", async function(event) {
        const approve = event.target.closest(".api-approve-event-btn");
        const reject = event.target.closest(".api-reject-event-btn");
        if (!approve && !reject) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const card = event.target.closest(".admin-event-card");
        const eventId = card?.dataset.eventId;
        if (!eventId) return;
        let payload = { action: "approve" };
        if (reject) {
            const reason = prompt("Enter the reason for rejecting this event:");
            if (reason === null) return;
            if (!reason.trim()) { alert("A rejection reason is required."); return; }
            payload = { action: "reject", reason: reason.trim() };
        }
        try {
            await apiRequest(`/events/${eventId}/approval/`, { method: "POST", body: JSON.stringify(payload) });
            await refreshApiData();
            alert(approve ? "Event approved successfully." : "Event rejected successfully.");
        } catch (error) { alert(error.message); }
    }, true);
}

// Admin certificate issuance and user management.
if (adminCertificatesList) {
    adminCertificatesList.addEventListener("click", async function(event) {

        const printButton = event.target.closest(".api-print-certificate-btn");

        if (printButton) {
            event.preventDefault();
            event.stopImmediatePropagation();

            const printWindow = window.open("", "_blank", "width=1200,height=850");

            if (!printWindow) {
                alert("Please allow pop-ups to print the certificate.");
                return;
            }

            const safe = value => String(value || "").replace(/[&<>"']/g, char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            }[char]));

            const universityLogo = new URL("images/university-logo.jpg", window.location.href).href;
            const collegeLogo = new URL("images/college-logo.jpg", window.location.href).href;

            printWindow.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Certificate of Participation</title>

<style>
* {
    box-sizing: border-box;
}

@page {
    size: A4 landscape;
    margin: 0;
}

html, body {
    width: 297mm;
    height: 210mm;
    margin: 0;
    padding: 0;
}

body {
    font-family: Georgia, serif;
    background: #f5f0e5;
    color: #173b67;
}

.certificate {
    width: 297mm;
    height: 210mm;
    padding: 12mm;
    background: #fffaf0;
    position: relative;
    overflow: hidden;
}

.outer-border {
    width: 100%;
    height: 100%;
    border: 7px double #173b67;
    padding: 7mm;
    position: relative;
}

.inner-border {
    width: 100%;
    height: 100%;
    border: 2px solid #b18a3d;
    padding: 8mm 12mm;
    text-align: center;
    position: relative;
}

.logos {
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 8mm;
    margin-bottom: 3mm;
}

.logos img {
    width: 30mm;
    height: 30mm;
    object-fit: contain;
}

.university {
    font-size: 14pt;
    font-weight: bold;
    margin: 2mm 0;
}

.college {
    font-size: 11pt;
    margin: 1mm 0;
}

.gold-line {
    width: 65%;
    height: 2px;
    background: #b18a3d;
    margin: 4mm auto;
}

h1 {
    font-size: 25pt;
    letter-spacing: 3px;
    margin: 4mm 0;
    color: #173b67;
}

.subtitle {
    font-size: 13pt;
    color: #64748b;
    margin: 3mm;
}

.name {
    font-size: 29pt;
    color: #a87924;
    margin: 5mm 0;
    font-weight: bold;
}

.description {
    font-size: 12pt;
    margin: 3mm;
}

.event {
    display: inline-block;
    font-size: 18pt;
    font-weight: bold;
    color: #173b67;
    border-bottom: 2px solid #b18a3d;
    padding: 2mm 12mm;
    margin: 3mm 0;
}

.closing {
    font-size: 11pt;
    color: #64748b;
    margin-top: 3mm;
}

.footer {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-top: 7mm;
    font-size: 10pt;
}

.footer p {
    margin: 0;
    line-height: 1.8;
}

.signature {
    width: 45mm;
    border-top: 1px solid #173b67;
    padding-top: 2mm;
}

.seal {
    width: 20mm;
    height: 20mm;
    border: 3px double #b18a3d;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 8pt;
    font-weight: bold;
    color: #a87924;
}

.corner {
    position: absolute;
    width: 12mm;
    height: 12mm;
    border: 2px solid #b18a3d;
    transform: rotate(45deg);
}

.top-left {
    top: 5mm;
    left: 5mm;
}

.top-right {
    top: 5mm;
    right: 5mm;
}

.bottom-left {
    bottom: 5mm;
    left: 5mm;
}

.bottom-right {
    bottom: 5mm;
    right: 5mm;
}

@media print {
    html, body {
        width: 297mm;
        height: 210mm;
        background: #fffaf0 !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }

    .certificate {
        page-break-after: avoid;
        break-after: avoid;
    }
}
</style>
</head>

<body>

<main class="certificate">
    <div class="outer-border">
        <div class="inner-border">

            <div class="corner top-left"></div>
            <div class="corner top-right"></div>
            <div class="corner bottom-left"></div>
            <div class="corner bottom-right"></div>

            <div class="logos">
                <img src="${universityLogo}" alt="Damanhour University Logo">
                <img src="${collegeLogo}" alt="Faculty Logo">
            </div>

            <p class="university">DAMANHOUR UNIVERSITY</p>
            <p class="college">Faculty of Computers and Information</p>

            <div class="gold-line"></div>

            <h1>CERTIFICATE OF PARTICIPATION</h1>

            <p class="subtitle">This certificate is proudly presented to</p>

            <h2 class="name">${safe(printButton.dataset.studentName)}</h2>

            <p class="description">
                In recognition of attending and participating in
            </p>

            <h3 class="event">${safe(printButton.dataset.eventName)}</h3>

            <p class="closing">
                With appreciation for your valuable participation and contribution.
            </p>

            <div class="gold-line"></div>

            <div class="footer">

                <p>
                    Certificate Number<br>
                    <strong>${safe(printButton.dataset.certificateNumber)}</strong>
                </p>

                <div class="seal">OFFICIAL</div>

                <p>
                    Issue Date<br>
                    <strong>${safe(new Date(printButton.dataset.issuedAt).toLocaleDateString())}</strong>
                </p>

            </div>

        </div>
    </div>
</main>

<script>
window.onload = function() {
    window.print();
};
<\/script>

</body>
</html>`);

            printWindow.document.close();
            return;
        }

        const button = event.target.closest(".api-issue-certificate-btn");

        if (!button) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        try {
            await apiRequest(
                `/registrations/\${button.dataset.registrationId}/certificate/`,
                { method: "POST" }
            );

            await refreshAdminCertificatesFromApi();

            alert("Certificate issued successfully. The student can now view it.");

        } catch (error) {
            alert(error.message);
        }

    }, true);
}
if (adminStudentsList) {
    adminStudentsList.addEventListener("click", async function(event) {
        const button = event.target.closest(".api-save-user-btn");
        if (!button) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const id = button.dataset.userId;
        const role = adminStudentsList.querySelector(`.api-user-role[data-user-id="${id}"]`)?.value;
        const active = adminStudentsList.querySelector(`.api-user-active[data-user-id="${id}"]`)?.checked;
        try {
            await apiRequest(`/admin/users/${id}/`, { method: "PATCH", body: JSON.stringify({ role, is_active: active }) });
            alert("User updated successfully.");
            await refreshAdminUsersFromApi();
        } catch (error) { alert(error.message); }
    }, true);
}

// Load the server as the source of truth on each dashboard.
refreshApiData();


// ===============================
// QR Code Attendance Scanner
// ===============================

let qrScanner = null;
let isQrScannerRunning = false;

const startQrScannerBtn = document.getElementById("startQrScannerBtn");
const stopQrScannerBtn = document.getElementById("stopQrScannerBtn");
const qrScannerResult = document.getElementById("qrScannerResult");

if (startQrScannerBtn) {
    startQrScannerBtn.addEventListener("click", async function () {

        const eventId = attendanceEventSelect?.value;

        if (!eventId) {
            alert("Please select an event first.");
            return;
        }

        if (typeof Html5Qrcode === "undefined") {
            qrScannerResult.textContent = "QR Scanner library failed to load.";
            return;
        }

        if (isQrScannerRunning) return;

        try {
            qrScanner = new Html5Qrcode("qr-reader");

            await qrScanner.start(
                { facingMode: "environment" },
                { fps: 10, qrbox: { width: 250, height: 250 } },

                async function (decodedText) {

                    if (!isQrScannerRunning) return;

                    isQrScannerRunning = false;

                    try {
                        await qrScanner.pause(true);

                        const response = await apiRequest(
                            `/events/${eventId}/attendance/`,
                            {
                                method: "POST",
                                body: JSON.stringify({
                                    reference_code: decodedText.trim()
                                })
                            }
                        );

                        qrScannerResult.textContent =
                            `Success: ${response.student_name} marked present.`;

                        await loadApiAttendance(eventId);

                    } catch (error) {

                        qrScannerResult.textContent =
                            `Attendance failed: ${error.message}`;

                    } finally {

                        isQrScannerRunning = true;

                        if (qrScanner) {
                            try {
                                qrScanner.resume();
                            } catch (error) {
                                console.error(error);
                            }
                        }
                    }
                },

                function () {
                    // Ignore unsuccessful scan frames.
                }
            );

            isQrScannerRunning = true;
            startQrScannerBtn.hidden = true;
            stopQrScannerBtn.hidden = false;
            qrScannerResult.textContent = "Scanner is running.";

        } catch (error) {

            isQrScannerRunning = false;
            qrScannerResult.textContent =
                `Could not start camera: ${error.message}`;

            qrScanner = null;
        }
    });
}

if (stopQrScannerBtn) {
    stopQrScannerBtn.addEventListener("click", async function () {

        if (qrScanner && isQrScannerRunning) {

            try {
                isQrScannerRunning = false;
                await qrScanner.stop();
                await qrScanner.clear();

                qrScanner = null;

            } catch (error) {
                console.error("Scanner stop error:", error);
            }
        }

        startQrScannerBtn.hidden = false;
        stopQrScannerBtn.hidden = true;

        qrScannerResult.textContent = "Scanner stopped.";
    });
}