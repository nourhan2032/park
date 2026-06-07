from datetime import datetime

def calculate_dynamic_price(spot_type, occupancy_high=False):
    # 1. قائمة إجازات مصر 2026
    egypt_holidays_2026 = [
        "07-01", "25-01", "20-03", "21-03", "22-03", "13-04", 
        "25-04", "01-05", "27-05", "28-05", "29-05", "16-06", 
        "30-06", "23-07", "25-08", "06-10"
    ]

    base_prices = {"normal": 5.0, "vip": 15.0, "special_needs": 5.0}
    hour_price = base_prices.get(spot_type, 5.0)
    
    now = datetime.now()
    current_hour = now.hour
    current_day = now.strftime('%A') 
    current_date = now.strftime('%d-%m')

    # تحديد نوع اليوم
    is_holiday = current_date in egypt_holidays_2026
    is_weekend = current_day in ['Friday', 'Saturday']

    if spot_type == "special_needs":
        factor = 1.0
    else:
        factor = 0.7  # القيمة المبدئية
        
        # أ- زيادة الإجازة الرسمية
        if is_holiday:
            factor += 0.2
            print("💡 يوم إجازة رسمية (+0.2)")

        # ب- زيادة الويك إيند (جمعة أو سبت)
        if is_weekend:
            factor += 0.2
            print(f"💡 يوم عطلة نهاية أسبوع {current_day} (+0.2)")

        # ج- شرط الذروة الموحد (5 لـ 11 مساءً) للإجازات والويك إيند
        if is_holiday or is_weekend:
            if 17 <= current_hour <= 23:
                factor += 0.2
                print("🔥 ذروة المساء للإجازات (5-11 PM) (+0.2)")
        else:
            # ذروة أيام العمل العادية (8 لـ 10 صباحاً)
            if 8 <= current_hour <= 10:
                factor += 0.2
                print("🔥 ذروة الصباح لأيام العمل (8-10 AM) (+0.2)")

        # د- زحمة الجراج (Occupancy)
        if occupancy_high:
            factor += 0.2
            print("🚗 الجراج مزدحم (+0.2)")

        # هـ- الحفاظ على النطاق (0.7 لـ 1.3)
        factor = round(max(0.7, min(factor, 1.3)), 2)

    final_price = hour_price * factor
    
    print(f"--- النتيجة النهائية ---")
    print(f"السعر الأساسي: {hour_price} | الفاكتور: {factor}")
    print(f"السعر النهائي: {final_price} L.E")
    
    return final_price

# تجربة الكود
calculate_dynamic_price("normal", occupancy_high=True)