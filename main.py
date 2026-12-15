"""CLI entry point for N-channel JFET Transfer Characteristic & Self-Bias Analyzer.

Units used consistently across the entire program:
- IDSS, ID, IDQ : mA
- RD, RS        : kOhm
- VP, VDD, VGS, VGSQ, VDSQ, VD, VS : V
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from src.jfet_model import (
    compute_transfer_current,
    generate_transfer_curve,
    validate_transfer_params,
)
from src.plotter import plot_transfer_and_load_line
from src.self_bias import solve_self_bias, validate_circuit_params

DEFAULTS = {
    "idss": 8.0,
    "vp": -4.0,
    "vdd": 15.0,
    "rd": 2.0,
    "rs": 1.0,
}


def _configure_utf8_stdio() -> None:
    """Ensure UTF-8 output on Windows consoles when supported."""
    for stream in (sys.stdout, sys.stderr):
        reconfigure = getattr(stream, "reconfigure", None)
        if callable(reconfigure):
            try:
                reconfigure(encoding="utf-8")
            except Exception:
                pass


def _prompt_float(label: str, unit: str, default: float) -> float:
    """Prompt the user for one numeric parameter; empty input selects default."""
    raw = input(f"  {label} ({unit}) [ค่าเริ่มต้น {default:g}]: ").strip()
    if raw == "":
        return default
    try:
        return float(raw)
    except ValueError as exc:
        raise ValueError(f"ค่า {label} ({unit}) ไม่ใช่ตัวเลขที่ถูกต้อง: '{raw}'") from exc


def _collect_inputs(args: argparse.Namespace) -> tuple[float, float, float, float, float]:
    """Read parameters from CLI flags or interactively from keyboard."""
    cli_values = (args.idss, args.vp, args.vdd, args.rd, args.rs)
    if any(v is not None for v in cli_values):
        idss = DEFAULTS["idss"] if args.idss is None else args.idss
        vp = DEFAULTS["vp"] if args.vp is None else args.vp
        vdd = DEFAULTS["vdd"] if args.vdd is None else args.vdd
        rd = DEFAULTS["rd"] if args.rd is None else args.rd
        rs = DEFAULTS["rs"] if args.rs is None else args.rs
        return validate_circuit_params(idss, vp, vdd, rd, rs)

    print("กรุณากรอกค่าพารามิเตอร์วงจร N-channel JFET Self-Bias (กด Enter เพื่อใช้ค่าเริ่มต้น):")
    idss = _prompt_float("IDSS", "mA", DEFAULTS["idss"])
    vp = _prompt_float("VP (ต้องติดลบ)", "V", DEFAULTS["vp"])
    vdd = _prompt_float("VDD", "V", DEFAULTS["vdd"])
    rd = _prompt_float("RD", "kOhm", DEFAULTS["rd"])
    rs = _prompt_float("RS", "kOhm", DEFAULTS["rs"])
    return validate_circuit_params(idss, vp, vdd, rd, rs)


def _print_echo_inputs(
    idss: float, vp: float, vdd: float, rd: float, rs: float
) -> None:
    """Echo all accepted input values with units before displaying results."""
    print("\n=== พารามิเตอร์ที่รับเข้ามา (ยืนยันค่าก่อนคำนวณ) ===")
    print(f"  IDSS = {idss:.3f} mA")
    print(f"  VP   = {vp:.3f} V")
    print(f"  VDD  = {vdd:.3f} V")
    print(f"  RD   = {rd:.3f} kOhm")
    print(f"  RS   = {rs:.3f} kOhm")


def _print_transfer_summary(
    idss: float, vp: float, vgs_check: float | None = None
) -> None:
    """Print key Transfer Characteristic points and optional single VGS point."""
    validate_transfer_params(idss, vp)
    print("\n=== Transfer Characteristic (สมการ Shockley: VP <= VGS <= 0 V) ===")
    check_points = [vp, 0.5 * vp, 0.0]
    if vgs_check is not None and not any(
        abs(vgs_check - p) < 1e-12 for p in check_points
    ):
        check_points.append(vgs_check)

    for vgs in check_points:
        id_ma, region = compute_transfer_current(idss, vp, vgs)
        tag = (
            " <-- จุดที่ตรวจเพิ่ม"
            if (vgs_check is not None and abs(vgs - vgs_check) < 1e-12)
            else ""
        )
        print(f"  VGS = {vgs:7.3f} V  ->  ID = {id_ma:7.3f} mA  [{region}]{tag}")


def _print_self_bias_summary(result: dict[str, object], plot_path: Path) -> None:
    """Print Self-Bias Q-point table, operating region status, and PNG path."""
    print("\n=== ผลลัพธ์ Self-Bias Q-Point ===")
    print(f"  IDQ  = {float(result['idq_ma']):.3f} mA")
    print(f"  VGSQ = {float(result['vgsq_v']):.3f} V")
    print(f"  VDSQ = {float(result['vdsq_v']):.3f} V")
    print(f"  VD   = {float(result['vd_v']):.3f} V")
    print(f"  VS   = {float(result['vs_v']):.3f} V")
    print(
        f"  เงื่อนไข Saturation: VDSQ >= VGSQ - VP "
        f"({float(result['vdsq_v']):.3f} V >= {float(result['vds_sat_min_v']):.3f} V)"
    )
    print(f"  สถานะ : {result['status']}")
    if result["warning"]:
        print(f"  {result['warning']}")
    print(f"  ไฟล์กราฟ : {plot_path.as_posix()}")


def build_parser() -> argparse.ArgumentParser:
    """Create CLI argument parser."""
    parser = argparse.ArgumentParser(
        description="N-channel JFET Transfer Characteristic & Self-Bias Analyzer"
    )
    parser.add_argument("--idss", type=float, help="IDSS in mA (> 0)")
    parser.add_argument("--vp", type=float, help="VP in V (< 0)")
    parser.add_argument("--vdd", type=float, help="VDD in V (> 0)")
    parser.add_argument("--rd", type=float, help="RD in kOhm (> 0)")
    parser.add_argument("--rs", type=float, help="RS in kOhm (> 0)")
    parser.add_argument(
        "--vgs",
        type=float,
        default=None,
        help="Optional single VGS (V) point to evaluate on Transfer Curve",
    )
    parser.add_argument(
        "--output",
        type=str,
        default="outputs/transfer_curve.png",
        help="Output PNG path (default: outputs/transfer_curve.png)",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    """Run JFET Analyzer CLI."""
    _configure_utf8_stdio()
    parser = build_parser()
    args = parser.parse_args(argv)

    try:
        idss, vp, vdd, rd, rs = _collect_inputs(args)
        if args.vgs is not None:
            compute_transfer_current(idss, vp, args.vgs)

        _print_echo_inputs(idss, vp, vdd, rd, rs)
        _print_transfer_summary(idss, vp, vgs_check=args.vgs)

        curve_points = generate_transfer_curve(idss, vp, num_points=81)
        q_point = solve_self_bias(idss, vp, vdd, rd, rs)
        plot_path = plot_transfer_and_load_line(
            curve_points=curve_points,
            idss_ma=idss,
            vp_v=vp,
            rs_kohm=rs,
            q_point=q_point,
            output_path=args.output,
        )
        _print_self_bias_summary(q_point, plot_path)
        return 0
    except ValueError as exc:
        print(f"\n[ERROR] ข้อมูลไม่ถูกต้อง: {exc}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        print("\n[ERROR] ยกเลิกการทำงานโดยผู้ใช้", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
