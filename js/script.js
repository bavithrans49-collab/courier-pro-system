// Mobile navigation: open and close the sidebar with the hamburger button.
const menuButton = document.getElementById("menu-button");
const sidebar = document.getElementById("sidebar");
const navLinks = document.querySelectorAll(".nav-link");

menuButton.addEventListener("click", function () {
  const isOpen = sidebar.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", isOpen);
});

// Close the sidebar after a navigation link is selected.
navLinks.forEach(function (link) {
  link.addEventListener("click", function () {
    sidebar.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  });
});

// Close with the Escape key and return focus to the hamburger button.
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && sidebar.classList.contains("open")) {
    sidebar.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.focus();
  }
});

// Booking management, shipment tracking, search and dashboard statistics.
const STORAGE_KEY = "courierProBookings";
// The official shipment statuses for this internship task.
const STATUSES = ["Pending", "In Transit", "Out for Delivery", "Delivered", "Cancelled"];
const STATUS_BADGE_CLASSES = {
  "Pending": "status-pending",
  "In Transit": "status-in-transit",
  "Out for Delivery": "status-out-for-delivery",
  "Delivered": "status-delivered",
  "Cancelled": "status-cancelled",
};

// Older bookings used the status name "Booked", which is now "Pending".
const LEGACY_STATUS_NAMES = {
  "Booked": "Pending",
};

const bookingForm = document.getElementById("booking-form");
const bookingMessage = document.getElementById("booking-message");
const bookingsTableBody = document.getElementById("bookings-table-body");
const recentBookingsBody = document.getElementById("recent-bookings-body");
const trackingForm = document.querySelector(".tracking-form");
const trackingInput = document.getElementById("tracking-number");
const trackingResult = document.getElementById("tracking-result-text");
const searchForm = document.querySelector(".search-form");
const searchInput = document.getElementById("site-search");

let bookings = loadBookings();
let currentSearch = "";
let currentStatusFilter = "All";
let lastTrackedId = null;
let editingBookingId = null;

// Sample bookings used the first time the page is opened.
function getSampleBookings() {
  return [
    {
      id: "CP001",
      customerId: "CU001",
      personnelId: "",
      routeId: "RT001",
      customer: "Amit Sharma",
      sender: "Mumbai Office",
      receiver: "Rahul Verma",
      destination: "Delhi",
      date: "01 Jan 2026",
      amount: 500,
      weight: 2.5,
      status: "Pending",
    },
    {
      id: "CP002",
      customerId: "CU002",
      personnelId: "DP002",
      routeId: "RT002",
      customer: "Priya Nair",
      sender: "Kochi Office",
      receiver: "Arjun Menon",
      destination: "Bengaluru",
      date: "02 Jan 2026",
      amount: 750,
      weight: 1.2,
      status: "In Transit",
    },
    {
      id: "CP003",
      customerId: "CU003",
      personnelId: "DP001",
      customer: "Sneha Patel",
      sender: "Ahmedabad Office",
      receiver: "Kiran Desai",
      destination: "Pune",
      date: "03 Jan 2026",
      amount: 450,
      status: "Delivered",
    },
  ];
}

// Keep only well-formed bookings from storage so damaged saved data
// (missing fields, wrong types, duplicate IDs) cannot break the page.
function cleanBookings(savedList) {
  const cleanedBookings = [];

  savedList.forEach(function (savedBooking) {
    if (!savedBooking || typeof savedBooking.id !== "string" || savedBooking.id.trim() === "") {
      return;
    }

    const bookingId = savedBooking.id.trim().toUpperCase();
    const alreadyExists = cleanedBookings.some(function (booking) {
      return booking.id === bookingId;
    });
    if (alreadyExists) {
      return;
    }

    const amount = Number(savedBooking.amount);
    const weight = Number(savedBooking.weight);
    cleanedBookings.push({
      id: bookingId,
      customerId: String(savedBooking.customerId || ""),
      customerPhone: String(savedBooking.customerPhone || ""),
      personnelId: String(savedBooking.personnelId || ""),
      routeId: String(savedBooking.routeId || ""),
      customer: String(savedBooking.customer || ""),
      sender: String(savedBooking.sender || ""),
      receiver: String(savedBooking.receiver || ""),
      destination: String(savedBooking.destination || ""),
      date: String(savedBooking.date || ""),
      amount: Number.isFinite(amount) && amount > 0 ? amount : 0,
      // Weight is optional: keep only positive numbers, otherwise leave blank.
      weight: Number.isFinite(weight) && weight > 0 ? weight : "",
      // Normalize legacy "Booked" to "Pending"; anything unknown becomes "Pending".
      status: LEGACY_STATUS_NAMES[savedBooking.status] || (STATUSES.includes(savedBooking.status) ? savedBooking.status : "Pending"),
    });
  });

  return cleanedBookings;
}

// Load bookings from localStorage, falling back to the samples when needed.
function loadBookings() {
  try {
    const savedBookings = localStorage.getItem(STORAGE_KEY);
    if (!savedBookings) {
      const sampleBookings = getSampleBookings();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sampleBookings));
      return sampleBookings;
    }
    const parsedBookings = JSON.parse(savedBookings);
    if (!Array.isArray(parsedBookings)) {
      return getSampleBookings();
    }

    // Save the cleaned list back whenever it changed (for example when old
    // "Booked" statuses were migrated to "Pending") so the migration sticks.
    const cleanedBookings = cleanBookings(parsedBookings);
    if (JSON.stringify(cleanedBookings) !== savedBookings) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanedBookings));
    }
    return cleanedBookings;
  } catch (error) {
    return getSampleBookings();
  }
}

// Save the current bookings so they survive a page refresh.
function saveBookings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch (error) {
    // Storage may be unavailable; bookings still work for this visit.
  }
}

// Compare phone numbers by digits only, ignoring spaces, dashes, and code.
function normalizePhone(phone) {
  return String(phone || "").replace(/\D/g, "");
}

// Briefly disable a form's submit button so a double-click cannot submit twice.
function preventDoubleSubmit(form) {
  const button = form.querySelector('button[type="submit"]');
  if (!button) {
    return;
  }
  button.disabled = true;
  setTimeout(function () {
    button.disabled = false;
  }, 0);
}

// Make user-entered text safe to place inside the table HTML.
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Create a booking ID that is not already in use.
function generateBookingId() {
  let bookingId = "CP" + Date.now();
  let suffix = 1;
  while (bookings.some(function (booking) { return booking.id === bookingId; })) {
    bookingId = "CP" + Date.now() + "-" + suffix;
    suffix++;
  }
  return bookingId;
}

// Describe a route as "Origin → Destination", or empty when not found.
function findRouteLabel(routeId) {
  const route = findRoute(routeId || "");
  return route ? route.origin + " → " + route.destination : "";
}

// Fill the booking form's route dropdown with all saved routes.
function renderBookingRouteOptions() {
  const routeSelect = document.getElementById("booking-route");
  if (routes.length === 0) {
    routeSelect.innerHTML = '<option value="">No routes available</option>';
    return;
  }

  routeSelect.innerHTML = '<option value="">Unassigned</option>' + routes.map(function (route) {
    return `<option value="${escapeHtml(route.id)}">${escapeHtml(route.origin)} → ${escapeHtml(route.destination)}</option>`;
  }).join("");
}

// Find a booking by its ID, ignoring letter case and extra spaces.
function findBooking(bookingId) {
  const searchedId = bookingId.trim().toUpperCase();
  return bookings.find(function (booking) {
    return booking.id.toUpperCase() === searchedId;
  });
}

