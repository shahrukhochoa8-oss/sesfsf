// --- DATOS INICIALES (SIMULACIÓN DE BASE DE DATOS) ---
const booksData = [
    { id: 'B1', code: 'LIB-101', title: 'Ingeniería de Software: Un Enfoque Práctico', author: 'Roger Pressman', available: true },
    { id: 'B2', code: 'LIB-104', title: 'Clean Code: Manual de Estilo para Desarrollo Ágil', author: 'Robert C. Martin', available: true },
    { id: 'B3', code: 'LIB-205', title: 'Sistemas de Bases de Datos: Diseño e Implementación', author: 'Carlos Coronel', available: true },
    { id: 'B4', code: 'LIB-310', title: 'Arquitectura de Computadoras y Ensamblador', author: 'William Stallings', available: true },
    { id: 'B5', code: 'LIB-412', title: 'Diseño de Interacción y Experiencia de Usuario (UX)', author: 'Helen Sharp', available: true }
];

const roomsData = [
    {
        id: 'R1',
        number: 'Sala 101',
        floor: '1',
        capacity: '6 personas',
        available: true,
        schedules: ['08:00 - 10:00', '10:00 - 12:00', '14:00 - 16:00', '16:00 - 18:00']
    },
    {
        id: 'R2',
        number: 'Sala 102',
        floor: '1',
        capacity: '4 personas',
        available: true,
        schedules: ['09:00 - 11:00', '13:00 - 15:00', '17:00 - 19:00']
    },
    {
        id: 'R3',
        number: 'Sala 204',
        floor: '2',
        capacity: '8 personas',
        available: true,
        schedules: ['08:00 - 10:00', '11:00 - 13:00', '15:00 - 17:00', '18:00 - 20:00']
    },
    {
        id: 'R4',
        number: 'Sala 301',
        floor: '3',
        capacity: '10 personas (Proyector)',
        available: true,
        schedules: ['10:00 - 12:00', '14:00 - 16:00', '18:00 - 20:00']
    }
];

let historyData = [
    {
        type: 'book',
        code: 'LIB-089',
        name: 'Matemática Discreta y sus Aplicaciones',
        detail: 'Plazo límite: Mañana, 18:00 hrs',
        status: 'Pronto a devolver',
        dueSoon: true
    }
];

let currentUser = null;
let selectedResource = null;
let currentHistoryTab = 'all';

// --- REFERENCIAS AL DOM ---
const loginView = document.getElementById('login-view');
const appView = document.getElementById('app-view');
const loginForm = document.getElementById('login-form');
const headerUserInfo = document.getElementById('header-user-info');
const btnLogout = document.getElementById('btn-logout');

const searchInput = document.getElementById('search-input');
const filterType = document.getElementById('filter-type');
const filterFloor = document.getElementById('filter-floor');
const btnClearSearch = document.getElementById('btn-clear-search');
const mobileSearchResults = document.getElementById('mobile-search-results');

const booksList = document.getElementById('books-list');
const roomsList = document.getElementById('rooms-list');
const historyList = document.getElementById('history-list');
const countBooks = document.getElementById('count-books');
const countRooms = document.getElementById('count-rooms');

const modal = document.getElementById('reservation-modal');
const modalTitle = document.getElementById('modal-title');
const modalItemDetails = document.getElementById('modal-item-details');
const modalBookSection = document.getElementById('modal-book-section');
const modalRoomSection = document.getElementById('modal-room-section');
const bookDeadlineText = document.getElementById('book-deadline-text');
const roomScheduleSelect = document.getElementById('room-schedule-select');
const btnCancelModal = document.getElementById('btn-cancel-modal');
const btnConfirmModal = document.getElementById('btn-confirm-modal');

// --- 1. INICIO Y CIERRE DE SESIÓN ---
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = document.getElementById('user-code').value.trim();
    const email = document.getElementById('user-email').value.trim();

    currentUser = { code, email };
    headerUserInfo.textContent = `${code} · ${email}`;

    loginView.classList.add('hidden');
    appView.classList.remove('hidden');
    renderAll();
});

btnLogout.addEventListener('click', () => {
    currentUser = null;
    loginForm.reset();
    appView.classList.add('hidden');
    loginView.classList.remove('hidden');
});

