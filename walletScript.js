/* =====================================================
   Theme Toggle Logic (Dark/Light Mode)
===================================================== */
const toggleBtn = document.getElementById("themeToggle");

if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
        // تبديل كلاس الوضع النهاري
        document.body.classList.toggle("light-mode");
        
        // تغيير أيقونة الشمس والقمر
        if (document.body.classList.contains("light-mode")) {
            toggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
        } else {
            toggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
        }
    });
}

/* =====================================================
   Flow State Management
===================================================== */
let chosenAmount = 50; 
let isCustom = false;
let chosenMethod = 'visa';

function showView(viewId) {
    document.querySelectorAll('.flow-view').forEach(el => el.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
}

/* =====================================================
   Select Amount Logic
===================================================== */
function selectAmount(element, value) {
    const listItems = document.getElementById('view-amount').querySelectorAll('.selection-item');
    listItems.forEach(item => item.classList.remove('selected'));
    element.classList.add('selected');

    const customInputArea = document.getElementById('customInputWrapper');

    if (value === 'custom') {
        isCustom = true;
        customInputArea.style.display = 'block';
        document.getElementById('customInput').focus();
    } else {
        isCustom = false;
        chosenAmount = value;
        customInputArea.style.display = 'none';
    }
}

function confirmAmountAndProceed() {
    if (isCustom) {
        const customVal = document.getElementById('customInput').value;
        if (!customVal || customVal < 10) {
            Swal.fire({
                title: 'Invalid Amount',
                text: 'Please enter a minimum of 10 EGP.',
                icon: 'warning',
                confirmButtonColor: '#00c2b8', // لون البراند
                customClass: { popup: 'rounded-2xl' }
            });
            return;
        }
        chosenAmount = customVal;
    }
    document.getElementById('finalPayBtn').innerText = `Pay ${chosenAmount} EGP`;
    showView('view-method');
}

/* =====================================================
   Payment Processing
===================================================== */
function selectMethod(element, method) {
    const listItems = document.getElementById('view-method').querySelectorAll('.selection-item');
    listItems.forEach(item => item.classList.remove('selected'));
    element.classList.add('selected');
    chosenMethod = method;
}

function processFinalPayment() {
    const btn = document.getElementById('finalPayBtn');
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Processing...`;
    btn.style.opacity = '0.8';

    setTimeout(() => {
        Swal.fire({
            title: 'Success!',
            text: `Successfully added ${chosenAmount} EGP via ${chosenMethod}.`,
            icon: 'success',
            confirmButtonColor: '#00c2b8', // لون البراند
            customClass: { popup: 'rounded-2xl' }
        }).then(() => {
            
            // تحديث الرصيد ديناميكياً بعد الدفع
            const intElem = document.getElementById('balance-int');
            const decElem = document.getElementById('balance-dec');
            
            // حساب الرصيد الحالي + المبلغ الجديد
            let currentBalance = parseFloat(intElem.innerText + '.' + decElem.innerText);
            let newBalance = currentBalance + parseFloat(chosenAmount);
            
            // فصل الرقم الصحيح عن الكسور
            let [newInt, newDec] = newBalance.toFixed(2).split('.');
            
            intElem.innerText = newInt;
            decElem.innerText = newDec;
            
            // إعادة الزر لشكله الطبيعي والرجوع للصفحة الرئيسية
            btn.innerHTML = `Pay ${chosenAmount} EGP`;
            btn.style.opacity = '1';
            showView('view-overview');
        });
    }, 1500);
}

/* =====================================================
   Save New Card Logic
===================================================== */
function saveNewCard() {
    const btn = document.getElementById('saveCardBtn');
    const newCardInput = document.getElementById('newCardInput').value;
    
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Saving...`;
    btn.style.opacity = '0.8';

    setTimeout(() => {
        if(newCardInput.length >= 4) {
            const last4 = newCardInput.slice(-4);
            document.getElementById('displayCard').innerText = `VisaCard - ${last4}`;
        }
        
        Swal.fire({
            title: 'Card Linked!',
            text: 'Card successfully linked securely.',
            icon: 'success',
            confirmButtonColor: '#00c2b8', // لون البراند
            customClass: { popup: 'rounded-2xl' }
        }).then(() => {
            btn.innerHTML = `Save Payment Method`;
            btn.style.opacity = '1';
            showView('view-overview');
        });
    }, 1500);
}