// Draw the bookings table, applying the current text search and status filter.
function renderBookings() {
  const searchText = currentSearch.toLowerCase();
  const visibleBookings = bookings.filter(function (booking) {
    const matchesSearch = booking.id.toLowerCase().includes(searchText)
      || booking.customer.toLowerCase().includes(searchText)
      || booking.destination.toLowerCase().includes(searchText);
    const matchesStatus = currentStatusFilter === "All" || booking.status === currentStatusFilter;
    return matchesSearch && matchesStatus;
  });

  if (visibleBookings.length === 0) {
    bookingsTableBody.innerHTML = '<tr><td class="no-results" colspan="11">No bookings found. Try adjusting the search or status filter.</td></tr>';
    return;
  }

  bookingsTableBody.innerHTML = visibleBookings.map(function (booking) {
    const options = STATUSES.map(function (status) {
      const selected = status === booking.status ? " selected" : "";
      return `<option value="${status}"${selected}>${status}</option>`;
    }).join("");

    const personnelOptions = '<option value="">Unassigned</option>' + personnel.map(function (person) {
      const selected = person.id === booking.personnelId ? " selected" : "";
      return `<option value="${escapeHtml(person.id)}"${selected}>${escapeHtml(person.name)}</option>`;
    }).join("");

    const weightText = booking.weight ? escapeHtml(String(booking.weight)) + " kg" : "Not provided";
    const routeText = findRouteLabel(booking.routeId) || "Not assigned";

    return `<tr>
      <td>${escapeHtml(booking.id)}</td>
      <td>${escapeHtml(booking.customer)}</td>
      <td>${escapeHtml(booking.sender)}</td>
      <td>${escapeHtml(booking.receiver)}</td>
      <td>${escapeHtml(booking.destination)}</td>
      <td>${escapeHtml(booking.date)}</td>
      <td>₹${escapeHtml(String(booking.amount))}</td>
      <td>${weightText}</td>
      <td>${escapeHtml(routeText)}</td>
      <td><span class="status-badge ${STATUS_BADGE_CLASSES[booking.status] || "status-pending"}">${escapeHtml(booking.status)}</span></td>
      <td class="action-cell"><select class="personnel-select" data-id="${escapeHtml(booking.id)}" aria-label="Assign delivery personnel for booking ${escapeHtml(booking.id)}">${personnelOptions}</select><select class="status-select" data-id="${escapeHtml(booking.id)}" aria-label="Update status for booking ${escapeHtml(booking.id)}">${options}</select><button type="button" class="action-button edit-button" data-action="edit" data-id="${escapeHtml(booking.id)}">Edit</button><button type="button" class="action-button delete-button" data-action="delete" data-id="${escapeHtml(booking.id)}">Delete</button></td>
    </tr>`;
  }).join("");
}

// Draw the five most recent bookings on the dashboard.
function renderRecentBookings() {
  const recentBookings = bookings.slice(-5).reverse();

  if (recentBookings.length === 0) {
    recentBookingsBody.innerHTML = '<tr><td class="no-results" colspan="4">No bookings yet.</td></tr>';
    return;
  }

  recentBookingsBody.innerHTML = recentBookings.map(function (booking) {
    return `<tr>
      <td>${escapeHtml(booking.id)}</td>
      <td>${escapeHtml(booking.customer)}</td>
      <td>${escapeHtml(booking.destination)}</td>
      <td><span class="status-badge ${STATUS_BADGE_CLASSES[booking.status] || "status-pending"}">${escapeHtml(booking.status)}</span></td>
    </tr>`;
  }).join("");
}

// Recalculate the dashboard figures from the bookings list.
function updateDashboardStats() {
  const deliveredCount = bookings.filter(function (booking) {
    return booking.status === "Delivered";
  }).length;
  const inTransitCount = bookings.filter(function (booking) {
    return booking.status === "In Transit";
  }).length;
  const pendingCount = bookings.filter(function (booking) {
    return booking.status === "Pending";
  }).length;
  const totalRevenue = bookings.reduce(function (total, booking) {
    return total + Number(booking.amount || 0);
  }, 0);

  document.getElementById("stat-total").textContent = bookings.length;
  document.getElementById("stat-delivered").textContent = deliveredCount;
  document.getElementById("stat-in-transit").textContent = inTransitCount;
  document.getElementById("stat-pending").textContent = pendingCount;
  document.getElementById("stat-revenue").textContent = "₹" + totalRevenue;
}

// Redraw the tables and statistics after any change.
function renderAllBookings() {
  renderPersonnel();
  renderRoutes();
  renderBookingRouteOptions();
  renderBookings();
  renderRecentBookings();
  updateDashboardStats();
  renderInvoices();
  renderCustomers();
  renderReports();
}

// Show everything available about a booking in the tracking result. Optional
// fields that are missing are shown as "Not provided" / "Not assigned".
function showTrackingResult(booking) {
  const assignedPerson = findPersonnel(booking.personnelId);
  const routeLabel = findRouteLabel(booking.routeId);

  trackingResult.textContent =
    "Tracking / Booking ID: " + booking.id + "\n"
    + "Customer: " + (booking.customer || "Not provided") + "\n"
    + "Customer Phone: " + (booking.customerPhone || "Not provided") + "\n"
    + "Sender: " + (booking.sender || "Not provided") + "\n"
    + "Receiver: " + (booking.receiver || "Not provided") + "\n"
    + "Destination: " + (booking.destination || "Not provided") + "\n"
    + "Weight: " + (booking.weight ? booking.weight + " kg" : "Not provided") + "\n"
    + "Booking Date: " + (booking.date || "Not provided") + "\n"
    + "Amount: ₹" + (booking.amount || 0) + "\n"
    + "Status: " + booking.status + "\n"
    + "Delivery Personnel: " + (assignedPerson ? assignedPerson.name : "Not assigned") + "\n"
    + "Route: " + (routeLabel || "Not assigned");
}

// Reset the booking form out of edit mode after a save or cancel.
function resetBookingForm() {
  editingBookingId = null;
  document.getElementById("booking-submit").textContent = "Add Booking";
  document.getElementById("booking-cancel-edit").hidden = true;
  bookingForm.reset();
}

// Reuse the existing customer when one matches, otherwise create a record
// for this booking's customer so they appear in Customer Management.
function matchOrCreateCustomer(customer, customerPhone) {
  const phoneDigits = customerPhone.replace(/\D/g, "");
  let matchedCustomer = null;

  if (phoneDigits) {
    matchedCustomer = customers.find(function (existingCustomer) {
      return String(existingCustomer.phone || "").replace(/\D/g, "") === phoneDigits;
    });
  } else {
    // Without a phone number, only reuse a name match when it is unambiguous.
    const sameNameCustomers = customers.filter(function (existingCustomer) {
      return existingCustomer.name.trim().toLowerCase() === customer.toLowerCase();
    });
    if (sameNameCustomers.length === 1) {
      matchedCustomer = sameNameCustomers[0];
    }
  }

  if (!matchedCustomer) {
    matchedCustomer = {
      id: makeUniqueId("CU", customers),
      name: customer,
      phone: customerPhone,
      email: "",
      address: "",
    };
    customers.push(matchedCustomer);
    saveList(CUSTOMERS_STORAGE_KEY, customers);
  }

  return matchedCustomer;
}

