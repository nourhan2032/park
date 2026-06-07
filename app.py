# taskkill /F /IM python.exe

from flask import Flask, render_template, request, redirect, url_for, flash, send_from_directory, jsonify
from flask_login import LoginManager, login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash, check_password_hash
# تأكدي إنك عاملة Import لكل الجداول من models
from models import db, User, Car, Reservation, Garage, Sensor, Slot, ParkingLog, Transaction, Notification
from datetime import datetime, timedelta
from sqlalchemy import event
import json

app = Flask(__name__, template_folder='.')

app.config['SECRET_KEY'] = 'smart-park-ai-super-secret-2026'

# تم تحديث رابط قاعدة البيانات لـ Supabase باستخدام بورت 6543 (Connection Pooler)
app.config['SQLALCHEMY_DATABASE_URI'] = 'postgresql://postgres.fjubdwibycchdqfgjsco:kksS8JWstgxvCC.@aws-0-eu-west-1.pooler.supabase.com:5432/postgres'

db.init_app(app)

login_manager = LoginManager(app)
login_manager.login_view = 'index'

# ----------------- منع الكاش -----------------
@app.after_request
def add_header(response):
    response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, post-check=0, pre-check=0, max-age=0'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '-1'
    return response

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# ----------------- دالة جلب توقيت مصر -----------------
def get_cairo_time():
    return datetime.utcnow() + timedelta(hours=3)

# ----------------- دالة تنظيف الحجوزات المنتهية -----------------
def release_expired_reservations():
    try:
        now = get_cairo_time()
        # هنجيب كل الحجوزات الـ active
        active_reservations = Reservation.query.filter_by(reserv_status='active').all()

        for reservation in active_reservations:
            # بما إن end_t اتشال، هنحسب وقت الانتهاء من (وقت الإنشاء + عدد الساعات)
            duration_hours = reservation.Duration_T if reservation.Duration_T else 1
            if reservation.created_at:
                # إزالة الـ timezone info للمقارنة بشكل سليم
                created_time = reservation.created_at.replace(tzinfo=None)
                end_time = created_time + timedelta(hours=duration_hours)
                
                if end_time < now:
                    reservation.reserv_status = 'cancelled'
                    if reservation.slot_id:
                        slot = Slot.query.get(reservation.slot_id)
                        if slot:
                            slot.status = 'empty'
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Error in releasing expired reservations: {str(e)}")

# ----------------- الصفحات الأساسية -----------------
@app.route('/')
@app.route('/index.html')
def index():
    return render_template('index.html')

@app.route('/signup')
@app.route('/signup.html')
def signup():
    return render_template('signup.html')

@app.route('/<path:filename>')
def serve_files(filename):
    return send_from_directory('.', filename)

# ----------------- كود تسجيل الدخول -----------------
@app.route('/login', methods=['POST'])
def login():
    email = request.form.get('email')
    password = request.form.get('password')
    next_page = request.form.get('next_page', '/')

    user = User.query.filter_by(email=email).first()

    if not user:
        flash("This Email does not exist.", "login_error")
        return redirect(url_for('index'))

    if check_password_hash(user.password, password):
        login_user(user)
        return redirect(next_page)
    else:
        flash("Incorrect password.", "login_error")
        return redirect(url_for('index'))

@app.route('/logout')
@login_required
def logout():
    logout_user() 
    return redirect(url_for('index'))   

@app.route('/check_login', methods=['POST'])
def check_login():
    email = request.form.get('email')
    password = request.form.get('password')
    user = User.query.filter_by(email=email).first()

    if not user:
        return jsonify({"status": "error", "message": "This Email does not exist."})
    if check_password_hash(user.password, password):
        return jsonify({"status": "success"})
    else:
        return jsonify({"status": "error", "message": "Incorrect password."})

# ----------------- كود إنشاء حساب -----------------
@app.route('/register', methods=['POST'])
def register():
    try:
        name = request.form.get('full_name')
        email = request.form.get('email')
        phone = request.form.get('phone') 
        plate = request.form.get('plate_number')
        password = request.form.get('password')

        if not email or not password or not plate or not name or not phone:
            flash("Please fill all fields.", "danger")
            return redirect(url_for('signup'))
            
        plate = plate.strip().upper()
        phone = phone.strip()

        if User.query.filter_by(email=email).first():
            flash("This email is already registered. Please sign in.", "danger")
            return redirect(url_for('signup'))
            
        if User.query.filter_by(phone=phone).first():
            flash("This phone number is already registered.", "danger")
            return redirect(url_for('signup'))
            
        if Car.query.filter_by(plate_no=plate).first():
            flash("This license plate is already registered to another account.", "danger")
            return redirect(url_for('signup'))

        new_user = User(
            name=name,
            email=email,
            phone=phone,
            password=generate_password_hash(password, method='pbkdf2:sha256'),
            balance=0.0
        )
        db.session.add(new_user)
        db.session.flush() 

        # تم إزالة accident وتمرير tire_condition كـ JSON (Dictionary)
        new_car = Car(
            user_id=new_user.user_id,
            plate_no=plate,
            tire_condition={"status": "Good"} 
        )
        db.session.add(new_car)
        db.session.commit()
        
        login_user(new_user)
        return redirect(url_for('index'))
    
    except Exception as e:
        db.session.rollback()
        flash(f"An error occurred: {str(e)}", "danger")
        return redirect(url_for('signup'))

