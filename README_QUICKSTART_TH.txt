Rice NE Dashboard v3

1) แตก ZIP
2) เปิด Terminal ในโฟลเดอร์โปรเจกต์
3) python -m pip install -r requirements.txt
4) python -m uvicorn backend.app:app --host 127.0.0.1 --port 8000
5) เปิด http://127.0.0.1:8000

เปลี่ยนจาก v2: ใช้ไอคอน Lucide, ปรับภาษาและหน่วย, อธิบายความครบถ้วนรายจังหวัด, แก้ Model A0-A3 Dropdown ให้ข้อมูลเปลี่ยนจริง
