"""Plot generator for N-channel JFET Transfer Curve and Self-Bias Load Line."""

from __future__ import annotations

from pathlib import Path


def plot_transfer_and_load_line(
    curve_points: list[tuple[float, float]],
    idss_ma: float,
    vp_v: float,
    rs_kohm: float,
    q_point: dict[str, object],
    output_path: str | Path = "outputs/transfer_curve.png",
) -> Path:
    """Plot ID (mA) vs VGS (V) with Self-Bias load line and Q-point, saving to PNG."""
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    out_file = Path(output_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)

    vgs_vals = [pt[0] for pt in curve_points]
    id_vals = [pt[1] for pt in curve_points]

    vgsq = float(q_point["vgsq_v"])
    idq = float(q_point["idq_ma"])
    is_saturation = bool(q_point["is_saturation"])

    # Load line: VGS = -ID * RS  =>  ID = -VGS / RS.
    # Clip upper endpoint so the load line stays within a readable vertical scale.
    id_max_plot = 1.15 * idss_ma
    vgs_load_left = max(vp_v, -id_max_plot * rs_kohm)
    load_vgs = [vgs_load_left, 0.0]
    load_id = [-vgs_load_left / rs_kohm, 0.0]

    fig, ax = plt.subplots(figsize=(8.0, 5.2), dpi=150)

    ax.plot(
        vgs_vals,
        id_vals,
        color="#07766e",
        linewidth=2.5,
        label=f"Shockley Transfer Curve (IDSS={idss_ma:g} mA, VP={vp_v:g} V)",
    )
    ax.plot(
        load_vgs,
        load_id,
        color="#103658",
        linestyle="--",
        linewidth=2.0,
        label=f"Self-Bias Load Line (VGS = -ID * {rs_kohm:g} kOhm)",
    )

    q_color = "#0b8a44" if is_saturation else "#c85a17"
    q_label = (
        f"Q-point ({vgsq:.3f} V, {idq:.3f} mA) [Saturation]"
        if is_saturation
        else f"Q-point ({vgsq:.3f} V, {idq:.3f} mA) [WARNING: Not Saturation]"
    )
    ax.scatter([vgsq], [idq], color=q_color, s=75, zorder=5, label=q_label)

    # Guide lines from Q-point to axes
    ax.plot([vgsq, vgsq], [0.0, idq], color=q_color, linestyle=":", linewidth=1.2)
    ax.plot([vp_v, vgsq], [idq, idq], color=q_color, linestyle=":", linewidth=1.2)

    ax.annotate(
        f"Q ({vgsq:.2f} V, {idq:.2f} mA)",
        xy=(vgsq, idq),
        xytext=(12, 10),
        textcoords="offset points",
        fontsize=9,
        fontweight="bold",
        color=q_color,
        bbox={"boxstyle": "round,pad=0.25", "fc": "white", "ec": q_color, "alpha": 0.9},
    )

    if not is_saturation:
        ax.text(
            0.018,
            0.74,
            "WARNING: VDSQ < VGSQ - VP\n(Shockley saturation model not applicable)",
            transform=ax.transAxes,
            fontsize=8.5,
            fontweight="bold",
            color="#9c3b09",
            verticalalignment="top",
            bbox={"boxstyle": "round,pad=0.3", "fc": "#fff4ea", "ec": "#c85a17"},
        )

    ax.set_title("N-Channel JFET Transfer Characteristic & Self-Bias Q-Point", pad=12)
    ax.set_xlabel("Gate-Source Voltage, VGS (V)")
    ax.set_ylabel("Drain Current, ID (mA)")
    ax.set_xlim(vp_v * 1.05, 0.2)
    ax.set_ylim(-0.04 * idss_ma, id_max_plot)
    ax.axhline(0.0, color="#667b8c", linewidth=0.9)
    ax.axvline(0.0, color="#667b8c", linewidth=0.9)
    ax.grid(True, linestyle="--", alpha=0.45)
    ax.legend(loc="upper left", fontsize=8.5)

    fig.tight_layout()
    fig.savefig(out_file)
    plt.close(fig)
    return out_file