# ----------------- صفحة المحفظة -----------------
@app.route('/wallet')
@app.route('/wallet.html')
@login_required
def wallet():
    user_reservations = Reservation.query.join(Car).filter(Car.user_id == current_user.user_id).all()
    user_cars = Car.query.filter_by(user_id=current_user.user_id).all()
    return render_template('wallet.html', user=current_user, logs=user_reservations, cars=user_cars)

# ----------------- صفحة الداشبورد -----------------
@app.route('/user-dashboard')
@app.route('/user-dashboard.html')
@login_required
def user_dashboard():
    all_garages = Garage.query.all()
    garages_data = []
    
    for g in all_garages:
        free_spots = Slot.query.filter_by(garag_id=g.garag_id, status='empty').count()
        total_spots = Slot.query.filter_by(garag_id=g.garag_id).count()
        
        garages_data.append({
            'name': g.name,
            'price': g.fixed_price, # تم تعديلها بناءً على الموديل الجديد
            'free_spots': free_spots,
            'total_spots': total_spots
        })
    
    user_cars = Car.query.filter_by(user_id=current_user.user_id).all()
        
    return render_template('user-dashboard.html', user=current_user, garages=garages_data, cars=user_cars)

# ----------------- صفحة الحجوزات -----------------
@app.route('/reservations')
@app.route('/Reservations_page.html')
@login_required
def reservations():
    user_reservations = Reservation.query.join(Car).filter(Car.user_id == current_user.user_id).all()
    return render_template('Reservations_page.html', user=current_user, logs=user_reservations)

# ----------------- متحكم تأكيد الحجز -----------------
@app.route('/api/confirm_booking', methods=['POST'])
@login_required
def confirm_booking():
    try:
        release_expired_reservations()
        
        data = request.get_json()
        selected_car_id = data.get('car_id')
        duration = data.get('duration', 1) # افتراضي ساعة لو مفيش
        spot_type = data.get('spot_type', 'standard')

        if not selected_car_id:
            return jsonify({"status": "error", "message": "Please select a vehicle first."})

        user_balance = float(current_user.balance)

        if user_balance >= 50.0:
            car = Car.query.filter_by(car_id=selected_car_id, user_id=current_user.user_id).first()
            if not car:
                return jsonify({"status": "error", "message": "Invalid vehicle selected."})

            garage = Garage.query.first()
            if not garage:
                return jsonify({"status": "error", "message": "No garage available in the system."})
            
            slot = Slot.query.filter_by(garag_id=garage.garag_id, status='empty').first()
            if not slot:
                return jsonify({"status": "error", "message": "Sorry, no empty slots available right now."})

            slot.status = 'reserved'

            # الحجز الجديد بناءً على الأعمدة الجديدة
            new_reservation = Reservation(
                car_id=car.car_id,
                slot_id=slot.slot_id,
                reserv_status='active',
                Duration_T=int(duration),
                Spot_Type=spot_type,
                Reserved_hour_price=float(garage.fixed_price)
            )
            db.session.add(new_reservation)
            db.session.commit()
            
            return jsonify({
                "status": "success",
                "message": "✅ Payment Successful! Your spot is reserved."
            })
        else:
            return jsonify({
                "status": "error",
                "message": "Cannot confirm booking. Your wallet balance is less than 50 EGP."
            })
            
    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)})

