"""N-channel JFET DC Self-Bias Q-point solver and operating-region checker.

Unit convention used throughout this module:
- IDSS, IDQ     : mA
- RD, RS        : kOhm
- VP, VDD, VGSQ, VDSQ, VD, VS : V
Note: (mA) * (kOhm) = V directly without extra scaling factors.
"""

from __future__ import annotations

from src.jfet_model import _ensure_finite, compute_transfer_current, validate_transfer_params


def validate_circuit_params(
    idss_ma: float,
    vp_v: float,
    vdd_v: float,
    rd_kohm: float,
    rs_kohm: float,
) -> tuple[float, float, float, float, float]:
    """Validate all N-channel JFET Self-Bias input parameters."""
    idss, vp = validate_transfer_params(idss_ma, vp_v)
    vdd = _ensure_finite("VDD", vdd_v, "V")
    rd = _ensure_finite("RD", rd_kohm, "kOhm")
    rs = _ensure_finite("RS", rs_kohm, "kOhm")

    if vdd <= 0.0:
        raise ValueError(f"VDD ต้องมากกว่า 0 V (ได้รับ {vdd} V)")
    if rd <= 0.0:
        raise ValueError(f"RD ต้องมากกว่า 0 kOhm (ได้รับ {rd} kOhm)")
    if rs <= 0.0:
        raise ValueError(f"RS ต้องมากกว่า 0 kOhm (ได้รับ {rs} kOhm)")
    return idss, vp, vdd, rd, rs


def solve_self_bias(
    idss_ma: float,
    vp_v: float,
    vdd_v: float,
    rd_kohm: float,
    rs_kohm: float,
) -> dict[str, object]:
    """Solve for the physical DC Q-point of a Self-Bias N-channel JFET circuit.

    Uses bisection over the physical range [VP, 0] to find the unique root of:
        f(VGS) = IDSS * (1 - VGS / VP)^2 - (-VGS / RS) = 0
    Then computes IDQ, VGSQ, VDSQ, VD, VS and checks the saturation condition:
        VDSQ >= VGSQ - VP
    """
    idss, vp, vdd, rd, rs = validate_circuit_params(
        idss_ma, vp_v, vdd_v, rd_kohm, rs_kohm
    )

    def balance(vgs: float) -> float:
        id_shockley, _ = compute_transfer_current(idss, vp, vgs)
        id_load_line = -vgs / rs
        return id_shockley - id_load_line

    low = vp
    high = 0.0
    f_low = balance(low)
    f_high = balance(high)

    if f_low > 0.0 or f_high < 0.0:
        raise ValueError(
            "ไม่พบ Physical Root ของ Self-Bias ในช่วง VP <= VGS <= 0 V"
        )

    for _ in range(100):
        mid = 0.5 * (low + high)
        f_mid = balance(mid)
        if abs(f_mid) < 1e-12 or (high - low) < 1e-12:
            low = high = mid
            break
        if f_mid < 0.0:
            low = mid
        else:
            high = mid

    vgsq = 0.5 * (low + high)
    if not (vp <= vgsq <= 0.0):
        raise ValueError(
            f"รากที่คำนวณได้ VGSQ = {vgsq:.4f} V อยู่นอกช่วงทางฟิสิกส์ [{vp}, 0] V"
        )

    idq, _ = compute_transfer_current(idss, vp, vgsq)
    vs = idq * rs
    vd = vdd - idq * rd
    vdsq = vdd - idq * (rd + rs)
    vds_sat_min = vgsq - vp
    is_saturation = vdsq >= vds_sat_min - 1e-9

    if is_saturation:
        status = "Saturation"
        warning = None
    else:
        status = "WARNING (model not applicable)"
        warning = (
            f"WARNING: VDSQ ({vdsq:.3f} V) < VGSQ - VP ({vds_sat_min:.3f} V) "
            "— วงจรไม่ได้อยู่ในบริเวณ Saturation แบบจำลอง Shockley ไม่ครอบคลุมกรณีนี้"
        )

    return {
        "idq_ma": idq,
        "vgsq_v": vgsq,
        "vdsq_v": vdsq,
        "vd_v": vd,
        "vs_v": vs,
        "vds_sat_min_v": vds_sat_min,
        "is_saturation": is_saturation,
        "status": status,
        "warning": warning,
    }