// Add a new booking, or save changes to the booking being edited.
bookingForm.addEventListener("submit", function (event) {
  event.preventDefault();
  preventDoubleSubmit(bookingForm);

  const customer = document.getElementById("booking-customer").value.trim();
  const sender = document.getElementById("booking-sender").value.trim();
  const receiver = document.getElementById("booking-receiver").value.trim();
  const destination = document.getElementById("booking-destination").value.trim();
  const amount = Number(document.getElementById("booking-amount").value);
  const weightValue = document.getElementById("booking-weight").value.trim();
  const weight = weightValue === "" ? "" : Number(weightValue);
  const routeId = document.getElementById("booking-route").value;

  if (!customer || !sender || !receiver || !destination || !amount || amount <= 0) {
    bookingMessage.textContent = "Please fill in all fields and enter an amount greater than 0.";
    bookingMessage.className = "form-message error";
    return;
  }

  // Weight is optional, but when provided it must be a positive number.
  if (weight !== "" && (!Number.isFinite(weight) || weight <= 0)) {
    bookingMessage.textContent = "Please enter a valid weight in kilograms greater than 0, or leave it blank.";
    bookingMessage.className = "form-message error";
    return;
  }

  // The customer's phone is their identity when given, so the same person
  // is recognised even if they type their name slightly differently.
  const customerPhone = document.getElementById("booking-customer-phone").value.trim();
  const phoneDigits = customerPhone.replace(/\D/g, "");

  if (customerPhone && phoneDigits.length < 10) {
    bookingMessage.textContent = "Please enter a valid customer phone number with at least 10 digits, or leave it blank.";
    bookingMessage.className = "form-message error";
    return;
  }

  const matchedCustomer = matchOrCreateCustomer(customer, customerPhone);

  // -- Edit mode: update the existing booking object, keeping its ID.
  if (editingBookingId) {
    const booking = findBooking(editingBookingId);
    if (!booking) {
      bookingMessage.textContent = "The booking being edited no longer exists.";
      bookingMessage.className = "form-message error";
      resetBookingForm();
      return;
    }

    booking.customerId = matchedCustomer.id;
    booking.customerPhone = phoneDigits;
    booking.customer = customer;
    booking.sender = sender;
    booking.receiver = receiver;
    booking.destination = destination;
    booking.amount = amount;
    booking.weight = weight;
    booking.routeId = routeId;

    saveBookings();
    renderAllBookings();

    // Refresh the tracking result if this booking is being tracked.
    if (booking.id === lastTrackedId) {
      showTrackingResult(booking);
    }

    bookingMessage.textContent = "Booking " + booking.id + " updated successfully!";
    bookingMessage.className = "form-message success";
    resetBookingForm();
    return;
  }

  // -- Create mode.
  const newBooking = {
    id: generateBookingId(),
    customerId: matchedCustomer.id,
    customerPhone: phoneDigits,
    customer: customer,
    sender: sender,
    receiver: receiver,
    destination: destination,
    date: new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    amount: amount,
    weight: weight,
    routeId: routeId,
    status: "Pending",
    personnelId: "",
  };

  bookings.push(newBooking);
  saveBookings();

  // Clear any search so the new booking is visible in the table.
  currentSearch = "";
  searchInput.value = "";
  renderAllBookings();

  bookingMessage.textContent = "Booking added successfully! Your booking ID is " + newBooking.id + ".";
  bookingMessage.className = "form-message success";
  resetBookingForm();
  document.getElementById("booking-customer").focus();
});

// Leave edit mode without saving.
document.getElementById("booking-cancel-edit").addEventListener("click", function () {
  resetBookingForm();
  bookingMessage.textContent = "";
  bookingMessage.className = "form-message";
});

// Edit or delete a booking from the buttons in its table row.
bookingsTableBody.addEventListener("click", function (event) {
  const button = event.target.closest("button");
  if (!button) {
    return;
  }
  const booking = findBooking(button.dataset.id || "");
  if (!booking) {
    return;
  }

  if (button.dataset.action === "edit") {
    editingBookingId = booking.id;
    document.getElementById("booking-customer").value = booking.customer || "";
    document.getElementById("booking-customer-phone").value = booking.customerPhone || "";
    document.getElementById("booking-sender").value = booking.sender || "";
    document.getElementById("booking-receiver").value = booking.receiver || "";
    document.getElementById("booking-destination").value = booking.destination || "";
    document.getElementById("booking-amount").value = booking.amount || "";
    document.getElementById("booking-weight").value = booking.weight || "";
    document.getElementById("booking-route").value = booking.routeId || "";
    document.getElementById("booking-submit").textContent = "Save Changes";
    document.getElementById("booking-cancel-edit").hidden = false;
    bookingMessage.textContent = "Editing booking " + booking.id + ". Change the fields and press Save Changes.";
    bookingMessage.className = "form-message success";
    document.getElementById("booking-customer").focus();
    return;
  }

  if (button.dataset.action === "delete") {
    // Deleting a booking removes its own invoices (they cannot refer to a
    // missing booking). Customer records are deliberately kept: the customer
    // may still have other bookings or exist on their own. Personnel and
    // route assignments live on the booking itself, so they disappear with it.
    const confirmed = confirm(
      "Delete booking " + booking.id + "?\n\n"
      + "This will also delete its invoice(s). Customer records are kept."
    );
    if (!confirmed) {
      return;
    }

    invoices = invoices.filter(function (invoice) {
      return invoice.bookingId !== booking.id;
    });
    saveList(INVOICES_STORAGE_KEY, invoices);

    bookings = bookings.filter(function (bookingItem) {
      return bookingItem.id !== booking.id;
    });
    saveBookings();

    // If this booking was being tracked, show the empty placeholder again.
    if (lastTrackedId === booking.id) {
      lastTrackedId = null;
      trackingResult.textContent = "Shipment tracking result will be displayed here.";
    }

    if (editingBookingId === booking.id) {
      resetBookingForm();
    }

    renderAllBookings();
    bookingMessage.textContent = "Booking " + booking.id + " deleted successfully!";
    bookingMessage.className = "form-message success";
  }
});

// Filter the bookings table by status.
document.getElementById("booking-status-filter").addEventListener("change", function (event) {
  currentStatusFilter = event.target.value;
  renderBookings();
});

// Update a booking's personnel or status when its dropdowns in the table change.
bookingsTableBody.addEventListener("change", function (event) {
  const booking = findBooking(event.target.dataset.id || "");
  if (!booking) {
    return;
  }

  if (event.target.classList.contains("personnel-select")) {
    booking.personnelId = event.target.value;
    saveBookings();
    renderAllBookings();
    return;
  }

  if (!event.target.classList.contains("status-select")) {
    return;
  }

  booking.status = event.target.value;
  saveBookings();
  renderAllBookings();

  // Refresh the tracking result if this booking is being tracked.
  if (booking.id === lastTrackedId) {
    showTrackingResult(booking);
  }
});

// Track a shipment by booking ID from the tracking form.
trackingForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const booking = findBooking(trackingInput.value);
  if (!booking) {
    lastTrackedId = null;
    trackingResult.textContent =
      "Sorry, no shipment was found with ID \"" + trackingInput.value.trim()
      + "\". Please check the ID and try again.";
    return;
  }

  lastTrackedId = booking.id;
  showTrackingResult(booking);
});

// Filter the bookings table as the user types in the topbar search.
searchInput.addEventListener("input", function (event) {
  currentSearch = event.target.value.trim();
  renderBookings();
});

// Stop the search form from reloading the page when Enter is pressed.
searchForm.addEventListener("submit", function (event) {
  event.preventDefault();
});

// Delivery personnel and route management are added below.
// The page is drawn by the init call at the end of this file.

// ---------- Delivery personnel ----------
const PERSONNEL_STORAGE_KEY = "courierProPersonnel";
const ROUTES_STORAGE_KEY = "courierProRoutes";
const AVAILABILITY_BADGE_CLASSES = {
  "Available": "availability-available",
  "Busy": "availability-busy",
  "Off Duty": "availability-off-duty",
};

const personnelForm = document.getElementById("personnel-form");
const personnelMessage = document.getElementById("personnel-message");
const personnelTableBody = document.getElementById("personnel-table-body");
const personnelSubmitButton = document.getElementById("personnel-submit");
const personnelCancelButton = document.getElementById("personnel-cancel-edit");

let personnel = loadList(PERSONNEL_STORAGE_KEY, getSamplePersonnel);
let editingPersonnelId = null;

function getSamplePersonnel() {
  return [
    {
      id: "DP001",
      name: "Rahul Yadav",
      phone: "9876543210",
      vehicle: "Motorcycle",
      availability: "Available",
    },
    {
      id: "DP002",
      name: "Vikram Singh",
      phone: "9876543211",
      vehicle: "Delivery Van",
      availability: "Busy",
    },
  ];
}