# ----------------- بوابة الدخول الفعلية للسيارة -----------------
@app.route('/api/gate/entry', methods=['POST'])
def gate_entry():
    try:
        data = request.get_json()
        recognized_plate = data.get('plate_number', '').strip().upper()

        if not recognized_plate:
            return jsonify({"status": "error", "message": "No plate number provided."})

        car = Car.query.filter_by(plate_no=recognized_plate).first()
        if not car:
            return jsonify({"status": "error", "message": "Car not registered. Access Denied."})

        now = get_cairo_time()
        
        # هنجيب الحجوزات النشطة ونشيك وقتها
        active_reservations = Reservation.query.filter_by(car_id=car.car_id, reserv_status='active').all()
        valid_reservation = None
        
        for res in active_reservations:
            duration = res.Duration_T if res.Duration_T else 1
            if res.created_at:
                created_time = res.created_at.replace(tzinfo=None)
                end_time = created_time + timedelta(hours=duration)
                if end_time >= now:
                    valid_reservation = res
                    break

        if valid_reservation:
            valid_reservation.reserv_status = 'occupied'

            if valid_reservation.slot_id:
                slot = Slot.query.get(valid_reservation.slot_id)
                if slot:
                    slot.status = 'occupied'

            new_log = ParkingLog(
                reserv_id=valid_reservation.reserv_id,
                log_in_t=now
            )
            db.session.add(new_log)
            db.session.commit()

            return jsonify({
                "status": "success", 
                "message": f"Welcome {car.owner.name}! Your spot is secured. Gate Opening...",
                "open_gate": True
            })
        else:
            return jsonify({
                "status": "error", 
                "message": "Access Denied. No active reservation found or grace period expired."
            })

    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)})

# ----------------- صفحة الدفع -----------------
@app.route('/payment')
@app.route('/payment.html')
@login_required
def payment():
    return render_template('payment.html', user=current_user)

# ----------------- معالجة الدفع -----------------
@app.route('/api/process_payment', methods=['POST'])
@login_required
def process_payment():
    try:
        data = request.get_json()
        amount_to_pay = float(data.get('amount', 0.0))
        user_balance = float(current_user.balance)

        if user_balance < amount_to_pay:
            return jsonify({"status": "error", "message": "Insufficient balance. Please recharge your wallet."})

        car = Car.query.filter_by(user_id=current_user.user_id).first()
        if not car:
            return jsonify({"status": "error", "message": "No car registered."})

        reservation = Reservation.query.filter_by(
            car_id=car.car_id,
            reserv_status='occupied'
        ).first()

        if not reservation:
            return jsonify({"status": "error", "message": "No active parking session found to checkout."})

        current_user.balance = user_balance - amount_to_pay

        # إضافة الداتا للأعمدة الجديدة
        new_tx = Transaction(
            reserv_id=reservation.reserv_id,
            fees=amount_to_pay,
            status='deducted',
            user_id=current_user.user_id,
            amount=amount_to_pay,
            trans_type='Parking Fee'
        )
        db.session.add(new_tx)

        parking_log = ParkingLog.query.filter_by(reserv_id=reservation.reserv_id).first()
        if parking_log and not parking_log.log_out_t:
            parking_log.log_out_t = get_cairo_time()

        reservation.reserv_status = 'completed'
        db.session.commit()

        return jsonify({"status": "success", "message": "Withdrawal completed successfully"})

    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)})

# ----------------- صفحة العربيات -----------------
@app.route('/vehicles')
@app.route('/vehicles.html')
@login_required
def vehicles():
    user_cars = Car.query.filter_by(user_id=current_user.user_id).all()
    return render_template('vehicles.html', user=current_user, cars=user_cars)

@app.route('/api/add_vehicle', methods=['POST'])
@login_required
def add_vehicle():
    try:
        data = request.get_json()
        plate_no = data.get('plate_number', '').strip().upper()

        if not plate_no:
            return jsonify({"status": "error", "message": "الرجاء إدخال رقم اللوحة بشكل صحيح."})

        existing_car = Car.query.filter_by(plate_no=plate_no).first()
        if existing_car:
            return jsonify({"status": "error", "message": "هذه اللوحة مسجلة بالفعل في النظام."})

        new_car = Car(
            user_id=current_user.user_id,
            plate_no=plate_no,
            tire_condition={"status": "Good"}
        )
        db.session.add(new_car)
        db.session.commit()

        return jsonify({"status": "success", "message": "تم إضافة السيارة بنجاح! 🚗"})

    except Exception as e:
        db.session.rollback()
        return jsonify({"status": "error", "message": str(e)})

@event.listens_for(Reservation, 'before_update')
def update_slot_on_reservation_status_change(mapper, connection, target):
    if target.reserv_status in ['cancelled', 'completed']:
        if target.slot_id:
            connection.execute(
                Slot.__table__.update()
                .where(Slot.__table__.c.slot_id == target.slot_id)
                .values(status='empty')
            )

if __name__ == '__main__':
    # تم إلغاء إنشاء الداتابيز أو الجراج الوهمي لأن الداتابيز جاهزة بالفعل على Supabase
    app.run(port=5001, debug=True, use_reloader=False)