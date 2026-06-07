let map;
let userMarker; 

function initMap() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const userLocation = { lat: position.coords.latitude, lng: position.coords.longitude };

                // Default map zoom for the dashboard
                map = new google.maps.Map(document.getElementById("map"), {
                    center: userLocation, 
                    zoom: 14, 
                    disableDefaultUI: true 
                });

                // Standard blue user marker
                userMarker = new google.maps.Marker({
                    position: userLocation,
                    map: map,
                    icon: {
                        path: google.maps.SymbolPath.CIRCLE,
                        fillColor: '#4285F4',
                        fillOpacity: 1,
                        strokeColor: 'white',
                        strokeWeight: 2,
                        scale: 7
                    }
                });

                // تمرير موقع المستخدم للدالة عشان نحسب المسافات
                addSmartGarages(userLocation); 
            },
            () => { alert("Please allow location access to display your position on the map."); }
        );
    }
}

// Add garage markers to the map and update sidebar distances
function addSmartGarages(userLocation) {
    const projectGarages = [
        { name: "Cairo Festival City", lat: 30.02902868528596, lng: 31.407601026981595, free: 15, total: 50 },
        { name: "Citystars Mall", lat: 30.073657271502093, lng: 31.347216211636002, free: 5, total: 20 },
        { name: "Downtown Mall", lat: 30.020603909161768, lng: 31.416987712121415, free: 8, total: 40 },
        { name: "City Centre Almaza", lat: 30.0809616907494, lng: 31.364966669278488, free: 12, total: 30 },
        { name: "Mall of Arabia", lat: 30.006855308588154, lng: 30.9753847751759, free: 10, total: 60 },
        { name: "Mall of Egypt", lat: 29.973321066050424, lng: 31.019307688667926, free: 0, total: 35 }
    ];

    const bounds = new google.maps.LatLngBounds();
    const cards = document.querySelectorAll('.garage-card');

    // حساب المسافة لكل جراج
    const garagesWithDistance = projectGarages.map(garage => {
        const distanceMeters = calculateDistance(
            userLocation.lat,
            userLocation.lng,
            garage.lat,
            garage.lng
        );

        return {
            ...garage,
            distanceMeters
        };
    });

    // ترتيب الجراجات حسب الأقرب
    const nearestGarages = garagesWithDistance
        .sort((a, b) => a.distanceMeters - b.distanceMeters)
        .slice(0, 3);

    // أسماء أقرب 3 جراجات
    const nearestGarageNames = nearestGarages.map(
        garage => garage.name
    );

    // إخفاء الجراجات البعيدة فقط
    cards.forEach(card => {
        const titleElement = card.querySelector('h4');

        if (!titleElement) return;

        const garageName =
            titleElement.innerText.trim();

        if (
            !nearestGarageNames.includes(
                garageName
            )
        ) {
            card.style.display = 'none';
        } else {
            // يرجع للشكل الأصلي من CSS
            card.style.display = '';
        }
    });

    // عرض أقرب 3 جراجات على الماب
    nearestGarages.forEach(garage => {

        const garageLocation = {
            lat: garage.lat,
            lng: garage.lng
        };

        bounds.extend(garageLocation);

        // Marker
        const marker =
            new google.maps.Marker({
                position: garageLocation,
                map: map,
                title: garage.name
            });

        // المسافة
        const distanceKm =
            (
                garage.distanceMeters / 1000
            ).toFixed(1);

        // تحديث الكروت
        cards.forEach(card => {
            const titleElement =
                card.querySelector('h4');

            if (
                titleElement &&
                titleElement.innerText.trim() ===
                    garage.name
            ) {

                // تحديث المسافة
                const distanceElement =
                    card.querySelector('p');

                if (distanceElement) {
                    distanceElement.innerHTML =
                        `<i class="fa-solid fa-location-dot"></i> ${distanceKm} km away`;
                }

                // تحديث عدد الأماكن
                const statusElement =
                    card.querySelector(
                        '.garage-status span'
                    );

                if (statusElement) {
                    statusElement.innerText =
                        garage.free > 0
                            ? `${garage.free} Spots`
                            : 'Full';
                }

                // تحديث زر الحجز
                const bookBtn =
                    card.querySelector(
                        '.open-booking-btn'
                    );

                if (bookBtn) {

                    if (garage.free <= 0) {
                        bookBtn.disabled = true;
                        bookBtn.style.opacity =
                            '0.5';
                        bookBtn.style.cursor =
                            'not-allowed';
                    } else {
                        bookBtn.disabled =
                            false;
                        bookBtn.style.opacity =
                            '1';
                        bookBtn.style.cursor =
                            'pointer';
                    }
                }

                // تحديث اللون
                const garageStatus =
                    card.querySelector(
                        '.garage-status'
                    );

                if (garageStatus) {
                    garageStatus.classList.remove(
                        'success',
                        'danger'
                    );

                    garageStatus.classList.add(
                        garage.free > 0
                            ? 'success'
                            : 'danger'
                    );
                }
            }
        });

        // Info window
        const statusClass =
            garage.free > 0
                ? "free-slots"
                : "busy-slots";

        const statusText =
            garage.free > 0
                ? `${garage.free} spots available`
                : "Fully occupied";

        const infoContent = `
            <div class="info-box" style="color: #0f172a; padding: 5px;">
                <h4 style="margin: 0 0 5px 0;">
                    ${garage.name}
                </h4>

                <p style="margin: 0 0 5px 0; font-size: 0.9rem;">
                    Capacity: ${garage.total} cars
                </p>

                <p style="margin: 0; font-weight: bold;"
                   class="${statusClass}">
                   ${statusText}
                </p>
            </div>
        `;

        const infowindow =
            new google.maps.InfoWindow({
                content: infoContent
            });

        marker.addListener("click", () => {
            infowindow.open(map, marker);
        });
    });

    // يظبط الكاميرا على أقرب 3
    map.fitBounds(bounds);
}