// Load a list from localStorage, or seed and save samples on first use.
function loadList(storageKey, sampleFunction) {
  try {
    const savedList = localStorage.getItem(storageKey);
    if (!savedList) {
      const samples = sampleFunction();
      localStorage.setItem(storageKey, JSON.stringify(samples));
      return samples;
    }
    const parsedList = JSON.parse(savedList);
    return Array.isArray(parsedList) ? parsedList : sampleFunction();
  } catch (error) {
    return sampleFunction();
  }
}

// Save a list to localStorage without letting storage errors stop the page.
function saveList(storageKey, list) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(list));
  } catch (error) {
    // Storage may be unavailable; changes still work for this visit.
  }
}

// Make a unique ID such as DP1712345678901 for a new record.
function makeUniqueId(prefix, items) {
  let newId = prefix + Date.now();
  let suffix = 1;
  while (items.some(function (item) { return item.id === newId; })) {
    newId = prefix + Date.now() + "-" + suffix;
    suffix++;
  }
  return newId;
}

function findPersonnel(personnelId) {
  return personnel.find(function (person) {
    return person.id === personnelId;
  });
}

// The route label shown for a person, taken from the routes assigned to them.
function assignedRouteLabel(personnelId) {
  const assignedRoutes = routes
    .filter(function (route) { return route.personnelId === personnelId; })
    .map(function (route) { return route.origin + " → " + route.destination; });
  return assignedRoutes.length > 0 ? assignedRoutes.join(", ") : "Unassigned";
}

function renderPersonnel() {
  if (personnel.length === 0) {
    personnelTableBody.innerHTML = '<tr><td class="no-results" colspan="7">No delivery personnel yet. Add your first team member above.</td></tr>';
    return;
  }

  personnelTableBody.innerHTML = personnel.map(function (person) {
    return `<tr>
      <td>${escapeHtml(person.id)}</td>
      <td>${escapeHtml(person.name || "")}</td>
      <td>${escapeHtml(person.phone || "")}</td>
      <td>${escapeHtml(person.vehicle || "")}</td>
      <td>${escapeHtml(assignedRouteLabel(person.id))}</td>
      <td><span class="status-badge ${AVAILABILITY_BADGE_CLASSES[person.availability] || "availability-off-duty"}">${escapeHtml(person.availability || "")}</span></td>
      <td><button type="button" class="action-button edit-button" data-action="edit" data-id="${escapeHtml(person.id)}">Edit</button><button type="button" class="action-button delete-button" data-action="delete" data-id="${escapeHtml(person.id)}">Delete</button></td>
    </tr>`;
  }).join("");
}

function resetPersonnelForm() {
  editingPersonnelId = null;
  personnelForm.reset();
  personnelSubmitButton.textContent = "Add Personnel";
  personnelCancelButton.hidden = true;
}

// Add a new person, or save changes to the person being edited.
personnelForm.addEventListener("submit", function (event) {
  event.preventDefault();
  preventDoubleSubmit(personnelForm);

  const name = document.getElementById("personnel-name").value.trim();
  const phone = document.getElementById("personnel-phone").value.trim();
  const vehicle = document.getElementById("personnel-vehicle").value.trim();
  const availability = document.getElementById("personnel-availability").value;

  if (!name || !phone || !vehicle) {
    personnelMessage.textContent = "Please fill in the name, phone and vehicle fields.";
    personnelMessage.className = "form-message error";
    return;
  }
  if (normalizePhone(phone).length < 10) {
    personnelMessage.textContent = "Please enter a valid phone number with at least 10 digits.";
    personnelMessage.className = "form-message error";
    return;
  }

  // A phone number may only be registered once. During an edit the person's
  // own number is allowed to stay.
  const phoneDigits = normalizePhone(phone);
  const duplicatePerson = personnel.some(function (person) {
    return person.id !== editingPersonnelId && normalizePhone(person.phone) === phoneDigits;
  });
  if (duplicatePerson) {
    personnelMessage.textContent = "A delivery person with this phone number already exists.";
    personnelMessage.className = "form-message error";
    return;
  }

  if (editingPersonnelId) {
    const person = findPersonnel(editingPersonnelId);
    person.name = name;
    person.phone = phone;
    person.vehicle = vehicle;
    person.availability = availability;
    saveList(PERSONNEL_STORAGE_KEY, personnel);
    renderAllBookings();
    personnelMessage.textContent = "Personnel updated successfully!";
    personnelMessage.className = "form-message success";
    resetPersonnelForm();
    return;
  }

  personnel.push({
    id: makeUniqueId("DP", personnel),
    name: name,
    phone: phone,
    vehicle: vehicle,
    availability: availability,
  });
  saveList(PERSONNEL_STORAGE_KEY, personnel);
  renderAllBookings();
  personnelMessage.textContent = "Delivery personnel added successfully!";
  personnelMessage.className = "form-message success";
  personnelForm.reset();
});

personnelCancelButton.addEventListener("click", function () {
  resetPersonnelForm();
  personnelMessage.textContent = "";
  personnelMessage.className = "form-message";
});

// Edit or delete a person from the buttons in their table row.
personnelTableBody.addEventListener("click", function (event) {
  const button = event.target.closest("button");
  if (!button) {
    return;
  }
  const person = findPersonnel(button.dataset.id);
  if (!person) {
    return;
  }

  if (button.dataset.action === "edit") {
    editingPersonnelId = person.id;
    document.getElementById("personnel-name").value = person.name || "";
    document.getElementById("personnel-phone").value = person.phone || "";
    document.getElementById("personnel-vehicle").value = person.vehicle || "";
    document.getElementById("personnel-availability").value = person.availability || "Available";
    personnelSubmitButton.textContent = "Save Changes";
    personnelCancelButton.hidden = false;
    personnelMessage.textContent = "";
    personnelMessage.className = "form-message";
    document.getElementById("personnel-name").focus();
    return;
  }

  if (button.dataset.action === "delete") {
    const confirmed = confirm("Delete " + person.name + "? Bookings and routes assigned to them will become unassigned.");
    if (!confirmed) {
      return;
    }
    personnel = personnel.filter(function (personItem) {
      return personItem.id !== person.id;
    });
    bookings.forEach(function (booking) {
      if (booking.personnelId === person.id) {
        booking.personnelId = "";
      }
    });
    routes.forEach(function (route) {
      if (route.personnelId === person.id) {
        route.personnelId = "";
      }
    });
    saveList(PERSONNEL_STORAGE_KEY, personnel);
    saveBookings();
    saveList(ROUTES_STORAGE_KEY, routes);
    if (editingPersonnelId === person.id) {
      resetPersonnelForm();
    }
    renderAllBookings();
    personnelMessage.textContent = "Personnel deleted successfully!";
    personnelMessage.className = "form-message success";
  }
});

// ---------- Route management ----------
const routeForm = document.getElementById("route-form");
const routeMessage = document.getElementById("route-message");
const routesTableBody = document.getElementById("routes-table-body");
const routePersonnelSelect = document.getElementById("route-personnel");
const routeSubmitButton = document.getElementById("route-submit");
const routeCancelButton = document.getElementById("route-cancel-edit");

let routes = loadList(ROUTES_STORAGE_KEY, getSampleRoutes);
let editingRouteId = null;

function getSampleRoutes() {
  return [
    {
      id: "RT001",
      origin: "Mumbai Office",
      destination: "Delhi",
      distance: 1400,
      personnelId: "DP001",
    },
    {
      id: "RT002",
      origin: "Kochi Office",
      destination: "Bengaluru",
      distance: 600,
      personnelId: "",
    },
  ];
}

function findRoute(routeId) {
  return routes.find(function (route) {
    return route.id === routeId;
  });
}

