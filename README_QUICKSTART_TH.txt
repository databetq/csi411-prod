Rice NE Dashboard

1) แตก ZIP
2) เปิด Terminal ในโฟลเดอร์โปรเจกต์
3) ติดตั้ง dependencies ด้วย Python 3.11 ขึ้นไป
   python -m pip install -r requirements.txt
4) หาก ZIP ยังไม่มี frontend/dist ให้ build ด้วย Node 22.12 ขึ้นไปในสาย 22.x
   cd frontend
   npm ci
   npm run build
   cd ..
5) ดับเบิลคลิก run_windows.bat หรือรัน bash run_mac_linux.sh
6) เปิด http://127.0.0.1:8000

ดูขั้นตอน deploy บน Vercel, Render และ Cloudflare R2 ใน README_TH.md
