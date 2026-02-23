"use strict";

/** ============================ Beam Analysis Data Type ============================ */

/**
 * Beam material specification.
 *
 * @param {String} name         Material name
 * @param {Object} properties   Material properties {EI : 0, GA : 0, ....}
 */
class Material {
  constructor(name, properties) {
    this.name = name;
    this.properties = properties;
  }
}

/**
 *
 * @param {Number} primarySpan          Beam primary span length
 * @param {Number} secondarySpan        Beam secondary span length
 * @param {Material} material           Beam material object
 */
class Beam {
  constructor(primarySpan, secondarySpan, material) {
    this.primarySpan = primarySpan;
    this.secondarySpan = secondarySpan;
    this.material = material;
  }
}

/** ============================ Beam Analysis Class ============================ */

class BeamAnalysis {
  constructor() {
    this.options = {
      condition: "simply-supported",
    };

    this.analyzer = {
      "simply-supported": new BeamAnalysis.analyzer.simplySupported(),
      "two-span-unequal": new BeamAnalysis.analyzer.twoSpanUnequal(),
    };
  }
  /**
   *
   * @param {Beam} beam
   * @param {Number} load
   */
  getDeflection(beam, load, condition) {
    var analyzer = this.analyzer[condition];

    if (analyzer) {
      return {
        beam: beam,
        load: load,
        equation: analyzer.getDeflectionEquation(beam, load),
      };
    } else {
      throw new Error("Invalid condition");
    }
  }
  getBendingMoment(beam, load, condition) {
    var analyzer = this.analyzer[condition];

    if (analyzer) {
      return {
        beam: beam,
        load: load,
        equation: analyzer.getBendingMomentEquation(beam, load),
      };
    } else {
      throw new Error("Invalid condition");
    }
  }
  getShearForce(beam, load, condition) {
    var analyzer = this.analyzer[condition];

    if (analyzer) {
      return {
        beam: beam,
        load: load,
        equation: analyzer.getShearForceEquation(beam, load),
      };
    } else {
      throw new Error("Invalid condition");
    }
  }
}

/** ============================ Beam Analysis Analyzer ============================ */

/**
 * Available analyzers for different conditions
 */
BeamAnalysis.analyzer = {};

/**
 * Calculate deflection, bending stress and shear stress for a simply supported beam
 *
 * @param {Beam}   beam   The beam object
 * @param {Number}  load    The applied load
 */
BeamAnalysis.analyzer.simplySupported = class {
  constructor(beam, load) {
    this.beam = beam;
    this.load = load;
  }
  getDeflectionEquation(beam, load) {
    const L = beam.primarySpan * 1000;
    const w = load;
    const EI = beam.material.properties.EI;

    return function (x) {
      const xmm = x * 1000;
      const y =
        ((w *
          xmm *
          (Math.pow(L, 3) - 2 * L * Math.pow(xmm, 2) + Math.pow(xmm, 3))) /
          (24 * EI)) *
        -1;
      return {
        x: x,
        y: y,
      };
    };
  }
  getBendingMomentEquation(beam, load) {
    const L = beam.primarySpan;
    const w = load;

    return function (x) {
      const M = (w * x * (L - x)) / 2;

      return {
        x: x,
        y: M,
      };
    };
  }
  getShearForceEquation(beam, load) {
    const L = beam.primarySpan;
    const w = load;

    return function (x) {
      const V = w * (L / 2 - x);

      return {
        x: x,
        y: V,
      };
    };
  }
};

/**
 * Calculate deflection, bending stress and shear stress for a beam with two spans of equal condition
 *
 * @param {Beam}   beam   The beam object
 * @param {Number}  load    The applied load
 */
BeamAnalysis.analyzer.twoSpanUnequal = class {
  constructor(beam, load) {
    this.beam = beam;
    this.load = load;
  }

  _getParams(beam, load) {
    const L1 = beam.primarySpan;
    const L2 = beam.secondarySpan;
    const w = load;
    const EI = beam.material.properties.EI;

    const M_B = (-w * (Math.pow(L1, 3) + Math.pow(L2, 3))) / (8 * (L1 + L2));

    const R_A = (w * L1) / 2 - M_B / L1;
    const R_C = (w * L2) / 2 - M_B / L2;
    const R_B = w * (L1 + L2) - R_A - R_C;

    return { L1, L2, w, EI, M_B, R_A, R_B, R_C };
  }

  getDeflectionEquation(beam, load) {
    const { L1, L2, w, EI, M_B, R_A, R_C } = this._getParams(beam, load);

    const L1mm = L1 * 1000;
    const L2mm = L2 * 1000;
    const RA_N = R_A * 1000;
    const RC_N = R_C * 1000;
    const MB_N = M_B * 1e6;
    const w_N = w;

    const C1 =
      -((RA_N * Math.pow(L1mm, 3)) / 6 - (w_N * Math.pow(L1mm, 4)) / 24) / L1mm;

    const VB_N = w_N * L2mm - RC_N;
    const E1 =
      -(
        (MB_N * Math.pow(L2mm, 2)) / 2 +
        (VB_N * Math.pow(L2mm, 3)) / 6 -
        (w_N * Math.pow(L2mm, 4)) / 24
      ) / L2mm;

    return function (x) {
      let y;

      if (x <= L1) {
        const xmm = x * 1000;
        y =
          (((RA_N * Math.pow(xmm, 3)) / 6 -
            (w_N * Math.pow(xmm, 4)) / 24 +
            C1 * xmm) /
            EI) *
          -1;
      } else {
        const x2mm = (x - L1) * 1000;
        y =
          (((MB_N * Math.pow(x2mm, 2)) / 2 +
            (VB_N * Math.pow(x2mm, 3)) / 6 -
            (w_N * Math.pow(x2mm, 4)) / 24 +
            E1 * x2mm) /
            EI) *
          -1;
      }
      return {
        x: x,
        y: y,
      };
    };
  }
  getBendingMomentEquation(beam, load) {
    const { L1, L2, w, M_B, R_A, R_C } = this._getParams(beam, load);

    const V_B = w * L2 - R_C;

    return function (x) {
      let M;

      if (x <= L1) {
        M = R_A * x - (w * Math.pow(x, 2)) / 2;
      } else {
        const x2 = x - L1;
        M = M_B + V_B * x2 - (w * Math.pow(x2, 2)) / 2;
      }

      return {
        x: x,
        y: M,
      };
    };
  }
  getShearForceEquation(beam, load) {
    const { L1, L2, w, R_A, R_C } = this._getParams(beam, load);

    const V_B = w * L2 - R_C;

    return function (x) {
      let V;

      if (x < L1) {
        V = R_A - w * x;
      } else {
        const x2 = x - L1;
        V = V_B - w * x2;
      }

      return {
        x: x,
        y: V,
      };
    };
  }
};