// Fill the route form's personnel dropdown with available people.
// The person already assigned to the route being edited stays listed.
function renderRoutePersonnelOptions() {
  const editingRoute = findRoute(editingRouteId);
  const currentPersonnelId = editingRoute ? editingRoute.personnelId : "";

  const options = personnel
    .filter(function (person) {
      return person.availability === "Available" || person.id === currentPersonnelId;
    })
    .map(function (person) {
      const selected = person.id === currentPersonnelId ? " selected" : "";
      return `<option value="${escapeHtml(person.id)}"${selected}>${escapeHtml(person.name || "")} (${escapeHtml(person.availability || "")})</option>`;
    }).join("");

  routePersonnelSelect.innerHTML = '<option value="">Unassigned</option>' + options;
}

function renderRoutes() {
  renderRoutePersonnelOptions();

  if (routes.length === 0) {
    routesTableBody.innerHTML = '<tr><td class="no-results" colspan="8">No routes yet. Add your first route above.</td></tr>';
    return;
  }

  routesTableBody.innerHTML = routes.map(function (route) {
    const assignedPerson = findPersonnel(route.personnelId);
    const personName = assignedPerson ? assignedPerson.name : "Unassigned";
    const routeStatus = assignedPerson ? "Active" : "Unassigned";
    const routeStatusClass = assignedPerson ? "status-active" : "status-unassigned";
    const assignedBookingCount = bookings.filter(function (booking) {
      return booking.routeId === route.id;
    }).length;

    return `<tr>
      <td>${escapeHtml(route.id)}</td>
      <td>${escapeHtml(route.origin || "")}</td>
      <td>${escapeHtml(route.destination || "")}</td>
      <td>${escapeHtml(String(route.distance))} km</td>
      <td>${assignedBookingCount}</td>
      <td>${escapeHtml(personName || "")}</td>
      <td><span class="status-badge ${routeStatusClass}">${routeStatus}</span></td>
      <td><button type="button" class="action-button edit-button" data-action="edit" data-id="${escapeHtml(route.id)}">Edit</button><button type="button" class="action-button delete-button" data-action="delete" data-id="${escapeHtml(route.id)}">Delete</button></td>
    </tr>`;
  }).join("");
}

function resetRouteForm() {
  editingRouteId = null;
  routeForm.reset();
  routeSubmitButton.textContent = "Add Route";
  routeCancelButton.hidden = true;
  renderRoutePersonnelOptions();
}

// Add a new route, or save changes to the route being edited.
routeForm.addEventListener("submit", function (event) {
  event.preventDefault();
  preventDoubleSubmit(routeForm);

  const origin = document.getElementById("route-origin").value.trim();
  const destination = document.getElementById("route-destination").value.trim();
  const distance = Number(document.getElementById("route-distance").value);
  const personnelId = routePersonnelSelect.value;

  if (!origin || !destination || !distance || distance <= 0) {
    routeMessage.textContent = "Please fill in all fields and enter a distance greater than 0.";
    routeMessage.className = "form-message error";
    return;
  }

  // A route between the same origin and destination may only exist once.
  // The route being edited is not compared against itself.
  const duplicateRoute = routes.some(function (route) {
    return route.id !== editingRouteId
      && route.origin.trim().toLowerCase() === origin.toLowerCase()
      && route.destination.trim().toLowerCase() === destination.toLowerCase();
  });
  if (duplicateRoute) {
    routeMessage.textContent = "A route between these two locations already exists.";
    routeMessage.className = "form-message error";
    return;
  }

  if (editingRouteId) {
    const route = findRoute(editingRouteId);
    route.origin = origin;
    route.destination = destination;
    route.distance = distance;
    route.personnelId = personnelId;
    saveList(ROUTES_STORAGE_KEY, routes);
    renderAllBookings();
    routeMessage.textContent = "Route updated successfully!";
    routeMessage.className = "form-message success";
    resetRouteForm();
    return;
  }

  routes.push({
    id: makeUniqueId("RT", routes),
    origin: origin,
    destination: destination,
    distance: distance,
    personnelId: personnelId,
  });
  saveList(ROUTES_STORAGE_KEY, routes);
  renderAllBookings();
  routeMessage.textContent = "Route added successfully!";
  routeMessage.className = "form-message success";
  routeForm.reset();
  renderRoutePersonnelOptions();
});

routeCancelButton.addEventListener("click", function () {
  resetRouteForm();
  routeMessage.textContent = "";
  routeMessage.className = "form-message";
});

// Edit or delete a route from the buttons in its table row.
routesTableBody.addEventListener("click", function (event) {
  const button = event.target.closest("button");
  if (!button) {
    return;
  }
  const route = findRoute(button.dataset.id);
  if (!route) {
    return;
  }

  if (button.dataset.action === "edit") {
    editingRouteId = route.id;
    document.getElementById("route-origin").value = route.origin || "";
    document.getElementById("route-destination").value = route.destination || "";
    document.getElementById("route-distance").value = route.distance || "";
    renderRoutePersonnelOptions();
    routePersonnelSelect.value = route.personnelId || "";
    routeSubmitButton.textContent = "Save Changes";
    routeCancelButton.hidden = false;
    routeMessage.textContent = "";
    routeMessage.className = "form-message";
    document.getElementById("route-origin").focus();
    return;
  }

  if (button.dataset.action === "delete") {
    // Deleting a route only removes the route itself. Bookings assigned to
    // it keep existing but become unassigned (their routeId is cleared).
    const assignedCount = bookings.filter(function (booking) {
      return booking.routeId === route.id;
    }).length;
    const confirmed = confirm(
      "Delete the route from " + route.origin + " to " + route.destination + "?\n\n"
      + assignedCount + " booking(s) assigned to this route will become unassigned."
    );
    if (!confirmed) {
      return;
    }

    routes = routes.filter(function (routeItem) {
      return routeItem.id !== route.id;
    });
    bookings.forEach(function (booking) {
      if (booking.routeId === route.id) {
        booking.routeId = "";
      }
    });
    saveList(ROUTES_STORAGE_KEY, routes);
    saveBookings();
    if (editingRouteId === route.id) {
      resetRouteForm();
    }
    renderAllBookings();
    routeMessage.textContent = "Route deleted successfully! Assigned bookings are now unassigned.";
    routeMessage.className = "form-message success";
  }
});

// ---------- Billing and invoicing ----------
const INVOICES_STORAGE_KEY = "courierProInvoices";

const invoiceForm = document.getElementById("invoice-form");
const invoiceMessage = document.getElementById("invoice-message");
const invoicesTableBody = document.getElementById("invoices-table-body");
const invoiceBookingSelect = document.getElementById("invoice-booking");

let invoices = loadList(INVOICES_STORAGE_KEY, function () { return []; });

