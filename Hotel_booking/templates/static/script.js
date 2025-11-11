// Загрузка данных отеля при загрузке страницы
document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const hotelId = urlParams.get('id');
    
    if (hotelId) {
        await loadHotelDetails(hotelId);
        await loadHotelReviews(hotelId);
    } else {
        showError('ID отеля не указан');
    }
});

// Загрузка деталей отеля
async function loadHotelDetails(hotelId) {
    try {
        const response = await fetch(`/hotels/${hotelId}`);
        if (!response.ok) throw new Error('Отель не найден');
        
        const hotel = await response.json();
        displayHotelDetails(hotel);
    } catch (error) {
        showError('Ошибка загрузки данных отеля: ' + error.message);
    }
}

// Отображение деталей отеля
function displayHotelDetails(hotel) {
    document.getElementById('hotelName').textContent = hotel.name;
    document.getElementById('hotelStars').textContent = '⭐'.repeat(hotel.stars) + ` ${hotel.stars} звезд`;
    document.getElementById('hotelLocation').textContent = `📍 ${hotel.city}, ${hotel.address}`;
    document.getElementById('hotelDescription').textContent = hotel.description || 'Описание отсутствует';
}

// Проверка доступности номеров
async function checkAvailability() {
    const checkIn = document.getElementById('checkIn').value;
    const checkOut = document.getElementById('checkOut').value;
    const hotelId = new URLSearchParams(window.location.search).get('id');
    
    if (!checkIn || !checkOut) {
        showError('Пожалуйста, выберите даты заезда и выезда');
        return;
    }
    
    if (checkIn >= checkOut) {
        showError('Дата выезда должна быть позже даты заезда');
        return;
    }
    
    try {
        showLoading('#roomsList');
        document.getElementById('roomsAvailability').style.display = 'block';
        
        const response = await fetch(`/hotels/search?city=&date_from=${checkIn}&date_to=${checkOut}`);
        const hotels = await response.json();
        
        const currentHotel = hotels.find(h => h.id == hotelId);
        if (currentHotel && currentHotel.available_rooms) {
            displayAvailableRooms(currentHotel.available_rooms);
        } else {
            document.getElementById('roomsList').innerHTML = '<p class="empty-state">Нет доступных номеров на выбранные даты</p>';
        }
    } catch (error) {
        showError('Ошибка проверки доступности: ' + error.message);
    }
}

// Отображение доступных номеров
function displayAvailableRooms(rooms) {
    const roomsList = document.getElementById('roomsList');
    
    if (rooms.length === 0) {
        roomsList.innerHTML = '<p class="empty-state">Нет доступных номеров на выбранные даты</p>';
        return;
    }
    
    roomsList.innerHTML = rooms.map(room => `
        <div class="room-card">
            <div class="room-info">
                <div>
                    <h4>${room.room_type || 'Стандартный номер'}</h4>
                    <p>💺 Вместимость: ${room.capacity} человек</p>
                    <p>🛌 Доступно номеров: ${room.available}</p>
                </div>
                <div class="room-price">${room.price} ₽/ночь</div>
            </div>
            <div class="actions">
                <button onclick="bookRoom(${room.id})" class="btn">Забронировать</button>
            </div>
        </div>
    `).join('');
}

// Бронирование номера
async function bookRoom(roomId) {
    const checkIn = document.getElementById('checkIn').value;
    const checkOut = document.getElementById('checkOut').value;
    
    if (!checkIn || !checkOut) {
        showError('Пожалуйста, выберите даты заезда и выезда');
        return;
    }
    
    try {
        const response = await fetch('/bookings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({
                room_id: roomId,
                date_from: checkIn,
                date_to: checkOut
            })
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Ошибка бронирования');
        }
        
        const booking = await response.json();
        showSuccess('Бронирование успешно создано!');
        setTimeout(() => {
            window.location.href = '/profile';
        }, 2000);
        
    } catch (error) {
        showError('Ошибка бронирования: ' + error.message);
    }
}

// Загрузка отзывов
async function loadHotelReviews(hotelId) {
    try {
        const response = await fetch(`/reviews/hotel/${hotelId}`);
        const reviews = await response.json();
        displayReviews(reviews);
    } catch (error) {
        console.error('Ошибка загрузки отзывов:', error);
    }
}

// Вспомогательные функции
function showLoading(selector) {
    document.querySelector(selector).innerHTML = '<div class="loading">Загрузка...</div>';
}

function showError(message) {
    alert(message); // Можно заменить на красивый toast
}

function showSuccess(message) {
    alert(message); // Можно заменить на красивый toast
}