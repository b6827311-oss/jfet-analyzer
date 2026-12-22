# Lab 06 — หลักฐานภาพหน้าเว็บ (Screenshots for Word)

ภาพทั้งหมดแคปจากหน้าเว็บจริง (Chrome, ความกว้าง 1440 px, แสดง Input/Preset + วงจร + ผล Q-point + กราฟทั้ง 2 รูปในภาพเดียว) และตรวจค่าตัวเลขจาก DOM ของเบราว์เซอร์ครบทั้ง EE01–EE09

- **ไฟล์ Word ที่จัดหน้าให้แล้ว พร้อมชื่อ/รหัส, ตารางผล, การตีความ ER-06, คำตอบ 5 ข้อ, ลิงก์ และรูปทั้งหมด:** [`Lab06_Evidence_v2.docx`](Lab06_Evidence_v2.docx) (15 หน้า / 13 รูป)
- หรือเปิดทีละภาพแล้ว Insert → Pictures ใน Word ได้เอง

## รายการภาพและคำบรรยาย (Caption) ที่ควรใส่ใน Word

| ไฟล์ | คำบรรยาย | ไว้พิสูจน์ |
|---|---|---|
| `01_EE02_default.png` | รูปที่ 1 · EE02 JFET Self-Bias (ค่าเริ่มต้น): IDQ=2 mA, VGSQ=-2 V, VDSQ=9 V | Web UI ทำงานครบ + Shockley |
| `13_closeup_EE02_results_graphs.png` | รูปที่ 1b · ขยายผลลัพธ์และกราฟทั้ง 2 รูปของ EE02 | อ่านจุด Q บนกราฟได้ชัด |
| `02_EE01_jfet_fixed.png` | รูปที่ 2 · EE01 JFET Fixed Bias: VGS=-2 V, IDQ=2 mA, VDSQ=12 V | Fixed bias |
| `03_EE03_jfet_divider.png` | รูปที่ 3 · EE03 JFET Voltage-Divider: VG=3 V, IDQ=4.127 mA, VGSQ=-1.127 V | Divider + physical root |
| `04_EE04_dmos_fixed.png` | รูปที่ 4 · EE04 d-MOSFET Fixed Bias (VGS=+1 V): IDQ=12.5 mA, VDSQ=8.75 V | d-MOSFET รับ VGS บวก |
| `05_EE05_dmos_self.png` | รูปที่ 5 · EE05 d-MOSFET Self-Bias: IDQ=2.755 mA, VGSQ=-1.653 V, VDSQ=10.838 V | d-MOSFET self-bias |
| `06_EE06_dmos_divider.png` | รูปที่ 6 · EE06 d-MOSFET Voltage-Divider: IDQ=11.266 mA, VGSQ=+0.747 V | d-MOSFET divider |
| `07_EE07_emos_fixed.png` | รูปที่ 7 · EE07 e-MOSFET Fixed Bias: IDQ=4 mA, VGSQ=4 V, VDSQ=7 V | Square-law |
| `08_EE08_emos_divider.png` | รูปที่ 8 · EE08 e-MOSFET Voltage-Divider: IDQ=2 mA, VGSQ=4 V, VDSQ=10 V | e-MOSFET divider + RS |
| `09_EE09_emos_feedback.png` | รูปที่ 9 · EE09 e-MOSFET Drain-Feedback: VG=VD=VGS=4 V, IDQ=4 mA | Feedback bias |
| `10_sensitivity_RS_1p5.png` | รูปที่ 10 · Sensitivity (EE02 ปรับ RS=1→1.5 kΩ): IDQ 2→1.509 mA | ตัวแปรเปลี่ยน → Q เคลื่อน |
| `11_limit_not_sat.png` | รูปที่ 11 · Model Limit (EE02, VDD=7 V): VDSQ=1 V < VGSQ-VP=2 V → NOT SATURATION | เตือนนอกช่วงโมเดล |
| `12_limit_cutoff.png` | รูปที่ 12 · Model Limit (EE07, VG=1.5 V < VT=2 V) → CUTOFF | ไม่รายงาน Q ที่ใช้ไม่ได้ |

## ข้อความที่เขียนประกอบใน Word

- **ลิงก์ repo:** https://github.com/b6827311-oss/jfet-analyzer
- **ลิงก์เปิดแอปตรง:** https://raw.githack.com/b6827311-oss/jfet-analyzer/main/index.html
- **Commit:** `1799c9b` (`Lab06: add browser-verified evidence screenshots and Word report`)
- **วิธีรัน:** เปิด `index.html` หรือ `python -m http.server 8000` → `http://localhost:8000`

### ตารางผลลัพธ์ EE01–EE09 (ตรวจในเบราว์เซอร์)

| Case | IDQ (mA) | VGSQ (V) | VDSQ (V) | Status |
|---|---:|---:|---:|---|
| EE01 | 2.000 | -2.000 | 12.000 | OK |
| EE02 | 2.000 | -2.000 | 9.000 | OK |
| EE03 | 4.127 | -1.127 | 6.746 | OK |
| EE04 | 12.500 | +1.000 | 8.750 | OK |
| EE05 | 2.755 | -1.653 | 10.838 | OK |
| EE06 | 11.266 | +0.747 | 7.114 | OK |
| EE07 | 4.000 | 4.000 | 7.000 | OK |
| EE08 | 2.000 | 4.000 | 10.000 | OK |
| EE09 | 4.000 | 4.000 | 4.000 | OK |

### แทนค่าสมการตัวอย่าง

- **EE02:** `ID = 8(1 - (-2)/(-4))² = 2 mA`, `VGS = -ID·RS = -2 V`, `VDS = 15 - 2(2+1) = 9 V`, `9 ≥ VGS-VP = 2` ✔
- **EE04:** `ID = 8(1 - 1/(-4))² = 12.5 mA`, `VDS = 15 - 12.5(0.5) = 8.75 V`, `8.75 ≥ 5` ✔
- **EE07:** `ID = 1(4-2)² = 4 mA`, `VDS = 15 - 4(2) = 7 V`, `7 ≥ 4-2 = 2` ✔
- **Sensitivity (RS 1→1.5 kΩ):** เส้น bias `VGS=-ID·RS` ชันขึ้น → `IDQ 2→1.509 mA`, `VGSQ -2→-2.263 V`, `VDSQ 9→9.720 V`
- **Model limits:** `EE02 VDD=7 V` → `VDSQ=1 < 2` → `NOT SATURATION`; `EE07 VG=1.5 < VT=2` → `CUTOFF`