// Today's date in the same style used for booking dates, for example 23 Dec 2026.
function formatToday() {
  return new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Fill the invoice form's booking dropdown with bookings that have no invoice yet.
function renderInvoiceBookingOptions() {
  const invoicedBookingIds = invoices.map(function (invoice) {
    return invoice.bookingId;
  });
  const availableBookings = bookings.filter(function (booking) {
    return !invoicedBookingIds.includes(booking.id);
  });

  if (availableBookings.length === 0) {
    invoiceBookingSelect.innerHTML = '<option value="">All bookings already invoiced</option>';
    return;
  }

  invoiceBookingSelect.innerHTML = availableBookings.map(function (booking) {
    return `<option value="${escapeHtml(booking.id)}">${escapeHtml(booking.id)} — ${escapeHtml(booking.customer)} (₹${escapeHtml(String(booking.amount))})</option>`;
  }).join("");
}

function renderInvoices() {
  renderInvoiceBookingOptions();

  if (invoices.length === 0) {
    invoicesTableBody.innerHTML = '<tr><td class="no-results" colspan="6">No invoices yet. Generate one from a booking above.</td></tr>';
    return;
  }

  invoicesTableBody.innerHTML = invoices.map(function (invoice) {
    const pendingSelected = invoice.status === "Pending" ? " selected" : "";
    const paidSelected = invoice.status === "Paid" ? " selected" : "";

    return `<tr>
      <td>${escapeHtml(invoice.id)}</td>
      <td>${escapeHtml(invoice.customer || "")}</td>
      <td>${escapeHtml(invoice.bookingId)}</td>
      <td>₹${escapeHtml(String(invoice.amount))}</td>
      <td>${escapeHtml(invoice.date || "")}</td>
      <td><select class="status-select payment-select" data-id="${escapeHtml(invoice.id)}" aria-label="Payment status for invoice ${escapeHtml(invoice.id)}"><option value="Pending"${pendingSelected}>Pending</option><option value="Paid"${paidSelected}>Paid</option></select></td>
    </tr>`;
  }).join("");
}

// Generate an invoice using the selected booking's amount.
invoiceForm.addEventListener("submit", function (event) {
  event.preventDefault();
  preventDoubleSubmit(invoiceForm);

  const booking = findBooking(invoiceBookingSelect.value);
  if (!booking) {
    invoiceMessage.textContent = "Please select a booking that does not have an invoice yet.";
    invoiceMessage.className = "form-message error";
    return;
  }

  const alreadyInvoiced = invoices.some(function (invoice) {
    return invoice.bookingId === booking.id;
  });
  if (alreadyInvoiced) {
    invoiceMessage.textContent = "An invoice already exists for booking " + booking.id + ".";
    invoiceMessage.className = "form-message error";
    return;
  }

  const newInvoice = {
    id: makeUniqueId("INV", invoices),
    bookingId: booking.id,
    customer: booking.customer,
    amount: booking.amount,
    date: formatToday(),
    status: document.getElementById("invoice-status").value,
  };

  invoices.push(newInvoice);
  saveList(INVOICES_STORAGE_KEY, invoices);
  renderAllBookings();
  invoiceMessage.textContent = "Invoice generated successfully! Invoice ID is " + newInvoice.id + ".";
  invoiceMessage.className = "form-message success";
});

// Update an invoice's payment status from the dropdown in its table row.
invoicesTableBody.addEventListener("change", function (event) {
  if (!event.target.classList.contains("payment-select")) {
    return;
  }

  const invoice = invoices.find(function (foundInvoice) {
    return foundInvoice.id === event.target.dataset.id;
  });
  if (!invoice) {
    return;
  }

  invoice.status = event.target.value;
  saveList(INVOICES_STORAGE_KEY, invoices);
  renderAllBookings();
});

// ---------- Customer management ----------
const CUSTOMERS_STORAGE_KEY = "courierProCustomers";

const customerForm = document.getElementById("customer-form");
const customerMessage = document.getElementById("customer-message");
const customersTableBody = document.getElementById("customers-table-body");
const customerSubmitButton = document.getElementById("customer-submit");
const customerCancelButton = document.getElementById("customer-cancel-edit");
const customerSearchInput = document.getElementById("customer-search");

let customers = loadList(CUSTOMERS_STORAGE_KEY, getSampleCustomers);
let editingCustomerId = null;
let currentCustomerSearch = "";

function getSampleCustomers() {
  return [
    {
      id: "CU001",
      name: "Amit Sharma",
      phone: "9876543210",
      email: "amit.sharma@example.com",
      address: "12 MG Road, Mumbai",
    },
    {
      id: "CU002",
      name: "Priya Nair",
      phone: "9876543212",
      email: "priya.nair@example.com",
      address: "5 Marine Drive, Kochi",
    },
    {
      id: "CU003",
      name: "Sneha Patel",
      phone: "9876543213",
      email: "sneha.patel@example.com",
      address: "8 Ring Road, Ahmedabad",
    },
  ];
}

function findCustomer(customerId) {
  return customers.find(function (customer) {
    return customer.id === customerId;
  });
}

// Link older bookings to their customer record, creating one when needed.
// This runs once on page load so bookings saved before customers were
// auto-created from the booking form also appear in Customer Management.
// Existing customer records are only reused or appended to, never changed.
function syncCustomersFromBookings() {
  let changed = false;

  bookings.forEach(function (booking) {
    const alreadyLinked = booking.customerId && findCustomer(booking.customerId);
    if (alreadyLinked) {
      return;
    }

    const customerName = String(booking.customer || "").trim();
    if (!customerName) {
      return;
    }

    const phoneDigits = String(booking.customerPhone || "").replace(/\D/g, "");
    let matchedCustomer = null;

    if (phoneDigits) {
      matchedCustomer = customers.find(function (existingCustomer) {
        return String(existingCustomer.phone || "").replace(/\D/g, "") === phoneDigits;
      });
    } else {
      // Without a phone number, only reuse a name match when it is unambiguous.
      const sameNameCustomers = customers.filter(function (existingCustomer) {
        return existingCustomer.name.trim().toLowerCase() === customerName.toLowerCase();
      });
      if (sameNameCustomers.length === 1) {
        matchedCustomer = sameNameCustomers[0];
      } else if (sameNameCustomers.length > 1) {
        // Several customers share this name and the booking has no phone
        // number to tell them apart, so leave it unlinked rather than guess.
        return;
      }
    }

    if (!matchedCustomer) {
      matchedCustomer = {
        id: makeUniqueId("CU", customers),
        name: customerName,
        phone: String(booking.customerPhone || ""),
        email: "",
        address: "",
      };
      customers.push(matchedCustomer);
    }

    booking.customerId = matchedCustomer.id;
    changed = true;
  });

  if (changed) {
    saveBookings();
    saveList(CUSTOMERS_STORAGE_KEY, customers);
  }
}

// Count a customer's bookings: linked by customerId, or by matching name for older bookings.
function countBookingsForCustomer(customer) {
  return bookings.filter(function (booking) {
    const sameId = booking.customerId && booking.customerId === customer.id;
    const sameName = !booking.customerId
      && booking.customer.trim().toLowerCase() === customer.name.trim().toLowerCase();
    return sameId || sameName;
  }).length;
}

function renderCustomers() {
  const searchText = currentCustomerSearch.toLowerCase();
  const visibleCustomers = customers.filter(function (customer) {
    return customer.name.toLowerCase().includes(searchText)
      || customer.phone.toLowerCase().includes(searchText)
      || customer.email.toLowerCase().includes(searchText);
  });

  if (visibleCustomers.length === 0) {
    const emptyText = customers.length === 0
      ? "No customers yet. Add your first customer above."
      : "No customers found. Try a different search.";
    customersTableBody.innerHTML = '<tr><td class="no-results" colspan="7">' + emptyText + "</td></tr>";
    return;
  }

  customersTableBody.innerHTML = visibleCustomers.map(function (customer) {
    return `<tr>
      <td>${escapeHtml(customer.id)}</td>
      <td>${escapeHtml(customer.name || "")}</td>
      <td>${escapeHtml(customer.phone || "")}</td>
      <td>${escapeHtml(customer.email || "")}</td>
      <td>${escapeHtml(customer.address || "")}</td>
      <td>${countBookingsForCustomer(customer)}</td>
      <td><button type="button" class="action-button edit-button" data-action="edit" data-id="${escapeHtml(customer.id)}">Edit</button><button type="button" class="action-button delete-button" data-action="delete" data-id="${escapeHtml(customer.id)}">Delete</button></td>
    </tr>`;
  }).join("");
}

function resetCustomerForm() {
  editingCustomerId = null;
  customerForm.reset();
  customerSubmitButton.textContent = "Add Customer";
  customerCancelButton.hidden = true;
}

// Add a customer, or save changes to the customer being edited.
customerForm.addEventListener("submit", function (event) {
  event.preventDefault();
  preventDoubleSubmit(customerForm);

  const name = document.getElementById("customer-name").value.trim();
  const phone = document.getElementById("customer-phone").value.trim();
  const email = document.getElementById("customer-email").value.trim();
  const address = document.getElementById("customer-address").value.trim();

  if (!name || !phone || !email || !address) {
    customerMessage.textContent = "Please fill in all the customer fields.";
    customerMessage.className = "form-message error";
    return;
  }
  if (phone.replace(/\D/g, "").length < 10) {
    customerMessage.textContent = "Please enter a valid phone number with at least 10 digits.";
    customerMessage.className = "form-message error";
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    customerMessage.textContent = "Please enter a valid email address.";
    customerMessage.className = "form-message error";
    return;
  }

  // Email and phone must stay unique across different customers.
  const duplicateCustomer = customers.some(function (customer) {
    const sameEmail = customer.email.trim().toLowerCase() === email.toLowerCase();
    const samePhone = customer.phone.replace(/\D/g, "") === phone.replace(/\D/g, "");
    return customer.id !== editingCustomerId && (sameEmail || samePhone);
  });
  if (duplicateCustomer) {
    customerMessage.textContent = "A customer with this email or phone number already exists.";
    customerMessage.className = "form-message error";
    return;
  }

  if (editingCustomerId) {
    const customer = findCustomer(editingCustomerId);
    customer.name = name;
    customer.phone = phone;
    customer.email = email;
    customer.address = address;
    saveList(CUSTOMERS_STORAGE_KEY, customers);
    renderAllBookings();
    customerMessage.textContent = "Customer updated successfully!";
    customerMessage.className = "form-message success";
    resetCustomerForm();
    return;
  }

  customers.push({
    id: makeUniqueId("CU", customers),
    name: name,
    phone: phone,
    email: email,
    address: address,
  });
  saveList(CUSTOMERS_STORAGE_KEY, customers);
  renderAllBookings();
  customerMessage.textContent = "Customer added successfully!";
  customerMessage.className = "form-message success";
  customerForm.reset();
});

customerCancelButton.addEventListener("click", function () {
  resetCustomerForm();
  customerMessage.textContent = "";
  customerMessage.className = "form-message";
});

// Fill the form when a row's Edit button is clicked, or delete a customer
// when their Delete button is clicked.
customersTableBody.addEventListener("click", function (event) {
  const button = event.target.closest("button");
  if (!button) {
    return;
  }
  const customer = findCustomer(button.dataset.id);
  if (!customer) {
    return;
  }

  if (button.dataset.action === "delete") {
    // Customers with bookings are never silently deleted: their bookings
    // must first be reassigned or removed, or the deletion is refused.
    const bookingCount = countBookingsForCustomer(customer);
    if (bookingCount > 0) {
      customerMessage.textContent =
        "Cannot delete " + customer.name + ": they still have " + bookingCount
        + " booking(s). Remove or reassign those bookings first.";
      customerMessage.className = "form-message error";
      return;
    }

    const confirmed = confirm("Delete customer " + customer.name + "? They have no bookings.");
    if (!confirmed) {
      return;
    }

    customers = customers.filter(function (customerItem) {
      return customerItem.id !== customer.id;
    });
    saveList(CUSTOMERS_STORAGE_KEY, customers);
    if (editingCustomerId === customer.id) {
      resetCustomerForm();
    }
    renderAllBookings();
    customerMessage.textContent = "Customer deleted successfully!";
    customerMessage.className = "form-message success";
    return;
  }

  editingCustomerId = customer.id;
  document.getElementById("customer-name").value = customer.name || "";
  document.getElementById("customer-phone").value = customer.phone || "";
  document.getElementById("customer-email").value = customer.email || "";
  document.getElementById("customer-address").value = customer.address || "";
  customerSubmitButton.textContent = "Save Changes";
  customerCancelButton.hidden = false;
  customerMessage.textContent = "";
  customerMessage.className = "form-message";
  document.getElementById("customer-name").focus();
});

// Filter the customers table as the user types in the customer search.
customerSearchInput.addEventListener("input", function (event) {
  currentCustomerSearch = event.target.value.trim();
  renderCustomers();
});

// ---------- Reports (calculated from the live booking and invoice data) ----------
function renderReports() {
  const statusCounts = {
    "Pending": 0,
    "In Transit": 0,
    "Out for Delivery": 0,
    "Delivered": 0,
    "Cancelled": 0,
  };
  bookings.forEach(function (booking) {
    if (statusCounts[booking.status] !== undefined) {
      statusCounts[booking.status]++;
    }
  });

  const totalBookings = bookings.length;
  const totalRevenue = bookings.reduce(function (total, booking) {
    return total + Number(booking.amount || 0);
  }, 0);
  const invoicedTotal = invoices.reduce(function (total, invoice) {
    return total + Number(invoice.amount || 0);
  }, 0);
  const collectedTotal = invoices
    .filter(function (invoice) { return invoice.status === "Paid"; })
    .reduce(function (total, invoice) { return total + Number(invoice.amount || 0); }, 0);
  const pendingTotal = invoices
    .filter(function (invoice) { return invoice.status === "Pending"; })
    .reduce(function (total, invoice) { return total + Number(invoice.amount || 0); }, 0);

  document.getElementById("report-shipments-text").textContent =
    "Total shipments: " + totalBookings + "\n"
    + "Pending: " + statusCounts["Pending"] + "\n"
    + "In Transit: " + statusCounts["In Transit"] + "\n"
    + "Out for Delivery: " + statusCounts["Out for Delivery"] + "\n"
    + "Delivered: " + statusCounts["Delivered"] + "\n"
    + "Cancelled: " + statusCounts["Cancelled"];

  document.getElementById("report-revenue-text").textContent =
    "Total booking revenue: ₹" + totalRevenue + "\n"
    + "Total invoiced: ₹" + invoicedTotal + "\n"
    + "Collected (Paid): ₹" + collectedTotal + "\n"
    + "Outstanding (Pending): ₹" + pendingTotal;

  const deliveredPercent = totalBookings > 0
    ? Math.round((statusCounts["Delivered"] / totalBookings) * 100)
    : 0;
  let performanceText =
    "Delivered: " + statusCounts["Delivered"] + " of " + totalBookings
    + " shipments (" + deliveredPercent + "%)";

  if (personnel.length === 0) {
    performanceText += "\nNo delivery personnel added yet.";
  } else {
    performanceText += "\nDeliveries by personnel:";
    personnel.forEach(function (person) {
      const assignedBookings = bookings.filter(function (booking) {
        return booking.personnelId === person.id;
      });
      const deliveredByPerson = assignedBookings.filter(function (booking) {
        return booking.status === "Delivered";
      }).length;
      performanceText += "\n" + person.name + ": " + deliveredByPerson + "/" + assignedBookings.length + " delivered";
    });
  }
  document.getElementById("report-performance-text").textContent = performanceText;

  const now = new Date();
  const monthlyBookings = bookings.filter(function (booking) {
    const bookingDate = new Date(booking.date);
    return !isNaN(bookingDate)
      && bookingDate.getMonth() === now.getMonth()
      && bookingDate.getFullYear() === now.getFullYear();
  });
  const monthlyRevenue = monthlyBookings.reduce(function (total, booking) {
    return total + Number(booking.amount || 0);
  }, 0);
  const monthLabel = now.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  document.getElementById("report-monthly-text").textContent =
    "Month: " + monthLabel + "\n"
    + "Bookings this month: " + monthlyBookings.length + "\n"
    + "Revenue this month: ₹" + monthlyRevenue;

  // Fill the breakdown bars with each status's share of all bookings.
  const barIds = {
    "Pending": "pending",
    "In Transit": "in-transit",
    "Out for Delivery": "out-for-delivery",
    "Delivered": "delivered",
    "Cancelled": "cancelled",
  };
  STATUSES.forEach(function (status) {
    const barKey = barIds[status];
    const percent = totalBookings > 0
      ? Math.round((statusCounts[status] / totalBookings) * 100)
      : 0;
    document.getElementById("bar-" + barKey).style.width = percent + "%";
    document.getElementById("bar-count-" + barKey).textContent = statusCounts[status];
  });
}

// ---------- Demo login and registration (not secure authentication) ----------
const USERS_STORAGE_KEY = "courierProUsers";
const SESSION_STORAGE_KEY = "courierProSession";

const loginForm = document.querySelector(".login-form");
const registerForm = document.querySelector(".register-form");
const loginMessage = document.getElementById("login-message");
const registerMessage = document.getElementById("register-message");
const authStatus = document.getElementById("auth-status");
const logoutButton = document.getElementById("logout-button");
const topbarUserName = document.querySelector(".user-name");
const topbarAvatar = document.querySelector(".user-avatar");

let demoUsers = loadList(USERS_STORAGE_KEY, function () { return []; });

// DEMO ONLY: this tiny hash avoids storing the typed password as-is.
// It is NOT secure encryption and must never be used as real authentication.
function hashDemoPassword(password) {
  let hash = 5381;
  for (let index = 0; index < password.length; index++) {
    hash = ((hash << 5) + hash + password.charCodeAt(index)) >>> 0;
  }
  return hash.toString(16);
}

function getSessionUser() {
  try {
    const savedSession = sessionStorage.getItem(SESSION_STORAGE_KEY);
    return savedSession ? JSON.parse(savedSession) : null;
  } catch (error) {
    return null;
  }
}

// Show the current demo session in the auth section and the topbar.
function updateSessionUI() {
  const sessionUser = getSessionUser();

  if (sessionUser) {
    authStatus.textContent =
      "Logged in as " + sessionUser.name + " (" + sessionUser.email + ") — demo session only, not secure authentication.";
    logoutButton.hidden = false;
    topbarUserName.textContent = sessionUser.name;
    topbarAvatar.textContent = sessionUser.name.trim().charAt(0).toUpperCase();
  } else {
    authStatus.textContent = "Not logged in. Log in above, or register a demo account.";
    logoutButton.hidden = true;
    topbarUserName.textContent = "Admin User";
    topbarAvatar.textContent = "A";
  }
}

function showAuthMessage(messageElement, text, isSuccess) {
  messageElement.textContent = text;
  messageElement.className = "form-message " + (isSuccess ? "success" : "error");
}

// Create a demo account after checking the registration form.
registerForm.addEventListener("submit", function (event) {
  event.preventDefault();
  preventDoubleSubmit(registerForm);

  const name = document.getElementById("register-name").value.trim();
  const email = document.getElementById("register-email").value.trim().toLowerCase();
  const phone = document.getElementById("register-phone").value.trim();
  const password = document.getElementById("register-password").value;
  const confirmPassword = document.getElementById("register-confirm-password").value;

  if (!name || !email || !phone || !password || !confirmPassword) {
    showAuthMessage(registerMessage, "Please fill in all the registration fields.", false);
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showAuthMessage(registerMessage, "Please enter a valid email address.", false);
    return;
  }
  if (phone.replace(/\D/g, "").length < 10) {
    showAuthMessage(registerMessage, "Please enter a valid phone number with at least 10 digits.", false);
    return;
  }
  if (password.length < 6) {
    showAuthMessage(registerMessage, "Please choose a password with at least 6 characters (demo only).", false);
    return;
  }
  if (password !== confirmPassword) {
    showAuthMessage(registerMessage, "Passwords do not match. Please try again.", false);
    return;
  }

  const emailAlreadyRegistered = demoUsers.some(function (user) {
    return user.email.toLowerCase() === email;
  });
  if (emailAlreadyRegistered) {
    showAuthMessage(registerMessage, "An account with this email already exists. Please log in instead.", false);
    return;
  }

  demoUsers.push({
    id: makeUniqueId("USR", demoUsers),
    name: name,
    email: email,
    phone: phone,
    passwordHash: hashDemoPassword(password),
  });
  saveList(USERS_STORAGE_KEY, demoUsers);

  // Demo convenience: registration logs the user straight in and shows the
  // dashboard, mirroring a real application's "sign up and continue" flow.
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ name: name, email: email }));
  } catch (error) {
    // The session simply will not be remembered if storage is unavailable.
  }
  updateSessionUI();
  registerForm.reset();
  window.location.hash = "dashboard";
});

