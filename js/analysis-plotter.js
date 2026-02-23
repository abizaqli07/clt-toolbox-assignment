"use strict";

/**
 * Plot result from the beam analysis calculation into a graph
 */
class AnalysisPlotter {
  constructor(canvasId) {
    this.canvasId = canvasId;
    this.chart = null;
  }

  /**
   * Plot equation.
   *
   * @param {Object{beam : Beam, load : float, equation: Function}}  The equation data
   */
  plot(data) {
    const { beam, equation } = data;
    const L1 = beam.primarySpan || 0;
    const L2 = beam.secondarySpan || 0;
    const totalLength = L2 && !isNaN(L2) ? L1 + L2 : L1;

    const steps = 200;
    const points = [];

    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * totalLength;
      const pt = equation(x);
      points.push({ x: pt.x, y: pt.y });
    }

    const labels = points.map((p) => p.x.toFixed(3));
    const values = points.map((p) => p.y);

    const canvas = document.getElementById(this.canvasId);
    const ctx = canvas.getContext("2d");

    if (canvas._chartInstance) {
      canvas._chartInstance.destroy();
      canvas._chartInstance = null;
    }

    // Determine chart label and color from canvas ID
    let label = "Value";
    let borderColor = "#4f8ef7";
    let fillColor = "rgba(79, 142, 247, 0.15)";

    if (this.canvasId.includes("deflection")) {
      label = "Deflection (mm)";
      borderColor = "#f7c04f";
      fillColor = "rgba(247,192,79,0.15)";
    } else if (this.canvasId.includes("shear")) {
      label = "Shear Force (kN)";
      borderColor = "#f74f4f";
      fillColor = "rgba(247,79,79,0.15)";
    } else if (this.canvasId.includes("bending")) {
      label = "Bending Moment (kN.m)";
      borderColor = "#4ff7a0";
      fillColor = "rgba(79,247,160,0.15)";
    }

    canvas._chartInstance = new Chart(ctx, {
      type: "line",
      data: {
        labels: labels,
        datasets: [
          {
            label: label,
            data: values,
            borderColor: borderColor,
            backgroundColor: fillColor,
            borderWidth: 2.5,
            pointRadius: 0,
            fill: true,
            tension: 0.3,
          },
        ],
      },
      options: {
        responsive: true,
        animation: { duration: 600, easing: "easeInOutQuart" },
        plugins: {
          legend: {
            labels: {
              color: "#e0e0e0",
              font: { family: "'Inter', sans-serif", size: 13 },
            },
          },
          tooltip: {
            backgroundColor: "#1a1a2e",
            borderColor: borderColor,
            borderWidth: 1,
            titleColor: "#e0e0e0",
            bodyColor: borderColor,
            callbacks: {
              title: (items) => `x = ${items[0].label} m`,
              label: (item) => `${label}: ${parseFloat(item.raw).toFixed(4)}`,
            },
          },
        },
        scales: {
          x: {
            title: {
              display: true,
              text: "Position x (m)",
              color: "#aaa",
              font: { family: "'Inter', sans-serif" },
            },
            ticks: {
              color: "#aaa",
              font: { family: "'Inter', sans-serif", size: 10 },
              maxTicksLimit: 12,
              callback: function (val, idx) {
                return parseFloat(this.getLabelForValue(val)).toFixed(2);
              },
            },
            grid: { color: "rgba(255,255,255,0.05)" },
          },
          y: {
            title: {
              display: true,
              text: label,
              color: "#aaa",
              font: { family: "'Inter', sans-serif" },
            },
            ticks: {
              color: "#aaa",
              font: { family: "'Inter', sans-serif", size: 10 },
            },
            grid: { color: "rgba(255,255,255,0.07)" },
          },
        },
      },
    });
  }
}