// --- 2. FILTRADO Y BÚSQUEDA ---
filterType.addEventListener('change', () => {
    if (filterType.value === 'room-floor') {
        filterFloor.classList.remove('hidden');
    } else {
        filterFloor.classList.add('hidden');
        filterFloor.value = '';
    }
    renderAll();
});

searchInput.addEventListener('input', renderAll);
filterFloor.addEventListener('change', renderAll);

btnClearSearch.addEventListener('click', () => {
    searchInput.value = '';
    filterType.value = 'all';
    filterFloor.value = '';
    filterFloor.classList.add('hidden');
    renderAll();
});

function getFilteredResources() {
    const query = searchInput.value.toLowerCase().trim();
    const type = filterType.value;
    const floor = filterFloor.value;

    let filteredBooks = booksData.filter(b => b.available);
    let filteredRooms = roomsData.filter(r => r.available);

    if (type === 'book-code') {
        filteredRooms = [];
        filteredBooks = filteredBooks.filter(b => b.code.toLowerCase().includes(query));
    } else if (type === 'book-name') {
        filteredRooms = [];
        filteredBooks = filteredBooks.filter(b => b.title.toLowerCase().includes(query));
    } else if (type === 'room-num') {
        filteredBooks = [];
        filteredRooms = filteredRooms.filter(r => r.number.toLowerCase().includes(query));
    } else if (type === 'room-floor') {
        filteredBooks = [];
        filteredRooms = filteredRooms.filter(r => {
            const matchesFloor = floor === '' || r.floor === floor;
            const matchesText = query === '' || r.floor.includes(query) || r.number.toLowerCase().includes(query);
            return matchesFloor && matchesText;
        });
    } else if (query !== '') {
        filteredBooks = filteredBooks.filter(b =>
            b.code.toLowerCase().includes(query) ||
            b.title.toLowerCase().includes(query) ||
            b.author.toLowerCase().includes(query)
        );
        filteredRooms = filteredRooms.filter(r =>
            r.number.toLowerCase().includes(query) ||
            `piso ${r.floor}`.includes(query)
        );
    }

    return { filteredBooks, filteredRooms };
}

// --- 3. RENDERIZADO DE PANELES ---
function createBookCard(book) {
    const div = document.createElement('div');
    div.className = 'resource-card';
    div.innerHTML = `
        <div class="resource-info">
            <h4><span class="tag-code">${book.code}</span>${book.title}</h4>
            <p class="resource-meta">Autor: ${book.author}</p>
        </div>
        <button class="btn-primary" onclick="openModal('book', '${book.id}')">Seleccionar</button>
    `;
    return div;
}

function createRoomCard(room) {
    const div = document.createElement('div');
    div.className = 'resource-card';
    div.innerHTML = `
        <div class="resource-info">
            <h4><span class="tag-code">Piso ${room.floor}</span>${room.number}</h4>
            <p class="resource-meta">${room.capacity} · ${room.schedules.length} horarios disponibles</p>
        </div>
        <button class="btn-primary" onclick="openModal('room', '${room.id}')">Seleccionar</button>
    `;
    return div;
}

function renderAll() {
    const { filteredBooks, filteredRooms } = getFilteredResources();

    booksList.innerHTML = '';
    countBooks.textContent = filteredBooks.length;
    if (filteredBooks.length === 0) {
        booksList.innerHTML = '<p class="resource-meta">No hay libros disponibles con ese criterio.</p>';
    } else {
        filteredBooks.forEach(book => booksList.appendChild(createBookCard(book)));
    }

    roomsList.innerHTML = '';
    countRooms.textContent = filteredRooms.length;
    if (filteredRooms.length === 0) {
        roomsList.innerHTML = '<p class="resource-meta">No hay salas disponibles con ese criterio.</p>';
    } else {
        filteredRooms.forEach(room => roomsList.appendChild(createRoomCard(room)));
    }

    mobileSearchResults.innerHTML = '';
    if (filteredBooks.length === 0 && filteredRooms.length === 0) {
        mobileSearchResults.innerHTML = '<p class="resource-meta">Sin resultados encontrados.</p>';
    } else {
        filteredBooks.forEach(book => mobileSearchResults.appendChild(createBookCard(book)));
        filteredRooms.forEach(room => mobileSearchResults.appendChild(createRoomCard(room)));
    }

    renderHistory();
}