/* =========================================
   Math Functions for Distance
========================================= */
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371000; 
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))); 
}

/* =========================================
   Booking Modal Logic & Dynamic Pricing
========================================= */

// 1. محاكاة الداتا اللي جاية من الـ Database (Dynamic Pricing & User Cars)
const dbData = {
    // أسعار الركنة (بتتحدث من الـ Backend)
    dynamicPrices: {
        standard: 15.0, // 15 جنيه للساعة
        vip: 40.0,      // 40 جنيه للساعة
        special_needs: 10.0 // مجاني أو بسعر رمزي
    },
    // عربيات اليوزر المتسجلة
    userVehicles: [
        "أ ب ج - 1234",
        "س ص ع - 9876"
    ]
};

const bookingModal = document.getElementById('bookingModal');
const closeBookingBtn = document.getElementById('closeBookingBtn');
const openBookingBtns = document.querySelectorAll('.open-booking-btn'); 

const minusBtn = document.getElementById('minusHour');
const plusBtn = document.getElementById('plusHour');
const durationDisplay = document.getElementById('durationDisplay');
const spotRadios = document.querySelectorAll('input[name="spotType"]');
const finalPriceDisplay = document.getElementById('finalPriceDisplay');
const bookingForm = document.getElementById('bookingForm');
const vehicleSelect = document.getElementById('vehicleSelect'); // الـ Dropdown بتاع العربيات

let currentHours = 1;

// دالة لتجهيز الداتا جوه الـ Modal أول ما يفتح
function initializeModalData() {
    // أ. عرض أسعار كل ركنة تحت الأيقونة بتاعتها
    document.getElementById('price-standard').innerText = `${dbData.dynamicPrices.standard} EGP/h`;
    document.getElementById('price-vip').innerText = `${dbData.dynamicPrices.vip} EGP/h`;
    document.getElementById('price-special').innerText = `${dbData.dynamicPrices.special_needs} EGP/h`;

    // ب. تعبئة قائمة العربيات (Dropdown)
    if (vehicleSelect) {
        vehicleSelect.innerHTML = ''; // تفريغ القائمة القديمة
        dbData.userVehicles.forEach((car, index) => {
            const option = document.createElement('option');
            option.value = car;
            option.text = `🚗 Plate: ${car}`;
            // بنخلي أول عربية هي الـ Default دايماً
            if (index === 0) option.selected = true; 
            vehicleSelect.appendChild(option);
        });
    }

    // ج. تصفير الساعات وحساب السعر المبدئي
    currentHours = 1;
    if(durationDisplay) durationDisplay.innerText = currentHours;
    calculatePrice();
}

