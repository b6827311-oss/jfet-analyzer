# FET Bias & Q-Point Analyzer (Lab 06)

> ENG29 2121 — Computer Programming for Electrical Engineers  
> ต่อยอดจาก Lab 5 (JFET DC Self-Bias) → **Lab 06: FET Bias & Q-Point Analyzer**  
> ผู้จัดทำ: นายปภังกร เจ๊ะจันดึก (B6827311)

เว็บแอปสำหรับวิเคราะห์ **DC Bias / Q-point** ของทรานซิสเตอร์ FET (N-channel) 3 ตระกูล ได้แก่ **JFET, d-MOSFET, e-MOSFET** ครอบคลุมวงจรไบอัส **EE01–EE09** ตามโจทย์ Lab 06 โดยผู้ใช้สามารถเลือกอุปกรณ์/วงจร ปรับพารามิเตอร์ แล้วดูผลคำนวณและกราฟจุดตัด Q-point ได้แบบโต้ตอบ

## ความสามารถหลัก (ตาม Lab 06 Requirements)

- รองรับ 3 อุปกรณ์: **JFET, d-MOSFET, e-MOSFET (N-channel DC)**
- รองรับ 9 กรณี bias (EE01–EE09):
  - JFET: Fixed / Self-Bias / Voltage-Divider
  - d-MOSFET: Fixed / Self-Bias / Voltage-Divider
  - e-MOSFET: Fixed / Voltage-Divider / Drain-to-Gate Feedback
- คำนวณจาก Input ปัจจุบันจริง: `I_DQ`, `V_GSQ`, `V_DSQ`, `V_G`, `V_S`, `V_D`
- แสดงสมการที่ใช้, วิธีแก้จุดตัด (device equation + bias relation) และสถานะการทำงาน
- ตรวจเงื่อนไขโมเดล/ช่วงทำงาน: **Cutoff / Invalid / Not Saturation / Valid (saturation model)**
- กราฟ:
  - **A. Transfer Characteristic + Bias Line** (แกน `VGS–ID`) แสดงจุดตัด Q
  - **B. DC Drain Load Line + Q-point** (แกน `VDS–ID`)
- ปรับพารามิเตอร์แล้วผลลัพธ์และกราฟอัปเดตตามทันที (auto-update)

## วิธีรัน (Web App — Lab 06)

ไม่ต้องติดตั้ง dependency เพิ่ม (เว็บแบบ static HTML/CSS/JS)

### วิธีที่ 1: เปิดไฟล์ตรง
เปิดไฟล์ `index.html` ด้วยเว็บเบราว์เซอร์ (Chrome/Edge)

### วิธีที่ 2: รัน local server (แนะนำ)
จากโฟลเดอร์โปรเจกต์:

```powershell
python -m http.server 8000
```

แล้วเปิดเบราว์เซอร์ไปที่ `http://localhost:8000`

## วิธีใช้งาน

1. เลือก **ชนิด FET** และ **วงจรไบอัส** (หรือเลือก preset EE01–EE09)
2. ปรับค่าพารามิเตอร์ (VDD, RD, RS, R1/R2, VG, IDSS/VP หรือ VT/K ตามกรณี)
3. กด **คำนวณ Q-point** (หรือเปิดโหมดอัปเดตอัตโนมัติ)
4. ตรวจผลลัพธ์ Q-point, node voltages, กราฟตัดกัน, และสถานะ operating region

## หน่วยที่ใช้

- แรงดัน: `V`
- ความต้านทาน: `kΩ` (และ `MΩ` สำหรับ `R_G` ซึ่งเป็นค่าอ้างอิง DC)
- กระแส: `mA`
- ค่าคงที่ e-MOSFET: `K` ใน `mA/V²`
- หมายเหตุ: `(mA) × (kΩ) = V`

## สมการที่ใช้

- **JFET / d-MOSFET (Shockley):** `I_D = I_DSS (1 - V_GS/V_P)^2`
- **e-MOSFET (Square-law):** `I_D = K (V_GS - V_T)^2` เมื่อ `V_GS > V_T` (ถ้าไม่ถึง threshold จะเป็น cutoff)
- **Bias relations:**
  - Fixed: `V_GS = V_G - I_D*R_S`
  - Self: `V_G = 0, V_GS = -I_D*R_S`
  - Voltage Divider: `V_G = V_DD*R2/(R1+R2), V_GS = V_G - I_D*R_S`
  - Drain Feedback (source grounded): `V_GS ≈ V_D = V_DD - I_D*R_D` (เมื่อ `I_G≈0`)
- **DC load line:** `V_DS = V_DD - I_D (R_D + R_S)`
- **Region check (ideal model):** JFET/d-MOSFET `V_DS >= V_GS - V_P`, e-MOSFET `V_DS >= V_GS - V_T`

## Preset ตัวอย่าง (EE01–EE09)

แอปมี preset ตามชุดตัวอย่างในใบงาน Lab 06 ได้แก่ EE01–EE09 (เช่น EE02 JFET self-bias, EE03 JFET divider, EE04/EE06 d-MOSFET, EE07/EE08/EE09 e-MOSFET) เพื่อใช้ตรวจความถูกต้องของสมการและกราฟได้สะดวก

## โครงสร้างโปรเจกต์

```text
jfet-analyzer/
├── index.html          # Lab 06 Web UI (main)
├── styles.css          # Lab 06 UI styles
├── app.js              # Lab 06 calculation + plotting logic (EE01-EE09)
├── main.py             # Lab 05 CLI (JFET self-bias, เดิม)
├── src/                # Lab 05 Python modules (เดิม)
├── docs/               # เอกสารประกอบ/บันทึกการพัฒนา
├── outputs/            # ผลลัพธ์จาก Lab 05 CLI
└── README.md
```

## Lab 05 (เดิม) — Python CLI

โปรแกรม CLI เดิมจาก Lab 5 ยังอยู่ใน repo นี้ (N-channel JFET self-bias):

```powershell
python -m pip install matplotlib
python main.py
```

## ข้อจำกัดของแบบจำลอง

- วิเคราะห์ DC แบบ ideal model (N-channel)
- ไม่รวม AC small-signal, parasitic, temperature effect, body effect, หรือ SPICE-level model
- ผลลัพธ์ที่ไม่ผ่านเงื่อนไข region/cutoff จะถูกแสดงเป็น warning และไม่ยืนยันว่าเป็น Q-point ใช้งานได้จริง