function renderHistory() {
    historyList.innerHTML = '';

    const filtered = historyData.filter(item => {
        if (currentHistoryTab === 'books') return item.type === 'book';
        if (currentHistoryTab === 'rooms') return item.type === 'room';
        if (currentHistoryTab === 'due-soon') return item.dueSoon === true;
        return true;
    });

    if (filtered.length === 0) {
        historyList.innerHTML = '<p class="resource-meta">No hay registros en esta vista.</p>';
        return;
    }

    filtered.forEach(item => {
        const card = document.createElement('div');
        card.className = `history-card ${item.dueSoon ? 'due-soon' : ''}`;
        card.innerHTML = `
            <div>
                <h4><span class="tag-code">${item.code}</span>${item.name}</h4>
                <p class="resource-meta" style="margin-top:0.35rem;">${item.detail}</p>
            </div>
            <span class="status-pill ${item.dueSoon ? 'status-warning' : 'status-active'}">
                ${item.status}
            </span>
        `;
        historyList.appendChild(card);
    });
}

document.querySelectorAll('.h-tab').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.h-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentHistoryTab = btn.dataset.htab;
        renderHistory();
    });
});

// --- 4. MODAL DE RESERVA (LIBRO Y SALA) ---
function calculateReturnDeadline(daysToAdd = 3) {
    const date = new Date();
    date.setDate(date.getDate() + daysToAdd);
    return date.toLocaleDateString('es-PE', {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
    }) + ' · 20:00 hrs';
}

window.openModal = function(type, id) {
    if (type === 'book') {
        const book = booksData.find(b => b.id === id);
        if (!book) return;
        selectedResource = { type: 'book', data: book };

        modalTitle.textContent = 'Reservar libro';
        modalItemDetails.innerHTML = `
            <strong>Código:</strong> ${book.code}<br>
            <strong>Título:</strong> ${book.title}<br>
            <strong>Autor:</strong> ${book.author}
        `;

        modalBookSection.classList.remove('hidden');
        modalRoomSection.classList.add('hidden');
        bookDeadlineText.textContent = calculateReturnDeadline(3);

    } else if (type === 'room') {
        const room = roomsData.find(r => r.id === id);
        if (!room) return;
        selectedResource = { type: 'room', data: room };

        modalTitle.textContent = 'Reservar sala de estudio';
        modalItemDetails.innerHTML = `
            <strong>Sala:</strong> ${room.number} (Piso ${room.floor})<br>
            <strong>Capacidad:</strong> ${room.capacity}
        `;

        modalRoomSection.classList.remove('hidden');
        modalBookSection.classList.add('hidden');

        roomScheduleSelect.innerHTML = '';
        room.schedules.forEach(slot => {
            const option = document.createElement('option');
            option.value = slot;
            option.textContent = slot;
            roomScheduleSelect.appendChild(option);
        });
    }

    modal.classList.remove('hidden');
};

btnCancelModal.addEventListener('click', () => {
    modal.classList.add('hidden');
    selectedResource = null;
});

btnConfirmModal.addEventListener('click', () => {
    if (!selectedResource) return;

    if (selectedResource.type === 'book') {
        const book = selectedResource.data;
        book.available = false;

        historyData.unshift({
            type: 'book',
            code: book.code,
            name: book.title,
            detail: `Plazo límite de devolución: ${bookDeadlineText.textContent}`,
            status: 'Libro Reservado',
            dueSoon: false
        });
    } else if (selectedResource.type === 'room') {
        const room = selectedResource.data;
        const chosenSlot = roomScheduleSelect.value;

        room.schedules = room.schedules.filter(s => s !== chosenSlot);
        if (room.schedules.length === 0) {
            room.available = false;
        }

        historyData.unshift({
            type: 'room',
            code: `Piso ${room.floor}`,
            name: room.number,
            detail: `Horario reservado: ${chosenSlot}`,
            status: 'Sala Reservada',
            dueSoon: false
        });
    }

    modal.classList.add('hidden');
    selectedResource = null;
    renderAll();
});

// --- 5. NAVEGACIÓN INFERIOR EN MÓVIL (4 BOTONES) ---
const mobileNavButtons = document.querySelectorAll('.mobile-bottom-nav .nav-btn');
const mobileSections = document.querySelectorAll('.main-content section.panel');

mobileNavButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        mobileNavButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const targetId = btn.dataset.target;
        mobileSections.forEach(sec => {
            if (sec.id === targetId) {
                sec.classList.add('active-mobile-tab');
            } else {
                sec.classList.remove('active-mobile-tab');
            }
        });
    });
});