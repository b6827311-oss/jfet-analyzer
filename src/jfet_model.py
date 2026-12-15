"""N-channel JFET DC Transfer Characteristic model (Shockley equation).

Unit convention used throughout this module:
- IDSS, ID : mA
- VP, VGS  : V
"""

from __future__ import annotations

import math


def _ensure_finite(name: str, value: float, unit: str) -> float:
    """Validate that a numeric parameter is a finite float."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"ค่า {name} ({unit}) ต้องเป็นตัวเลข")
    val = float(value)
    if not math.isfinite(val):
        raise ValueError(f"ค่า {name} ({unit}) ต้องเป็นจำนวนจริงที่จำกัดค่าได้")
    return val


def validate_transfer_params(idss_ma: float, vp_v: float) -> tuple[float, float]:
    """Validate N-channel JFET transfer parameters: IDSS > 0 mA and VP < 0 V."""
    idss = _ensure_finite("IDSS", idss_ma, "mA")
    vp = _ensure_finite("VP", vp_v, "V")
    if idss <= 0.0:
        raise ValueError(f"IDSS ต้องมากกว่า 0 mA (ได้รับ {idss} mA)")
    if vp >= 0.0:
        raise ValueError(
            f"VP ของ N-channel JFET ต้องติดลบ (< 0 V) (ได้รับ {vp} V)"
        )
    return idss, vp


def compute_transfer_current(
    idss_ma: float, vp_v: float, vgs_v: float
) -> tuple[float, str]:
    """Compute drain current ID (mA) for a given VGS (V) using Shockley's model.

    Returns:
        (id_ma, region_label) where region_label is 'Cutoff' for VGS <= VP
        and 'Shockley (VP < VGS <= 0)' for VP < VGS <= 0.
    Raises:
        ValueError: If IDSS <= 0, VP >= 0, or VGS > 0 V (out of Lab 05 scope).
    """
    idss, vp = validate_transfer_params(idss_ma, vp_v)
    vgs = _ensure_finite("VGS", vgs_v, "V")

    if vgs > 0.0:
        raise ValueError(
            f"VGS = {vgs} V อยู่นอกขอบเขตของ Lab นี้ (รองรับเฉพาะ VP <= VGS <= 0 V)"
        )
    if vgs <= vp:
        return 0.0, "Cutoff"

    id_ma = idss * (1.0 - vgs / vp) ** 2
    return id_ma, "Shockley (VP < VGS <= 0)"


def generate_transfer_curve(
    idss_ma: float, vp_v: float, num_points: int = 81
) -> list[tuple[float, float]]:
    """Generate (VGS [V], ID [mA]) samples from VP to 0 V using a loop."""
    idss, vp = validate_transfer_params(idss_ma, vp_v)
    if isinstance(num_points, bool) or not isinstance(num_points, int) or num_points < 2:
        raise ValueError("num_points ต้องเป็นจำนวนเต็มตั้งแต่ 2 ขึ้นไป")

    samples: list[tuple[float, float]] = []
    step = (0.0 - vp) / (num_points - 1)
    for i in range(num_points):
        vgs = 0.0 if i == num_points - 1 else vp + i * step
        id_ma, _ = compute_transfer_current(idss, vp, vgs)
        samples.append((vgs, id_ma))
    return samples
