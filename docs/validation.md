# JFET Analyzer — Validation & Verification

> ENG29 2121 · Lab 05 · นายปภงกร ชัยจันทึก · B6827311

## เกณฑ์การตัดสินผล (Tolerance)

- ค่าตัวเลขกระแสและแรงดัน: ยอมรับความคลาดเคลื่อนไม่เกิน `±0.01 mA` และ `±0.01 V` (ตาม `docs/ideas.md`)
- กรณีขอบเขต/ข้อผิดพลาด (J5, J6): ต้องแสดงข้อความ `WARNING` หรือ `[ERROR]` ตามข้อกำหนด โดยไม่แสดงผลว่าเป็นสถานะใช้งานได้ปกติ

---

## ตารางผลการทดสอบ (J1–J6)

| Case | Input | Expected | Observed (ผลรันจริงจากโปรแกรม) | PASS/FAIL |
|---|---|---|---|---|
| **J1** | `IDSS = 8 mA`, `VP = -4 V`, `VGS = 0 V` | `ID = 8.000 mA` (`ID = IDSS`) | `VGS = 0.000 V -> ID = 8.000 mA [Shockley (VP < VGS <= 0)]` | **PASS** |
| **J2** | `IDSS = 8 mA`, `VP = -4 V`, `VGS = -4 V` | `ID = 0.000 mA` (Cutoff) | `VGS = -4.000 V -> ID = 0.000 mA [Cutoff]` | **PASS** |
| **J3** | `IDSS = 8 mA`, `VP = -4 V`, `VGS = -2 V` | `ID = 2.000 mA` | `VGS = -2.000 V -> ID = 2.000 mA [Shockley (VP < VGS <= 0)]` | **PASS** |
| **J4** | `VDD = 15 V`, `RD = 2 kOhm`, `RS = 1 kOhm`, `IDSS = 8 mA`, `VP = -4 V` | `IDQ = 2.000 mA`, `VGSQ = -2.000 V`, `VDSQ = 9.000 V`, `VD = 11.000 V`, `VS = 2.000 V`, สถานะ `Saturation` | `IDQ = 2.000 mA`, `VGSQ = -2.000 V`, `VDSQ = 9.000 V`, `VD = 11.000 V`, `VS = 2.000 V`, เงื่อนไข `9.000 V >= 2.000 V`, สถานะ `Saturation` | **PASS** |
| **J5** | เหมือน J4 แต่เปลี่ยน `VDD = 6 V` | `IDQ = 2.000 mA`, `VGSQ = -2.000 V`, `VDSQ = 0.000 V < 2.000 V` -> ต้องขึ้น `WARNING` | `VDSQ = 0.000 V < VGSQ - VP (2.000 V)` -> สถานะ `WARNING (model not applicable)` และเตือนบนกราฟ | **PASS** |
| **J6a** | `VP = +3 V` (`IDSS=8, VDD=15, RD=2, RS=1`) | Reject พร้อมข้อความ Error (Exit code != 0) | `[ERROR] ข้อมูลไม่ถูกต้อง: VP ของ N-channel JFET ต้องติดลบ (< 0 V) (ได้รับ 3.0 V)` (Exit code `1`) | **PASS** |
| **J6b** | `VGS = +1 V` (`IDSS=8, VP=-4`) | Reject ว่าอยู่นอกขอบเขต (`VGS > 0`) | `[ERROR] ข้อมูลไม่ถูกต้อง: VGS = 1.0 V อยู่นอกขอบเขตของ Lab นี้ (รองรับเฉพาะ VP <= VGS <= 0 V)` (Exit code `1`) | **PASS** |
| **J6c** | `RS = 0 kOhm` (`IDSS=8, VP=-4, VDD=15, RD=2`) | Reject พร้อมข้อความ Error (`RS > 0`) | `[ERROR] ข้อมูลไม่ถูกต้อง: RS ต้องมากกว่า 0 kOhm (ได้รับ 0.0 kOhm)` (Exit code `1`) | **PASS** |

### การตรวจเพิ่มเติม (Sensitivity & Determinism)

- **เปลี่ยน `IDSS = 12 mA` (`VP=-4, VDD=15, RD=2, RS=1`):** ได้ `IDQ = 2.263 mA`, `VGSQ = -2.263 V`, `VDSQ = 8.211 V`, `VD = 10.474 V`, `VS = 2.263 V`, สถานะ `Saturation` (`8.211 V >= 1.737 V`) — ค่าคำนวณและกราฟเปลี่ยนแปลงตามอินพุตจริง
- **NFR-02 (รันซ้ำได้ผลเดิม):** รันด้วยอินพุตชุด J4 ทั้งแบบโต้ตอบ (กด Enter รับค่าเริ่มต้น) และแบบส่งค่าผ่าน command line ได้ผลลัพธ์ตรงกันทุกทศนิยม