// Log in to the demo session when the details match a registered account.
loginForm.addEventListener("submit", function (event) {
  event.preventDefault();
  preventDoubleSubmit(loginForm);

  const email = document.getElementById("login-email").value.trim().toLowerCase();
  const password = document.getElementById("login-password").value;

  if (!email || !password) {
    showAuthMessage(loginMessage, "Please enter your email and password.", false);
    return;
  }

  const user = demoUsers.find(function (demoUser) {
    return demoUser.email.toLowerCase() === email;
  });
  if (!user || user.passwordHash !== hashDemoPassword(password)) {
    showAuthMessage(loginMessage, "Invalid email or password. Please try again.", false);
    return;
  }

  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ name: user.name, email: user.email }));
  } catch (error) {
    // The session simply will not be remembered if storage is unavailable.
  }
  updateSessionUI();
  loginForm.reset();
  window.location.hash = "dashboard";
});

// End the demo session and return to the login/register page.
logoutButton.addEventListener("click", function () {
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (error) {
    // Nothing to remove if storage is unavailable.
  }
  updateSessionUI();
  window.location.hash = "login-register";
});

// Link older bookings to their customers before drawing any tables.
syncCustomersFromBookings();

// Draw the saved bookings and statistics when the page opens.
renderAllBookings();
updateSessionUI();