// Open modal when 'Book Now' is clicked
if (openBookingBtns.length > 0) {
    openBookingBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (btn.hasAttribute('disabled')) return;

            const card = btn.closest('.garage-card');
            const garageName = card.querySelector('h4').innerText;
            localStorage.setItem('selectedGarageName', garageName);

            document.querySelector('.booking-header p').innerText = garageName;

            // استدعاء دالة تجهيز الداتا قبل فتح المودال
            initializeModalData();
            
            bookingModal.classList.add('active');
        });
    });
}

if (closeBookingBtn) {
    closeBookingBtn.addEventListener('click', () => bookingModal.classList.remove('active'));
}

// 2. الحسبة الجديدة للـ Possible Estimated Total
function calculatePrice() {
    // بنجيب الـ value بتاعت الركنة اللي اليوزر مختارها (standard, vip, special_needs)
    const selectedSpot = document.querySelector('input[name="spotType"]:checked').value;
    
    // بنقرا السعر بتاعها من الـ Database Object مباشرة
    const pricePerHour = dbData.dynamicPrices[selectedSpot]; 
    
    // بنضرب السعر في عدد الساعات
    let total = (pricePerHour * currentHours).toFixed(2);
    
    // بنعرضه لليوزر
    finalPriceDisplay.innerText = total;
}

if (plusBtn) {
    plusBtn.addEventListener('click', () => {
        if (currentHours < 24) {
            currentHours++;
            durationDisplay.innerText = currentHours;
            calculatePrice();
        }
    });
}
if (minusBtn) {
    minusBtn.addEventListener('click', () => {
        if (currentHours > 1) {
            currentHours--;
            durationDisplay.innerText = currentHours;
            calculatePrice();
        }
    });
}

// تحديث السعر التوتال فوراً لو اليوزر غير نوع الركنة
if (spotRadios.length > 0) {
    spotRadios.forEach(radio => {
        radio.addEventListener('change', calculatePrice);
    });
}






// --- داتا الركنات (بتحاكي الـ Database) ---
const parkingSlotsData = {
    vip: [ 
        { id: 'V-01', status: 'available' }, 
        { id: 'V-02', status: 'occupied' },
        { id: 'V-03', status: 'available' }
    ],
    special_needs: [ 
        { id: 'S-01', status: 'available' }, 
        { id: 'S-02', status: 'occupied' } 
    ],
    standard: [ 
        { id: 'A-01', status: 'occupied' }, 
        { id: 'A-02', status: 'available' }, 
        { id: 'A-03', status: 'available' }, 
        { id: 'A-04', status: 'occupied' },
        { id: 'A-05', status: 'available' },
        { id: 'A-06', status: 'occupied' }
    ]
};

// تعريف المتغيرات
const chooseSlotBtn = document.getElementById('chooseSlotBtn');
const slotDashboardModal = document.getElementById('slotDashboardModal');
const closeSlotDashboardBtn = document.getElementById('closeSlotDashboardBtn');
const selectedSlotDisplay = document.getElementById('selectedSlotDisplay');
const chosenSlotText = document.getElementById('chosenSlotText');
const changeSlotBtn = document.getElementById('changeSlotBtn');

let userChosenSlot = null; // هنخزن فيها الركنة اللي اليوزر اختارها

// دالة رسم المخطط بناءً على الفئة المختارة
function renderParkingLayout() {
    // نعرف اليوزر مختار Standard ولا VIP ولا Accessible
    const currentCategory = document.querySelector('input[name="spotType"]:checked').value; 
    
    // دالة داخلية لرسم كل Zone لوحده
    const renderZone = (gridId, categoryKey) => {
        const grid = document.getElementById(gridId);
        grid.innerHTML = ''; // تفريغ القديم
        
        parkingSlotsData[categoryKey].forEach(slot => {
            // لو الفئة دي مش هي اللي اليوزر مختارها، اقفلها (Locked)
            const isLocked = currentCategory !== categoryKey;
            const isAvailable = slot.status === 'available';
            
            let boxClass = 'slot-box-ui';
            let icon = 'fa-car';
            let statusText = '';

            if (isLocked) {
                boxClass += ' locked';
                icon = 'fa-lock';
                statusText = 'Locked';
            } else if (isAvailable) {
                boxClass += ' available';
                statusText = 'متاح';
            } else {
                boxClass += ' occupied';
                statusText = 'مشغول';
            }

            const clickAction = (!isLocked && isAvailable) ? `onclick="confirmSlotSelection('${slot.id}')"` : '';

            const boxHTML = `
                <div class="${boxClass}" ${clickAction}>
                    <i class="fa-solid ${icon}" style="font-size: 1.5rem;"></i>
                    <span class="slot-name-ui">${slot.id}</span>
                    <span class="status-badge">${statusText}</span>
                </div>
            `;
            grid.innerHTML += boxHTML;
        });
    };

    renderZone('vipSlotsGrid', 'vip');
    renderZone('accessibleSlotsGrid', 'special_needs');
    renderZone('standardSlotsGrid', 'standard');
}