---

## การคำนวณอ้างอิงด้วยมือ (Reference Calculations)

### 1. กรณี Transfer Characteristic (J3: `IDSS = 8 mA`, `VP = -4 V`, `VGS = -2 V`)

จากสมการ Shockley:
$$I_D = I_{DSS} \left(1 - \frac{V_{GS}}{V_P}\right)^2$$

แทนค่า (`-4 V <= -2 V <= 0 V` อยู่ในช่วงที่แบบจำลองใช้ได้):
$$I_D = 8 \left(1 - \frac{-2}{-4}\right)^2 = 8 (1 - 0.5)^2 = 8 \times 0.25 = 2.000\text{ mA}$$

ตรงกับค่าที่โปรแกรมคำนวณได้ (`2.000 mA`)

---

### 2. กรณี Self-Bias (J4: `VDD = 15 V`, `RD = 2 kOhm`, `RS = 1 kOhm`, `IDSS = 8 mA`, `VP = -4 V`)

วงจร Self-Bias มี `VG ≈ 0 V` (`IG ≈ 0`) ดังนั้น:
$$V_{GS} = -I_D R_S$$

ใช้หน่วย `mA`, `kOhm`, `V` ซึ่งสอดคล้องกันโดยตรง (`mA × kOhm = V`) แทน `RS = 1 kOhm` จะได้ `VGS = -ID`:
$$I_D = 8 \left(1 - \frac{-I_D}{-4}\right)^2 = 8 \left(1 - \frac{I_D}{4}\right)^2$$

กระจายสมการกำลังสอง:
$$I_D = 8 \left(1 - \frac{I_D}{2} + \frac{I_D^2}{16}\right) = 8 - 4I_D + 0.5I_D^2$$
$$0.5I_D^2 - 5I_D + 8 = 0 \quad \Longrightarrow \quad I_D^2 - 10I_D + 16 = 0$$
$$(I_D - 2)(I_D - 8) = 0 \quad \Longrightarrow \quad I_D = 2\text{ mA} \text{ หรือ } 8\text{ mA}$$

**วิธีเลือกรากที่ถูกต้องทางฟิสิกส์ (Physical Root Selection):**
- ถ้ารับ `ID = 8 mA`: จะได้ `VGS = -(8 mA)(1 kOhm) = -8 V` ซึ่งน้อยกว่า `VP = -4 V` (อยู่ในช่วง Cutoff แล้ว สมการกำลังสองของ Shockley ไม่เป็นจริง) -> **ตัดทิ้ง**
- ถ้ารับ `ID = 2 mA`: จะได้ `VGS = -(2 mA)(1 kOhm) = -2 V` ซึ่งอยู่ในช่วง `VP <= VGS <= 0` (`-4 V <= -2 V <= 0 V`) -> **เป็น Physical Root**
- ในโค้ดจริง (`src/self_bias.py`) ใช้วิธี **Bisection** ค้นหารากในช่วง `[VP, 0]` เท่านั้น จึงไม่มีโอกาสเลือกรากที่หลุดออกไปฝั่ง Cutoff

คำนวณแรงดันและตรวจเงื่อนไข Saturation:
- $V_S = I_{DQ} R_S = 2 \times 1 = 2.000\text{ V}$
- $V_D = V_{DD} - I_{DQ} R_D = 15 - (2 \times 2) = 11.000\text{ V}$
- $V_{DSQ} = V_{DD} - I_{DQ}(R_D + R_S) = 15 - 2(2 + 1) = 9.000\text{ V}$
- เงื่อนไข Saturation: $V_{DSQ} \ge V_{GSQ} - V_P = -2 - (-4) = 2.000\text{ V}$
- ตรวจสอบ: $9.000\text{ V} \ge 2.000\text{ V}$ -> **ผ่าน (Saturation)**

---

### 3. เหตุผลที่ J5 (`VDD = 6 V`) ต้องขึ้น WARNING

ในสมการ Self-Bias อุดมคติ `IDQ` และ `VGSQ` ไม่ขึ้นกับ `VDD` จึงยังคำนวณได้ `IDQ = 2 mA`, `VGSQ = -2 V` แต่:
$$V_{DSQ} = 6 - 2(2 + 1) = 0.000\text{ V} < V_{GSQ} - V_P = 2.000\text{ V}$$
N-channel JFET ไม่ได้อยู่ในบริเวณ Saturation แล้ว (เข้าสู่บริเวณ Ohmic/Triode) แบบจำลอง Shockley จึงไม่ครอบคลุมกรณีนี้ โปรแกรมจึงแสดง `WARNING (model not applicable)` แทนการรายงานผลว่าใช้งานได้ปกติ