// ---------- Page navigation: one section shown at a time, chosen by the URL hash ----------
// Sidebar links change the hash (for example #bookings). The hashchange event
// also fires for the browser Back/Forward buttons and for direct links, so
// this single function handles opening, refreshing, and history navigation.
const PAGE_BY_HASH = {
  "": "dashboard",
  "dashboard": "dashboard",
  "bookings": "bookings",
  "tracking": "track-shipment",
  "track-shipment": "track-shipment",
  "personnel": "delivery-personnel",
  "delivery-personnel": "delivery-personnel",
  "routes": "routes",
  "billing": "billing",
  "customers": "customers",
  "reports": "reports",
  "login-register": "login-register",
};

const pageViews = document.querySelectorAll(".page-view");
const sidebarLinks = document.querySelectorAll(".nav-link");

// Topbar title shown for each module.
const PAGE_TITLES = {
  "dashboard": "Dashboard",
  "bookings": "Booking Management",
  "track-shipment": "Shipment Tracking",
  "delivery-personnel": "Delivery Personnel",
  "routes": "Route Management",
  "billing": "Billing & Invoicing",
  "customers": "Customer Management",
  "reports": "Reports",
  "login-register": "Login / Register",
};

// Show one page view, highlight its sidebar link, update the topbar title,
// and close the mobile sidebar.
function showPage(pageId) {
  pageViews.forEach(function (pageView) {
    pageView.classList.toggle("active-page", pageView.id === pageId);
  });

  sidebarLinks.forEach(function (link) {
    link.classList.toggle("active", link.getAttribute("href") === "#" + pageId);
  });

  const pageTitle = document.querySelector(".page-title");
  if (pageTitle) {
    pageTitle.textContent = PAGE_TITLES[pageId] || "Dashboard";
  }

  sidebar.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
  window.scrollTo(0, 0);
}

// Read the current hash and show its page, defaulting to the dashboard.
function showPageFromHash() {
  const hash = window.location.hash.replace("#", "");
  const pageId = PAGE_BY_HASH[hash] || "dashboard";
  showPage(pageId);
}

window.addEventListener("hashchange", showPageFromHash);
showPageFromHash();
