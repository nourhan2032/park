document.addEventListener('DOMContentLoaded', () => {
    console.log("✅ Reservation Script Loaded!");

    // الداتا اللي جاية من الداتابيز (غيرنا الحالة لـ reserved عشان نجرب الإلغاء)
    const reservation = {
        id: 123,
        location: "Garage City Center Mall",
        plate_no: "ASM 1234",
        spot: "VIP-05",
        duration: "2",
        reserve_status: "reserved", // <--- التغيير حصل هنا
        estimated_price: "20.00"
    };

    const actionBtn = document.getElementById('action-btn');
    const statusDiv = document.querySelector('.current-box .status-active');

    // التأكد إن الزرار موجود
    if (actionBtn) {
        console.log("✅ Action Button Found!");

        // هنحدد شكل الزرار الأول بناءً على الحالة
        if (reservation.reserve_status === 'reserved') {
            actionBtn.innerText = 'Cancel';
            actionBtn.className = 'btn-danger'; // هيخلي الزرار أحمر
            if(statusDiv) {
                statusDiv.innerHTML = '<i class="fa-regular fa-clock"></i> Reserved';
                statusDiv.className = 'status-normal'; // هيغير كلمة Active لـ Reserved
            }
        } else {
            actionBtn.innerText = 'Check Out';
            actionBtn.className = 'btn-cyan';
            if(statusDiv) {
                statusDiv.innerHTML = '<i class="fa-solid fa-circle-dot"></i> Active';
                statusDiv.className = 'status-active';
            }
        }

        // إجبار الزرار إنه ينفذ الأكشن لما يتداس عليه
        actionBtn.addEventListener('click', function(e) {
            e.preventDefault(); 
            console.log("🖱️ Button Clicked!");

            if (reservation.reserve_status === 'reserved') {
                openCancelModal(reservation);
            } else {
                openCheckoutModal(reservation);
            }
        });
        
    } else {
        console.error("❌ Error: Action Button NOT found in HTML!");
    }
});

// ==========================================
// فانكشن فتح فورم الإلغاء
function openCancelModal(data) {
    console.log("Opening Cancel Modal...");
    const modal = document.getElementById('cancel-modal');
    
    if (modal) {
        modal.classList.add('show');
        modal.style.display = 'flex'; 
        modal.style.visibility = 'visible';
        modal.style.opacity = '1';
        modal.style.zIndex = '999999'; 
        
        if(document.getElementById('cancel-plate')) {
            document.getElementById('cancel-plate').innerText = data.plate_no;
        }
        
        document.getElementById('confirm-cancel-btn').onclick = function() {
            submitCancelToBackend(data.id);
        };
    }
}

// فانكشن فتح فورم التشيك أوت
function openCheckoutModal(data) {
    console.log("Opening Checkout Modal...");
    const modal = document.getElementById('checkout-modal');
    
    if (modal) {
        modal.classList.add('show');
        modal.style.display = 'flex'; 
        modal.style.visibility = 'visible';
        modal.style.opacity = '1';
        modal.style.zIndex = '999999'; 
        
        if(document.getElementById('checkout-location')) document.getElementById('checkout-location').innerText = data.location;
        if(document.getElementById('checkout-plate')) document.getElementById('checkout-plate').innerText = data.plate_no;
        if(document.getElementById('checkout-spot')) document.getElementById('checkout-spot').innerText = data.spot;
        if(document.getElementById('checkout-duration')) document.getElementById('checkout-duration').innerText = data.duration;
        if(document.getElementById('checkout-price')) document.getElementById('checkout-price').innerText = data.estimated_price;
        
        document.getElementById('confirm-checkout-btn').onclick = function() {
            submitCheckoutToBackend(data.id);
        };
    }
}

// فانكشن بسيطة لقفل أي مودال
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('show');
        modal.style.opacity = '0';
        setTimeout(() => { 
            modal.style.display = 'none'; 
            modal.style.visibility = 'hidden';
        }, 300); 
    }
}

// ==========================================
// دوال التنفيذ والتأكيد
function submitCancelToBackend(id) {
    console.log("Cancelling reservation ID:", id);
    
    // إظهار رسالة تأكيد للمستخدم
    alert("❌ Reservation Cancelled Successfully.");

    // تعديل شكل البوكس في الصفحة عشان يبان إنه اتلغى
    const currentBox = document.querySelector('.current-box');
    if(currentBox) {
        const statusDiv = currentBox.querySelector('.split-row > div:first-child');
        if(statusDiv) {
            statusDiv.className = 'status-danger';
            statusDiv.innerHTML = '<i class="fa-solid fa-ban"></i> Cancelled';
        }
        const actionBtn = document.getElementById('action-btn');
        if(actionBtn) actionBtn.style.display = 'none'; // بنخفي زرار الإلغاء بعد ما يلغي
    }
    closeModal('cancel-modal'); 
}

function submitCheckoutToBackend(id) {
    alert("✅ Checkout Successful! Your session has ended and payment is confirmed.");
    const currentBox = document.querySelector('.current-box');
    if(currentBox) {
        currentBox.style.opacity = '0.6'; 
        const statusIcon = currentBox.querySelector('.status-active, .status-normal');
        if(statusIcon) {
            statusIcon.className = 'status-normal';
            statusIcon.innerHTML = 'Checked Out';
        }
        const actionBtn = document.getElementById('action-btn');
        if(actionBtn) actionBtn.style.display = 'none'; 
    }
    closeModal('checkout-modal'); 
}