// 1. فتح مخطط الجراج عند الضغط على الزرار
chooseSlotBtn.addEventListener('click', () => {
    renderParkingLayout();
    slotDashboardModal.classList.add('active');
});

changeSlotBtn.addEventListener('click', () => {
    renderParkingLayout();
    slotDashboardModal.classList.add('active');
});

// 2. قفل المخطط
closeSlotDashboardBtn.addEventListener('click', () => {
    slotDashboardModal.classList.remove('active');
});

// 3. تأكيد اختيار الركنة
window.confirmSlotSelection = function(slotId) {
    userChosenSlot = slotId; // حفظ الركنة
    slotDashboardModal.classList.remove('active'); // نقفل المخطط
    
    // نخفي الزرار ونظهر اسم الركنة
    chooseSlotBtn.style.display = 'none';
    selectedSlotDisplay.style.display = 'flex';
    chosenSlotText.innerText = `Slot: ${slotId}`;
};

// --- تحديث مهم جداً: لو اليوزر غير الفئة (مثلاً من Standard لـ VIP) ---
// لازم نلغي الركنة اللي كان مختارها عشان ميبقاش مختار ركنة Standard وهو بيحاسب على VIP
if (spotRadios.length > 0) {
    spotRadios.forEach(radio => {
        radio.addEventListener('change', () => {
            calculatePrice(); // تحديث السعر
            
            // تصفير الركنة
            userChosenSlot = null;
            chooseSlotBtn.style.display = 'block';
            selectedSlotDisplay.style.display = 'none';
        });
    });
}

// 4. حفظ البيانات والانتقال لصفحة الدفع (مع فحص اختيار الركنة)
if (bookingForm) {
    bookingForm.addEventListener('submit', (e) => {
        e.preventDefault(); // نمنع الفورم إنها تعمل Refresh

        // --- الفحص الذكي الاحترافي ---
        if (!userChosenSlot) {
            // نغير لون الزرار لأحمر
            chooseSlotBtn.style.setProperty('border-color', '#ef4444', 'important');
            chooseSlotBtn.style.setProperty('color', '#ef4444', 'important');
            
            // نغير النص اللي جوه الزرار نفسه عشان اليوزر يفهم إنه نسي يختار
            chooseSlotBtn.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> Please choose your slot first!';
            
            return; // نوقف الكود هنا
        }

        const finalPrice = finalPriceDisplay.innerText;
        const selectedVehicle = document.getElementById('vehicleSelect').value; 
        
        // نحفظ كل الداتا في الـ LocalStorage 
        localStorage.setItem('bookingPrice', finalPrice);
        localStorage.setItem('bookedVehicle', selectedVehicle);
        localStorage.setItem('bookedSlot', userChosenSlot); 
        
        // توجيه لصفحة الدفع
        window.location.href = 'payment.html';
    });
}

// لما اليوزر ياخد باله ويدوس على الزرار الأحمر، نرجعه لشكله الطبيعي ونفتح المخطط
chooseSlotBtn.addEventListener('click', () => {
    // نرجع الألوان لطبيعتها
    chooseSlotBtn.style.setProperty('border-color', '#00c2b8', 'important');
    chooseSlotBtn.style.setProperty('color', '#00c2b8', 'important');
    
    // نرجع النص الأصلي
    chooseSlotBtn.innerHTML = '<i class="fa-solid fa-map"></i> Choose Your Slot';
    
    // نفتح مخطط الجراج
    renderParkingLayout();
    slotDashboardModal.classList.add('active');
});