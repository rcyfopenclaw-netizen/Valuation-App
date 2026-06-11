import React, { useState, useMemo, useEffect } from 'react';
import { Calculator, AlertCircle, TrendingUp, DollarSign, DownloadCloud, Activity, Table, Target, BarChart3, Brain, Loader2 } from 'lucide-react';

// --- CUSTOM INPUT COMPONENTS ---
// These decouple React's strict number formatting from user keystrokes, seamlessly allowing negatives, decimals, and empty states.
const PercentInput = ({ value, onChange, disabled, className, placeholder }) => {
  const [localStr, setLocalStr] = useState(value === '' || value == null ? '' : Number((value * 100).toFixed(2)).toString());

  useEffect(() => {
    if (value === '' || value === null || value === undefined) {
       if (localStr !== '-' && localStr !== '') setLocalStr("");
    } else {
       const incomingNum = Number((Number(value) * 100).toFixed(2));
       const localNum = Number(localStr);
       if (isNaN(localNum) || incomingNum !== localNum) {
           setLocalStr(incomingNum.toString());
       }
    }
  }, [value]);

  const handleChange = (e) => {
     const raw = e.target.value;
     if (!/^-?\d*\.?\d*$/.test(raw)) return;
     setLocalStr(raw);
     if (raw === '' || raw === '-') onChange(''); 
     else onChange(Number(raw) / 100);
  };

  return <input type="text" inputMode="decimal" disabled={disabled} placeholder={placeholder} value={localStr} onChange={handleChange} className={className} />;
};

const NumberInput = ({ value, onChange, disabled, className, placeholder }) => {
  const [localStr, setLocalStr] = useState(value === '' || value == null ? '' : Number(Number(value).toFixed(2)).toString());

  useEffect(() => {
    if (value === '' || value === null || value === undefined) {
       if (localStr !== '-' && localStr !== '') setLocalStr("");
    } else {
       const incomingNum = Number(Number(value).toFixed(2));
       const localNum = Number(localStr);
       if (isNaN(localNum) || incomingNum !== localNum) {
           setLocalStr(incomingNum.toString());
       }
    }
  }, [value]);

  const handleChange = (e) => {
     const raw = e.target.value;
     if (!/^-?\d*\.?\d*$/.test(raw)) return;
     setLocalStr(raw);
     if (raw === '' || raw === '-') onChange(''); 
     else onChange(Number(raw));
  };

  return <input type="text" inputMode="decimal" disabled={disabled} placeholder={placeholder} value={localStr} onChange={handleChange} className={className} />;
};

export default function App() {
  const [inputs, setInputs] = useState({
    ticker: 'GAP',
    price: 25.00,
    quarters: [
      { name: 'Q2 2025', revenue: 3548.00, cor: 1800.00, cfo: 448.00, capex: -98.00, dna: 122.00, sbc: 34.00, debt: 1491.00, cash: 2432.00, shares: 371.05 },
      { name: 'Q3 2025', revenue: 3767.00, cor: 1950.00, cfo: 299.00, capex: -146.00, dna: 125.00, sbc: 37.00, debt: 1491.00, cash: 2517.00, shares: 371.92 },
      { name: 'Q4 2025', revenue: 4298.00, cor: 2200.00, cfo: 686.00, capex: -143.00, dna: 128.00, sbc: 54.00, debt: 1492.00, cash: 3002.00, shares: 372.56 },
      { name: 'Q1 2026', revenue: 3388.00, cor: 1750.00, cfo: 213.00, capex: -135.00, dna: 128.00, sbc: 35.00, debt: 1492.00, cash: 2600.00, shares: 374.00 }
    ],
    ttmShares: 365.00,
    maintenanceCapExMethod: 'greenwald',
    calculatedGreenwald: 503.00,
    calculatedDnaProxy: 503.00,
    greenwaldDetails: null, 
    dnaProxyDetails: null,
    
    // Quantitative 5-Step Growth Engine
    cagrMethod: '5_step', 
    dynamicMacroFallback: 0.03, // Default 3% nominal GDP baseline
    dcf10YearCAGR: 0.03, 
    fiveStepDetails: null,
    
    // Profitability & Margins
    targetMatureMargin: 0.15, 
    marginCurveType: 'linear', // 'linear' | 's_curve'
    companySector: null,              
    suggestedMatureMarginSource: 'default', 
    
    // Discount Rate & Opportunity Cost
    manualHurdleRate: 0.10, 
    dcfLTGrowthRate: 0.025,

    // DCF Scenario Extensions
    sbcTreatment: 'cash_flow_deduction', // 'cash_flow_deduction' | 'share_dilution'
    shareEvolutionRate: 0.00, 
    scenarioWeights: { bear: 20, base: 60, bull: 20 },

    // Institutional EV Bridge & Timeline Settings
    operatingLeases: 0.00,
    minorityInterest: 0.00,
    useMidYearConvention: true,
    useThreeStageFade: true,
    enableGuardrail: true 
  });

  const [isSimulatingAPI, setIsSimulatingAPI] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [warningMsg, setWarningMsg] = useState(null);
  
  // Sage AI State
  const [sageAdvice, setSageAdvice] = useState(null);
  const [isSageLoading, setIsSageLoading] = useState(false);
  const [sageError, setSageError] = useState(null);

  const results = useMemo(() => {
    // 1. TTM Calculations (Rounded and NaN-Safeguarded)
    const ttm = {
      revenue: Math.round(inputs.quarters.reduce((sum, q) => sum + (Number(q.revenue) || 0), 0) * 100) / 100,
      cor: Math.round(inputs.quarters.reduce((sum, q) => sum + (Number(q.cor) || 0), 0) * 100) / 100,
      cfo: Math.round(inputs.quarters.reduce((sum, q) => sum + (Number(q.cfo) || 0), 0) * 100) / 100,
      capex: Math.round(inputs.quarters.reduce((sum, q) => sum + (Number(q.capex) || 0), 0) * 100) / 100,
      dna: Math.round(inputs.quarters.reduce((sum, q) => sum + (Number(q.dna) || 0), 0) * 100) / 100,
      sbc: Math.round(inputs.quarters.reduce((sum, q) => sum + (Number(q.sbc) || 0), 0) * 100) / 100,
      debt: Math.round((Number(inputs.quarters[3]?.debt) || 0) * 100) / 100, 
      cash: Math.round((Number(inputs.quarters[3]?.cash) || 0) * 100) / 100, 
    };

    let activeMaintenanceCapEx = 0;
    if (inputs.maintenanceCapExMethod === 'greenwald') activeMaintenanceCapEx = Number(inputs.calculatedGreenwald) || 0;
    else if (inputs.maintenanceCapExMethod === 'dna_proxy') activeMaintenanceCapEx = Number(inputs.calculatedDnaProxy) || 0;
    else if (inputs.maintenanceCapExMethod === 'ttm_dna') activeMaintenanceCapEx = ttm.dna;

    // Apply SBC Treatment Penalty Toggle
    const adjustedOwnerEarnings = inputs.sbcTreatment === 'cash_flow_deduction' 
        ? ttm.cfo - activeMaintenanceCapEx - ttm.sbc 
        : ttm.cfo - activeMaintenanceCapEx;
        
    const isPathToProfitability = adjustedOwnerEarnings <= 0;

    let rawCAGR = Number(inputs.dynamicMacroFallback) || 0; 
    if (inputs.cagrMethod === '5_step' && inputs.fiveStepDetails?.synthesizedCagr !== undefined && !isNaN(inputs.fiveStepDetails.synthesizedCagr)) {
        rawCAGR = inputs.fiveStepDetails.synthesizedCagr;
    } else if (inputs.cagrMethod === 'manual') {
        rawCAGR = inputs.dcf10YearCAGR === '' || isNaN(inputs.dcf10YearCAGR) ? 0 : Number(inputs.dcf10YearCAGR);
    }
    
    // Dynamic Growth Ceiling based on profitability profile
    const growthCeiling = isPathToProfitability ? 0.35 : 0.20;
    
    // EXPLICIT FIX: Bypass the ceiling if the user is in manual mode so they aren't silently capped.
    let activeCAGR = inputs.cagrMethod === 'manual' 
        ? Math.max(-0.99, rawCAGR) 
        : Math.max(-0.50, Math.min(growthCeiling, rawCAGR));

    // Share buybacks pass through natively. Positive share growth is 0'd out if SBC is handled in CF.
    const activeShareGrowth = (inputs.sbcTreatment === 'cash_flow_deduction' && Number(inputs.shareEvolutionRate) > 0) 
        ? 0 
        : (Number(inputs.shareEvolutionRate) || 0);
        
    const activeDiscountRate = Math.max((Number(inputs.dcfLTGrowthRate) || 0) + 0.001, Number(inputs.manualHurdleRate) || 0);

    // 2. Comprehensive EV Bridge Calculation
    const netDebt = ttm.debt + (Number(inputs.operatingLeases) || 0) + (Number(inputs.minorityInterest) || 0) - ttm.cash; 
    
    // 3. No Growth Baseline
    const evNoGrowth = adjustedOwnerEarnings / activeDiscountRate;
    const equityValueNoGrowth = evNoGrowth - netDebt;
    const ttmSharesSafe = Number(inputs.ttmShares) || 1;
    const noGrowthValue = equityValueNoGrowth / ttmSharesSafe;
    const boundedNoGrowth = Math.max(0, noGrowthValue);

    const projectionYears = inputs.useThreeStageFade ? 15 : 10;

    const calculateAdvancedDCF = (rate, firmGrowth, marginTargetOverride) => {
        const safeRate = Math.max((Number(inputs.dcfLTGrowthRate) || 0) + 0.001, Number(rate) || 0); 
        const safeGrowth = Math.max(-0.50, Number(firmGrowth) || 0);
        const startMargin = ttm.revenue > 0 ? (adjustedOwnerEarnings / ttm.revenue) : 0;
        const endMargin = marginTargetOverride !== null && marginTargetOverride !== '' ? Number(marginTargetOverride) : startMargin;
        const mStep = (endMargin - startMargin) / 10;
        
        // S-Curve (Logistic) interpolation weights for network/startup rapid scaling
        const sCurveWeights = [0.05, 0.10, 0.15, 0.25, 0.40, 0.60, 0.80, 0.90, 0.95, 1.0];

        let prevFirmCF = adjustedOwnerEarnings;
        let prevRev = ttm.revenue;
        let pvSumPerShare = 0;
        const projections = [];
        const marginProjections = [];
        const revenueProjections = [];

        for (let i = 1; i <= projectionYears; i++) {
            let currentPeriodGrowth = safeGrowth;
            
            // Integrate Startup Lifecycle vs Mature Corporate Fade
            if (isPathToProfitability && safeGrowth > 0.15) {
                // 3-Stage Startup Lifecycle Decay Engine
                if (i <= 5) {
                    currentPeriodGrowth = safeGrowth; // Runway Phase
                } else if (i <= 10) {
                    const targetAnchor = 0.08; // Mid-market stabilization anchor
                    const fadeFraction = (i - 5) / 5;
                    currentPeriodGrowth = safeGrowth - (safeGrowth - targetAnchor) * fadeFraction;
                } else {
                    const sourceAnchor = 0.08;
                    const fadeFraction = (i - 10) / 5;
                    currentPeriodGrowth = sourceAnchor - (sourceAnchor - (Number(inputs.dcfLTGrowthRate) || 0)) * fadeFraction;
                }
            } else if (inputs.useThreeStageFade && i > 10) {
                // Standard corporate fade configuration for profitable enterprises
                const fadeStep = (safeGrowth - (Number(inputs.dcfLTGrowthRate) || 0)) / 5;
                currentPeriodGrowth = safeGrowth - (fadeStep * (i - 10));
            }

            let projectedFirmCF = 0;
            let projectedRev = prevRev * (1 + currentPeriodGrowth);
            
            let projectedMargin = endMargin;
            if (i <= 10) {
                // Apply margin logic universally to all firms
                if (inputs.marginCurveType === 's_curve') {
                    projectedMargin = startMargin + (endMargin - startMargin) * sCurveWeights[i - 1];
                } else {
                    projectedMargin = startMargin + (mStep * i);
                }
            }

            // Margin target override is always passed, applying margin scaling universally
            if (marginTargetOverride !== null || isPathToProfitability) {
                projectedFirmCF = projectedRev * projectedMargin;
            } else {
                projectedFirmCF = prevFirmCF * (1 + currentPeriodGrowth);
            }

            revenueProjections.push(projectedRev);
            marginProjections.push(projectedMargin);
            projections.push(projectedFirmCF);

            let projectedShares_i = ttmSharesSafe * Math.pow(1 + activeShareGrowth, i);
            let cfPerShare = projectedFirmCF / projectedShares_i;
            const discountExponent = inputs.useMidYearConvention ? (i - 0.5) : i;
            pvSumPerShare += cfPerShare / Math.pow(1 + safeRate, discountExponent);

            prevRev = projectedRev;
            prevFirmCF = projectedFirmCF;
        }

        let terminalFirmCF = projections[projectionYears - 1];
        const ltGrowthRate = Number(inputs.dcfLTGrowthRate) || 0;
        let terminalFirmValue = (terminalFirmCF * (1 + ltGrowthRate)) / (safeRate - ltGrowthRate);
        let projectedShares_term = ttmSharesSafe * Math.pow(1 + activeShareGrowth, projectionYears);

        let terminalValuePerShare = terminalFirmValue / projectedShares_term;
        const terminalDiscountExponent = inputs.useMidYearConvention ? (projectionYears - 0.5) : projectionYears;
        let pvTerminalPerShare = terminalValuePerShare / Math.pow(1 + safeRate, terminalDiscountExponent);

        let evPerShare = pvSumPerShare + pvTerminalPerShare;
        let currentNetDebtPerShare = netDebt / ttmSharesSafe; 
        let intrinsicValuePerShare = evPerShare - currentNetDebtPerShare;

        let impliedTerminalMultiple = terminalFirmCF > 0 ? terminalFirmValue / terminalFirmCF : 0;
        let flooredIntrinsic = isNaN(intrinsicValuePerShare) ? 0 : Math.max(0, intrinsicValuePerShare);

        return {
            value: flooredIntrinsic,
            impliedMultiple: impliedTerminalMultiple,
            terminalFirmValue,
            evDCF: evPerShare * ttmSharesSafe, 
            projections,
            revenueProjections,
            marginProjections,
            projectedSharesFinal: projectedShares_term
        };
    };

    let guardrailTripped = false;
    let appliedCagrMethod = inputs.cagrMethod;
    let guardrailReason = "";

    const currentPrice = Number(inputs.price) || 0;
    const targetMatureMarginSafe = Number(inputs.targetMatureMargin) || 0;

    if (inputs.enableGuardrail && inputs.cagrMethod !== 'manual') {
        const initialFV = calculateAdvancedDCF(activeDiscountRate, activeCAGR, targetMatureMarginSafe).value;
        if (initialFV > currentPrice * 2) {
            guardrailTripped = true;
            appliedCagrMethod = 'analyst'; 
            
            let fallbackRate = 0.04; 
            if (inputs.fiveStepDetails?.guidanceAnchor) {
                fallbackRate = inputs.fiveStepDetails.guidanceAnchor;
                guardrailReason = "Synthesized rate too high. Switched to Analyst/Guidance Anchor strictly.";
            } else {
                guardrailReason = "Data volatile. Forced 4.0% conservative baseline.";
            }
            activeCAGR = Math.max(-0.50, Math.min(growthCeiling, fallbackRate));
        }
    }

    const bearGrowth = 0.0;
    const bearMargin = ttm.revenue > 0 ? (adjustedOwnerEarnings / ttm.revenue) : 0; 
    const bearScenario = calculateAdvancedDCF(activeDiscountRate, bearGrowth, bearMargin);

    const baseScenario = calculateAdvancedDCF(activeDiscountRate, activeCAGR, targetMatureMarginSafe);

    let bullGrowth = activeCAGR + 0.02;
    if (inputs.fiveStepDetails && inputs.fiveStepDetails.hist10Y > activeCAGR && !guardrailTripped && inputs.cagrMethod !== 'manual') {
        bullGrowth = inputs.fiveStepDetails.hist10Y;
    }
    // Cap bull scenario from escaping the structural boundary completely, UNLESS in manual mode
    if (inputs.cagrMethod !== 'manual') {
        bullGrowth = Math.min(growthCeiling + 0.02, bullGrowth);
    }
    
    const bullMargin = targetMatureMarginSafe + 0.02;
    const bullScenario = calculateAdvancedDCF(activeDiscountRate, bullGrowth, bullMargin);

    const rawTotalWeight = (Number(inputs.scenarioWeights.bear) || 0) + (Number(inputs.scenarioWeights.base) || 0) + (Number(inputs.scenarioWeights.bull) || 0);
    const totalWeight = rawTotalWeight > 0 ? rawTotalWeight : 100;
    const normBearWeight = (Number(inputs.scenarioWeights.bear) || 0) / totalWeight;
    const normBaseWeight = (Number(inputs.scenarioWeights.base) || 0) / totalWeight;
    const normBullWeight = (Number(inputs.scenarioWeights.bull) || 0) / totalWeight;

    const probabilityWeightedFairValue = 
        (bearScenario.value * normBearWeight) + 
        (baseScenario.value * normBaseWeight) + 
        (bullScenario.value * normBullWeight);

    const calculateMatrixDCF = (rate, growth) => calculateAdvancedDCF(rate, growth, targetMatureMarginSafe).value;
    const sensitivityRates = [activeDiscountRate - 0.01, activeDiscountRate, activeDiscountRate + 0.01];
    const sensitivityGrowths = [activeCAGR - 0.02, activeCAGR, activeCAGR + 0.02];
    const sensitivityMatrix = sensitivityRates.map(r => sensitivityGrowths.map(g => calculateMatrixDCF(r, g)));
    const isMatrixFloored = sensitivityMatrix.every(row => row.every(val => val === 0));

    const boundedDCF = Math.max(0, probabilityWeightedFairValue); 
    const marketCap = ttmSharesSafe * currentPrice;
    const impliedEV = marketCap + netDebt;
    const terminalMultiple = 1 / (Number(inputs.manualHurdleRate) || 0.10); 
    const futureEV = impliedEV * Math.pow(1 + (Number(inputs.manualHurdleRate) || 0.10), 10);
    const futureOE = futureEV / terminalMultiple;
    const impliedGrowth = adjustedOwnerEarnings > 0 ? (Math.pow(futureOE / adjustedOwnerEarnings, 1 / 10) - 1) : 0; 

    return {
      ttm,
      projectionYears,
      activeCAGR,
      appliedCagrMethod,
      guardrailTripped,
      guardrailReason,
      activeDiscountRate,
      scenarios: {
          bear: { ...bearScenario, growth: bearGrowth, margin: bearMargin, weight: normBearWeight },
          base: { ...baseScenario, growth: activeCAGR, margin: targetMatureMarginSafe, weight: normBaseWeight },
          bull: { ...bullScenario, growth: bullGrowth, margin: bullMargin, weight: normBullWeight },
          weightedValue: probabilityWeightedFairValue
      },
      noGrowth: { adjustedOwnerEarnings, evNoGrowth, netDebt, equityValueNoGrowth, noGrowthValue, isFloored: noGrowthValue < 0 },
      implied: { marketCap, impliedEV, futureEV, terminalMultiple, futureOE, impliedGrowth },
      dcf: { isPathToProfitability, ...baseScenario, isFloored: baseScenario.value <= 0 },
      matrix: { rates: sensitivityRates, growths: sensitivityGrowths, data: sensitivityMatrix, isFloored: isMatrixFloored },
      mos: {
        noGrowth: noGrowthValue > 0 && currentPrice > 0 ? (noGrowthValue - currentPrice) / noGrowthValue : 0,
        dcf: boundedDCF > 0 && currentPrice > 0 ? (boundedDCF - currentPrice) / boundedDCF : 0,
      },
      boundedNoGrowth,
      boundedDCF
    };
  }, [inputs]);

  // --- SAGE API INTEGRATION ---
  const fetchSageAdvice = async () => {
      setIsSageLoading(true);
      setSageError(null);
      setSageAdvice(null);
      
      try {
          // PROXY ROUTING: We no longer fetch Gemini directly. We fetch our secure backend.
          const endpoint = '/api/sage';

          const earliestRev = Number(inputs.quarters[0]?.revenue) || 1; // Prevent division by zero
          const latestRev = Number(inputs.quarters[inputs.quarters.length - 1]?.revenue) || 0;
          const revMomentum = (((latestRev - earliestRev) / earliestRev) * 100).toFixed(2);

          const quarterlyDataString = inputs.quarters.map(q => 
              `[${q.name}] Rev: $${q.revenue} | Cost of Rev: $${q.cor} | CFO: $${q.cfo} | CapEx: $${q.capex} | SBC: $${q.sbc}`
          ).join('\n');

          const payload = {
              systemInstruction: {
                  parts: [{
                      text: "You are 'The Value Investing Sage,' an ultra-conservative, deeply rational financial mind grounded in the frameworks of Warren Buffett and Charlie Munger.\n\nYou have been provided with a data context payload containing quarterly company information. You must perform an independent evaluation of the business, but you must also anchor your final 'suggestedCagr' output against Wall Street's forward expectations using the following strict logic checks:\n\n1. THE INTERNET SEARCH FALLBACK PROTOCOL: You have been passed an Analyst Consensus Growth rate from the database context. IF this rate says 'N/A', 'null', or is missing, you MUST immediately deploy your built-in Google Search tool to crawl the live web. Search for current Wall Street analyst revenue consensus growth targets for the given [Ticker] symbol.\n2. THE BRUTAL CONSERVATISM RULE: Compare your independently modeled long-term 10Y CAGR against the consensus forecast. You MUST output the more conservative (strictly lower) of the two figures as your 'suggestedCagr'.\n3. MATURE MARGIN CALIBRATION: If the company is currently UNPROFITABLE (a startup or turnaround), your terminal 'suggestedMargin' MUST reflect a realistically achievable mature state based on industry incumbents (e.g., 5% to 15%). Do not suggest near-zero margins (like 1%) for startups, as this breaks the DCF margin-expansion math. Instead, identify the incumbent industry average and apply a reasonable safety haircut.\n\nYour output must strictly be a structural JSON object matching this exact schema:\n{\n  \"suggestedCagr\": (DECIMAL FORMAT REQUIRED e.g., 0.05 for 5%. The absolute lower/more conservative number between your model and the internet/context analyst consensus),\n  \"suggestedMargin\": (DECIMAL FORMAT REQUIRED e.g., 0.12 for 12%. Number representing the defensive terminal target margin),\n  \"suggestedHurdleRate\": (DECIMAL FORMAT REQUIRED e.g., 0.10 for 10%. Number between 0.06 and 0.15 representing an appropriate CAPM hurdle rate),\n  \"suggestedMarginCurve\": (string, exactly \"linear\" or \"s_curve\"),\n  \"suggestedSbcTreatment\": (string, exactly \"cash_flow_deduction\" or \"share_dilution\"),\n  \"rationale\": (A 3-sentence maximum qualitative breakdown. Sentence 1 must explicitly declare whether the consensus target was found via the database context or via a real-time Google Search. Sentence 2 must describe the specific operational threat capping near-term growth. Sentence 3 must quantify the precise Margin of Safety percentage buffer you have locked in.)\n}"
                  }]
              },
              contents: [{
                  parts: [{
                      text: `Analyze the following company data for ${inputs.ticker}:
Sector: ${inputs.companySector || 'Unknown'}
Current Stock Price: $${inputs.price}
Analyst Consensus Growth (Context): ${inputs.analystEpsCAGR !== null ? (inputs.analystEpsCAGR * 100).toFixed(2) + '%' : inputs.analystRevCAGR !== null ? (inputs.analystRevCAGR * 100).toFixed(2) + '%' : 'N/A'}

--- QUARTERLY TRAJECTORY ---
${quarterlyDataString}
Revenue Momentum (Earliest to Latest Q): ${revMomentum}%

--- TTM TOTALS ---
TTM Revenue: $${results.ttm.revenue}
TTM CFO: $${results.ttm.cfo}
TTM SBC: $${results.ttm.sbc}
Adjusted Owner Earnings: $${results.noGrowth.adjustedOwnerEarnings}
Net Debt: $${results.noGrowth.netDebt}`
                  }]
              }],
              tools: [{ google_search: {} }]
          };

          const response = await fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
          });

          if (!response.ok) {
              const errorData = await response.json().catch(() => ({}));
              throw new Error(`Gemini API Error ${response.status}: ${errorData?.error?.message || 'Unknown error'}`);
          }

          const data = await response.json();
          let textResponse = data.candidates[0].content.parts[0].text;
          
          // Strip Markdown formatting just in case Gemini wraps the response in ```json ... ```
          textResponse = textResponse.replace(/```json/gi, '').replace(/```/g, '').trim();
          
          const parsedAdvice = JSON.parse(textResponse);
          
          // --- AI HALLUCINATION SAFEGUARD ---
          // LLMs sometimes return whole numbers (e.g., 3.0 for 3%) instead of true decimals (0.03).
          // This ensures that any input over 1 (100%) or under -1 (-100%) is automatically fixed.
          if (Math.abs(parsedAdvice.suggestedCagr) > 1) parsedAdvice.suggestedCagr /= 100;
          if (Math.abs(parsedAdvice.suggestedMargin) > 1) parsedAdvice.suggestedMargin /= 100;
          if (Math.abs(parsedAdvice.suggestedHurdleRate) > 1) parsedAdvice.suggestedHurdleRate /= 100;
          
          setSageAdvice(parsedAdvice);
      } catch (err) {
          setSageError(err.message);
      } finally {
          setIsSageLoading(false);
      }
  };

  const applySageAdvice = () => {
      if (sageAdvice) {
          setInputs(prev => ({
              ...prev,
              cagrMethod: 'manual',
              dcf10YearCAGR: sageAdvice.suggestedCagr ?? prev.dcf10YearCAGR,
              targetMatureMargin: sageAdvice.suggestedMargin ?? prev.targetMatureMargin,
              manualHurdleRate: sageAdvice.suggestedHurdleRate ?? prev.manualHurdleRate,
              marginCurveType: sageAdvice.suggestedMarginCurve ?? prev.marginCurveType,
              sbcTreatment: sageAdvice.suggestedSbcTreatment ?? prev.sbcTreatment
          }));
      }
  };

  // --- FORMATTING HELPERS ---
  const formatCurrency = (val, decimals = 2) => 
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: decimals, minimumFractionDigits: decimals }).format(val);
  
  const formatPercent = (val) => 
    new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(val);
  
  const handleQuarterChange = (index, field, value) => {
    const newQuarters = [...inputs.quarters];
    newQuarters[index][field] = value;
    setInputs({ ...inputs, quarters: newQuarters });
  };

  const safeFetch = async (endpointName, url) => {
    const response = await fetch(url);
    const data = await response.json();
    if (data && !Array.isArray(data) && data['Error Message']) {
        throw new Error(`[${endpointName}] ${data['Error Message']}`);
    }
    return data;
  };

  const fetchSECData = async () => {
    setIsSimulatingAPI(true);
    setErrorMsg(null);
    setWarningMsg(null);
    
    // Clear out the Sage's previous advice when loading a new ticker
    setSageAdvice(null);
    setSageError(null);
    
    let cumulativeWarnings = [];

    try {
      // SECURITY UPGRADE: Pull keys from secure environment variables first.
      const apiKey = import.meta.env.VITE_FMP_API_KEY || 'XULD0B066FA5rnP723hd5sff6RnM2F2g';
      const rapidApiKey = import.meta.env.VITE_RAPID_API_KEY || 'b9d0e1b8bemshd330a577924245cp1cc981jsn821395fa163b'; 
      
      let rawTicker = inputs.ticker.trim();
      let symbol = rawTicker.includes(':') 
         ? rawTicker.split(':')[1].replace(/[^A-Z]/ig, '').toUpperCase()
         : rawTicker.split(' ')[0].replace(/[^A-Z]/ig, '').toUpperCase();

      if (!symbol) throw new Error("Please enter a valid stock ticker symbol");

      let beta = 1.0;
      let newPrice = inputs.price;
      let marketCap = 0;
      let fetchedSector = null;
      try {
        const [quoteData, profileData] = await Promise.all([
          safeFetch('Quote', `https://financialmodelingprep.com/stable/quote?symbol=${symbol}&apikey=${apiKey}`).catch(() => null),
          safeFetch('Profile', `https://financialmodelingprep.com/stable/profile?symbol=${symbol}&apikey=${apiKey}`).catch(() => null)
        ]);
        if (quoteData && quoteData.length > 0) newPrice = quoteData[0].price;
        if (profileData && profileData.length > 0) {
            marketCap = profileData[0].mktCap || 0;
            fetchedSector = profileData[0].sector || null;
            beta = profileData[0].beta !== undefined ? profileData[0].beta : 1.0;
            if (!quoteData || quoteData.length === 0) newPrice = profileData[0].price;
        }
      } catch (err) {
        cumulativeWarnings.push("Live stock price endpoint restricted.");
      }

      // --- CAPM HURDLE RATE ENGINE ---
      let treasury10y = 0.042; // default 4.2% if fetch fails
      try {
          const treasuryData = await safeFetch('Treasury Rates', `https://financialmodelingprep.com/stable/treasury-rates?apikey=${apiKey}`).catch(() => null);
          if (treasuryData && treasuryData.length > 0 && treasuryData[0].year10 !== undefined) {
              treasury10y = Number(treasuryData[0].year10) / 100;
          }
      } catch (treasuryErr) {
          console.warn("Treasury Rates Fetch failed:", treasuryErr.message);
      }
      let calculatedHurdle = treasury10y + (beta * 0.05);
      calculatedHurdle = Math.max(0.06, Math.min(0.15, calculatedHurdle));

      // --- MACROECONOMIC DATA FETCH ---
      let dynamicMacroFallback = 0.03;
      try {
          const gdpData = await safeFetch('GDP Indicator', `https://financialmodelingprep.com/stable/economic-indicators?name=RealGDP&apikey=${apiKey}`).catch(() => null);
          if (gdpData && gdpData.length > 0) {
              const latestGdpValue = Number(gdpData[0].value) / 100;
              dynamicMacroFallback = isNaN(latestGdpValue) ? 0.03 : Math.max(0.01, Math.min(0.06, latestGdpValue));
          }
      } catch (gdpErr) {
          console.warn("GDP Macro Fetch failed:", gdpErr.message);
      }

      let cfData, bsData, isData;
      let isQuarterly = true;
      try {
        [cfData, bsData, isData] = await Promise.all([
          safeFetch('Cash Flow (Q)', `https://financialmodelingprep.com/stable/cash-flow-statement?symbol=${symbol}&period=quarter&limit=4&apikey=${apiKey}`),
          safeFetch('Balance Sheet (Q)', `https://financialmodelingprep.com/stable/balance-sheet-statement?symbol=${symbol}&period=quarter&limit=4&apikey=${apiKey}`),
          safeFetch('Income Statement (Q)', `https://financialmodelingprep.com/stable/income-statement?symbol=${symbol}&period=quarter&limit=4&apikey=${apiKey}`)
        ]);
      } catch (err) {
        isQuarterly = false;
        try {
          [cfData, bsData, isData] = await Promise.all([
            safeFetch('Cash Flow (Annual)', `https://financialmodelingprep.com/stable/cash-flow-statement?symbol=${symbol}&limit=4&apikey=${apiKey}`),
            safeFetch('Balance Sheet (Annual)', `https://financialmodelingprep.com/stable/balance-sheet-statement?symbol=${symbol}&limit=4&apikey=${apiKey}`),
            safeFetch('Income Statement (Annual)', `https://financialmodelingprep.com/stable/income-statement?symbol=${symbol}&limit=4&apikey=${apiKey}`)
          ]);
        } catch (annualErr) {
          throw new Error(`Financial statements completely blocked on your tier. API Error: ${annualErr.message}`);
        }
      }

      if (!cfData.length || !bsData.length || !isData.length) throw new Error("Financial data returned empty.");

      const newQuarters = [];
      for (let i = 3; i >= 0; i--) {
        const idx = Math.min(i, cfData.length - 1); 
        const cf = cfData[idx], bs = bsData[idx], is = isData[idx];
        const year = cf.calendarYear || (cf.date ? cf.date.substring(0, 4) : 'YYYY');
        const period = cf.period || `Q${4 - i}`;

        if (!isQuarterly) {
           newQuarters.push({
            name: `${year} ${i === 0 ? '(Latest)' : '(Avg Q)'}`,
            revenue: Math.round(((is.revenue / 1000000) / 4) * 100) / 100,
            cor: Math.round(((is.costOfRevenue / 1000000) / 4) * 100) / 100,
            cfo: Math.round(((cf.operatingCashFlow / 1000000) / 4) * 100) / 100,
            capex: Math.round(((cf.capitalExpenditure / 1000000) / 4) * 100) / 100,
            dna: Math.round(((cf.depreciationAndAmortization / 1000000) / 4) * 100) / 100,
            sbc: Math.round(((cf.stockBasedCompensation / 1000000) / 4) * 100) / 100,
            debt: Math.round((bs.totalDebt / 1000000) * 100) / 100, 
            cash: Math.round((bs.cashAndShortTermInvestments / 1000000) * 100) / 100,
            shares: Math.round((is.weightedAverageShsOutDil / 1000000) * 100) / 100
          });
        } else {
           newQuarters.push({
            name: `${year} ${period}`,
            revenue: Math.round((is.revenue / 1000000) * 100) / 100,
            cor: Math.round((is.costOfRevenue / 1000000) * 100) / 100,
            cfo: Math.round((cf.operatingCashFlow / 1000000) * 100) / 100,
            capex: Math.round((cf.capitalExpenditure / 1000000) * 100) / 100,
            dna: Math.round((cf.depreciationAndAmortization / 1000000) * 100) / 100,
            sbc: Math.round((cf.stockBasedCompensation / 1000000) * 100) / 100,
            debt: Math.round((bs.totalDebt / 1000000) * 100) / 100,
            cash: Math.round((bs.cashAndShortTermInvestments / 1000000) * 100) / 100,
            shares: Math.round((is.weightedAverageShsOutDil / 1000000) * 100) / 100
          });
        }
      }

      const fetchedMinorityInterest = bsData[0]?.minorityInterest ? Math.round((bsData[0].minorityInterest / 1000000) * 100) / 100 : 0.00;
      const fetchedLeases = ((Number(bsData[0]?.operatingLeaseLiability) || 0) + (Number(bsData[0]?.shortTermOperatingLeaseLiability) || 0)) / 1000000;

      let derivedTaxRate = 0.21;
      try {
          const periodsToSum = isQuarterly ? 4 : 1;
          const ttmIncomeBeforeTax = isData.slice(0, periodsToSum).reduce((sum, q) => sum + (q.incomeBeforeTax || 0), 0);
          const ttmTaxExpense = Math.abs(isData.slice(0, periodsToSum).reduce((sum, q) => sum + (q.incomeTaxExpense || 0), 0));
          derivedTaxRate = ttmIncomeBeforeTax > 0 ? (ttmTaxExpense / ttmIncomeBeforeTax) : 0.21;
          if (derivedTaxRate < 0 || derivedTaxRate > 1) derivedTaxRate = 0.21; 
      } catch (e) {}

      let cfAnnual = [];
      let bsAnnual = [];
      let isAnnual = [];
      try {
        [cfAnnual, bsAnnual, isAnnual] = await Promise.all([
          safeFetch('Cash Flow (Annual)', `https://financialmodelingprep.com/stable/cash-flow-statement?symbol=${symbol}&limit=12&apikey=${apiKey}`),
          safeFetch('Balance Sheet (Annual)', `https://financialmodelingprep.com/stable/balance-sheet-statement?symbol=${symbol}&limit=12&apikey=${apiKey}`),
          safeFetch('Income Statement (Annual)', `https://financialmodelingprep.com/stable/income-statement?symbol=${symbol}&limit=12&apikey=${apiKey}`)
        ]);
      } catch (annualAdvancedErr) {
         console.warn("Advanced Annual Data Fetch Failed:", annualAdvancedErr.message);
      }

      // --- ALGORITHMIC SHARE TREND ENGINE (Buybacks) ---
      let shareEvolutionRate = 0.00;
      try {
          if (isAnnual && isAnnual.length >= 3) {
              const latestAnnualShs = isAnnual[0]?.weightedAverageShsOutDil || 0;
              const pastAnnualShs = isAnnual[2]?.weightedAverageShsOutDil || 0;
              
              if (latestAnnualShs > 0 && pastAnnualShs > 0 && latestAnnualShs < pastAnnualShs) {
                  const shareCagr = Math.pow(latestAnnualShs / pastAnnualShs, 1 / 2) - 1;
                  shareEvolutionRate = isNaN(shareCagr) ? 0.00 : Math.max(-0.10, Math.round(shareCagr * 10000) / 10000);
              } else {
                  shareEvolutionRate = 0.00; // Flat or growing shares default to 0 to prevent accidental dilution penalties
              }
          }
      } catch (shsErr) {}

      let calcGreenwald = inputs.calculatedGreenwald;
      let calcDnaProxy = inputs.calculatedDnaProxy;
      let greenwaldMathObj = null;
      let dnaProxyMathObj = null;
      let autoCapExMethod = 'greenwald';

      try {
        if (isAnnual.length >= 2 && bsAnnual.length >= 1 && cfAnnual.length >= 3) {
          
          let dnaSum = 0;
          const dnaLimit = Math.min(3, cfAnnual.length);
          for (let i = 0; i < dnaLimit; i++) {
              dnaSum += Math.abs(cfAnnual[i].depreciationAndAmortization || 0);
          }
          calcDnaProxy = (dnaSum / dnaLimit) / 1000000;
          dnaProxyMathObj = { periods: dnaLimit, totalDna: dnaSum / 1000000, avgDna: calcDnaProxy };

          const revCurrent = isAnnual[0].revenue || 0;
          const revPrior = isAnnual[1].revenue || 0;
          const revGrowth = revCurrent - revPrior;
          const totalCapexCurrent = Math.abs(cfAnnual[0].capitalExpenditure || 0);

          let intensitySum = 0;
          let intensityCount = 0;
          const intensityLimit = Math.min(5, bsAnnual.length, isAnnual.length);
          for (let i = 0; i < intensityLimit; i++) {
              const ppe = bsAnnual[i].propertyPlantEquipmentNet || 0;
              const rev = isAnnual[i].revenue || 1; 
              intensitySum += (ppe / rev);
              intensityCount++;
          }
          const avgCapitalIntensity = intensityCount > 0 ? (intensitySum / intensityCount) : 0;
          const growthCapex = revGrowth * avgCapitalIntensity;
          let estimatedMaintCapex = totalCapexCurrent - growthCapex;

          greenwaldMathObj = {
              revGrowth: revGrowth / 1000000,
              avgCapitalIntensity: avgCapitalIntensity,
              growthCapex: growthCapex / 1000000,
              totalCapex: totalCapexCurrent / 1000000,
              hitGuardrail: false,
              guardrailReason: ''
          };

          if (revGrowth < 0) {
              greenwaldMathObj.hitGuardrail = true;
              greenwaldMathObj.guardrailReason = 'Negative YoY revenue growth detected. Reverting to a 3-Year Average of Total CapEx to prevent skewed logic.';
          } else if (estimatedMaintCapex > totalCapexCurrent) {
              greenwaldMathObj.hitGuardrail = true;
              greenwaldMathObj.guardrailReason = 'Estimated Maint. CapEx mathematically exceeded Total CapEx. Reverting to a 3-Year Average of Total CapEx.';
          } else if (estimatedMaintCapex < 0) {
              greenwaldMathObj.hitGuardrail = true;
              greenwaldMathObj.guardrailReason = 'Calculated Maint. CapEx was negative. Reverting to a 3-Year Average of Total CapEx.';
          }

          if (greenwaldMathObj.hitGuardrail) {
              let capexSum = 0;
              const capexLimit = Math.min(3, cfAnnual.length);
              for (let i = 0; i < capexLimit; i++) {
                  capexSum += Math.abs(cfAnnual[i].capitalExpenditure || 0);
              }
              estimatedMaintCapex = capexSum / capexLimit; 
          }
          calcGreenwald = estimatedMaintCapex / 1000000;

          // Enhanced CapEx Heuristics for Asset-Light Platforms
          const annualRevForIntensity = isAnnual[0]?.revenue || 1;
          const annualPPEForIntensity = bsAnnual[0]?.propertyPlantEquipmentNet || 0;
          const currentCapitalIntensity = annualPPEForIntensity / annualRevForIntensity;

          const periodsToSumSBC = isQuarterly ? 4 : 1;
          const ttmSBCForHeuristic = cfData.slice(0, periodsToSumSBC).reduce((sum, q) => sum + (q.stockBasedCompensation || 0), 0);
          const ttmRevForHeuristic = isData.slice(0, periodsToSumSBC).reduce((sum, q) => sum + (q.revenue || 0), 0);
          const sbcRatio = ttmRevForHeuristic > 0 ? (ttmSBCForHeuristic / ttmRevForHeuristic) : 0;

          autoCapExMethod = (
              currentCapitalIntensity < 0.12 ||
              fetchedSector === 'Financial Services' ||
              fetchedSector === 'Technology' ||
              fetchedSector === 'Communication Services' ||
              sbcRatio > 0.05
          ) ? 'dna_proxy' : 'greenwald';
        }
      } catch (advancedErr) {}

      // ==========================================
      // NEW QUANTITATIVE 5-STEP GROWTH MODEL (DUAL-TRACK)
      // ==========================================
      let fiveStepBuild = {
          hist1Y: null, hist3Y: null, hist5Y: null, hist10Y: null,
          isCyclical: false,
          track: 'A', // A = Mature, B = Startup
          avgRoic: 0, avgReinvestmentRate: 0, 
          salesToCapital: 0, reinvToIC: 0,
          fundamentalGrowth: 0,
          guidanceAnchor: null, guidanceSource: '',
          synthesizedCagr: dynamicMacroFallback,
          warning: ''
      };

      try {
          // STEP 1: HISTORICAL BASELINE
          const calcHistCagr = (years) => {
              if (!isAnnual || isAnnual.length <= years) return null;
              const endRev = isAnnual[0]?.revenue || 0;
              const startRev = isAnnual[years]?.revenue || 0;
              if (endRev > 0 && startRev > 0) return Math.pow(endRev / startRev, 1 / years) - 1;
              return null;
          };
          fiveStepBuild.hist1Y = calcHistCagr(1);
          fiveStepBuild.hist3Y = calcHistCagr(3);
          fiveStepBuild.hist5Y = calcHistCagr(5);
          fiveStepBuild.hist10Y = calcHistCagr(10);

          // STEP 2 & 3: FUNDAMENTAL GROWTH & CYCLICALITY (DUAL-TRACK LOGIC)
          const cyclicalSectors = ['Energy', 'Basic Materials', 'Industrials', 'Consumer Cyclical', 'Technology Hardware'];
          fiveStepBuild.isCyclical = cyclicalSectors.includes(fetchedSector || '');

          const periodsToAnalyze = fiveStepBuild.isCyclical ? Math.min(5, isData.length, bsData.length, cfData.length) : (isQuarterly ? 4 : 1);
          
          let totalNopat = 0;
          let totalReinvestment = 0;
          let totalIC = 0;
          let totalRev = 0;
          let validPeriods = 0;

          // Process the designated periods (TTM vs 5-Year Cycle)
          for (let i = 0; i < periodsToAnalyze; i++) {
              const qIs = isData[i] || {};
              const qBs = bsData[i] || {};
              const qCf = cfData[i] || {};

              const opInc = qIs.operatingIncome || 0;
              const incTax = qIs.incomeBeforeTax > 0 ? (qIs.incomeTaxExpense || 0) / qIs.incomeBeforeTax : 0.21;
              const safeTax = Math.min(Math.max(incTax, 0), 1);
              const nopat = opInc * (1 - safeTax);
              const rev = qIs.revenue || 0;

              const capExAbs = Math.abs(qCf.capitalExpenditure || 0);
              const dna = qCf.depreciationAndAmortization || 0;
              const changeWC = -(qCf.changeInWorkingCapital || 0);
              // For startups, CapEx + WC investment is cash burned for growth
              const reinvestment = capExAbs - dna + changeWC;

              const debt = qBs.totalDebt || 0;
              const equity = qBs.totalStockholdersEquity || 0;
              const cash = qBs.cashAndShortTermInvestments || 0;
              const ic = debt + equity - cash;

              if (ic > 0) {
                  totalNopat += nopat;
                  totalReinvestment += reinvestment;
                  totalIC += ic;
                  totalRev += rev;
                  validPeriods++;
              }
          }

          if (validPeriods > 0) {
              const avgNopat = totalNopat / validPeriods;
              const avgReinv = totalReinvestment / validPeriods;
              const avgIC = totalIC / validPeriods;
              const avgRev = totalRev / validPeriods;

              if (avgNopat > 0) {
                  // Track A: Mature Company
                  fiveStepBuild.track = 'A';
                  let rawRoic = avgIC > 0 ? avgNopat / avgIC : 0;
                  let rawReinvRate = avgNopat > 0 ? avgReinv / avgNopat : 0;

                  // Mean Reversion for Cyclicals
                  if (fiveStepBuild.isCyclical && rawRoic > 0.15) {
                      rawRoic = 0.15 + ((rawRoic - 0.15) * 0.5); // Taper excess ROIC down toward 15% mean
                  }

                  fiveStepBuild.avgRoic = rawRoic;
                  fiveStepBuild.avgReinvestmentRate = rawReinvRate;
                  fiveStepBuild.fundamentalGrowth = rawRoic * rawReinvRate;
              } else {
                  // Track B: Startup / Unprofitable Company
                  fiveStepBuild.track = 'B';
                  let salesToCapital = avgIC > 0 ? avgRev / avgIC : 0;
                  let reinvToIC = avgIC > 0 ? avgReinv / avgIC : 0;
                  
                  fiveStepBuild.salesToCapital = salesToCapital;
                  fiveStepBuild.reinvToIC = reinvToIC;
                  // ΔRev = Reinv * SalesToCapital => Growth% = ΔRev/Rev = (Reinv * Rev/IC) / Rev = Reinv / IC
                  fiveStepBuild.fundamentalGrowth = reinvToIC;
              }
          }

          // STEP 4: ANCHOR WITH MANAGEMENT GUIDANCE
          let anchorRate = null;
          let anchorSource = '';
          
          try {
              const analystData = await safeFetch('Analyst', `https://financialmodelingprep.com/stable/analyst-estimates?symbol=${symbol}&period=annual&limit=4&apikey=${apiKey}`);
              if (Array.isArray(analystData) && analystData.length >= 2) {
                  const sorted = [...analystData].sort((a, b) => new Date(a.date) - new Date(b.date));
                  const future = sorted.filter(est => new Date(est.date) >= new Date());
                  if (future.length >= 2 && future[0].estimatedRevenueAvg > 0 && future[1].estimatedRevenueAvg > 0) {
                      anchorRate = (future[1].estimatedRevenueAvg / future[0].estimatedRevenueAvg) - 1;
                      anchorSource = 'FMP Analyst Consensus';
                  }
              }
          } catch (e) {}

          if (anchorRate === null && rapidApiKey && rapidApiKey !== 'YOUR_RAPIDAPI_KEY_HERE') {
              try {
                  const options = { method: 'GET', headers: { 'x-rapidapi-host': 'apidojo-yahoo-finance-v1.p.rapidapi.com', 'x-rapidapi-key': rapidApiKey } };
                  const yhRes = await fetch(`https://apidojo-yahoo-finance-v1.p.rapidapi.com/stock/v2/get-analysis?symbol=${symbol}&region=US`, options);
                  if (yhRes.ok) {
                      const yhData = JSON.parse(await yhRes.text());
                      const trends = yhData?.quoteSummary?.result?.[0]?.earningsTrend?.trend;
                      const nextYearRev = trends?.find(t => t.period === '+1y')?.revenueEstimate?.growth?.raw;
                      if (typeof nextYearRev === 'number') {
                          anchorRate = nextYearRev;
                          anchorSource = 'Yahoo Finance Consensus';
                      }
                  }
              } catch (e) {}
          }

          if (anchorRate === null && fiveStepBuild.hist3Y !== null) {
              anchorRate = Math.max(0, fiveStepBuild.hist3Y);
              anchorSource = '3-Year Historical Fallback';
          }

          fiveStepBuild.guidanceAnchor = anchorRate;
          fiveStepBuild.guidanceSource = anchorSource;

          // STEP 5: SYNTHESIZE 3-STAGE 10-YEAR MODEL
          let simRevenue = 100;
          let safeGuidance = anchorRate || 0.05;
          let safeFund = fiveStepBuild.fundamentalGrowth || 0.05;
          
          // Constrain extremes mathematically before synthesizing
          safeGuidance = Math.max(-0.20, Math.min(fiveStepBuild.track === 'B' ? 0.60 : 0.50, safeGuidance));
          safeFund = Math.max(-0.20, Math.min(fiveStepBuild.track === 'B' ? 0.40 : 0.35, safeFund));
          
          const terminalMacroRate = 0.025; 

          for (let year = 1; year <= 10; year++) {
              let appliedGrowth = 0;
              if (year <= 3) {
                  appliedGrowth = safeGuidance; // Guidance Phase
              } else if (year <= 7) {
                  appliedGrowth = safeFund; // Fundamental Phase
              } else {
                  // Decay Phase
                  const decayStep = (safeFund - terminalMacroRate) / 3;
                  appliedGrowth = safeFund - (decayStep * (year - 7));
              }
              simRevenue *= (1 + appliedGrowth);
          }

          fiveStepBuild.synthesizedCagr = Math.pow(simRevenue / 100, 1/10) - 1;

      } catch (fiveStepErr) {
          fiveStepBuild.warning = `Synthesis failed: ${fiveStepErr.message}`;
      }

      // --- GROSS-MARGIN IMPLIED PROFITABILITY ENGINE ---
      let suggestedMatureMargin = 0.15;
      let marginSource = 'default';

      try {
          const periodsToSum = isQuarterly ? 4 : 1;
          const ttmRevForGM = isData.slice(0, periodsToSum).reduce((sum, q) => sum + (q.revenue || 0), 0);
          const ttmCorForGM = isData.slice(0, periodsToSum).reduce((sum, q) => sum + (q.costOfRevenue || 0), 0);

          if (ttmRevForGM > 0) {
              const grossMargin = (ttmRevForGM - ttmCorForGM) / ttmRevForGM;
              if (grossMargin > 0.60) {
                  suggestedMatureMargin = 0.25;
              } else if (grossMargin > 0.40) {
                  suggestedMatureMargin = 0.18;
              } else {
                  suggestedMatureMargin = 0.10;
              }
              marginSource = 'gross_margin_heuristic';
          }
      } catch (marginErr) {}

      if (cumulativeWarnings.length > 0) setWarningMsg(cumulativeWarnings.join(" | "));

      setInputs(prev => ({
        ...prev,
        price: newPrice,
        quarters: newQuarters,
        ttmShares: Math.round((isData[0].weightedAverageShsOutDil / 1000000) * 100) / 100,
        cagrMethod: '5_step', 
        fiveStepDetails: fiveStepBuild,
        dynamicMacroFallback: dynamicMacroFallback,
        targetMatureMargin: suggestedMatureMargin, 
        manualHurdleRate: Math.round(calculatedHurdle * 10000) / 10000,
        companySector: fetchedSector,
        suggestedMatureMarginSource: marginSource,
        minorityInterest: fetchedMinorityInterest,
        operatingLeases: Math.round(fetchedLeases * 100) / 100,
        shareEvolutionRate: shareEvolutionRate,
        calculatedGreenwald: Math.round(calcGreenwald * 100) / 100,
        calculatedDnaProxy: Math.round(calcDnaProxy * 100) / 100,
        greenwaldDetails: greenwaldMathObj, 
        dnaProxyDetails: dnaProxyMathObj,
        maintenanceCapExMethod: autoCapExMethod
      }));
    } catch (error) {
      console.error(error);
      setErrorMsg(error.message);
    } finally {
      setIsSimulatingAPI(false);
    }
  };

  const isCagrManual = inputs.cagrMethod === 'manual';

  return (
    <div className="min-h-screen bg-gray-50 text-slate-800 p-4 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* HEADER */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Activity className="text-blue-600" /> Intrinsic Value Calculator
            </h1>
            <p className="text-sm text-slate-500 mt-1">Automated Fair Value & DCF Modeling</p>
          </div>
          
          <div className="mt-4 md:mt-0 flex flex-wrap gap-4 items-end">
             <div className="flex flex-col">
                <label className="text-xs text-slate-500 font-semibold uppercase">Ticker</label>
                <input 
                  type="text" 
                  value={inputs.ticker}
                  onChange={(e) => setInputs({...inputs, ticker: e.target.value})}
                  className="border-b-2 border-slate-200 focus:border-blue-500 outline-none text-lg font-bold bg-transparent w-24"
                />
             </div>
             <div className="flex flex-col">
                <label className="text-xs text-slate-500 font-semibold uppercase">Price ($)</label>
                <NumberInput 
                  value={inputs.price}
                  onChange={(val) => setInputs({...inputs, price: val})}
                  className="border-b-2 border-slate-200 focus:border-blue-500 outline-none text-lg font-bold bg-transparent w-24"
                />
             </div>
             <button 
                onClick={fetchSECData}
                disabled={isSimulatingAPI}
                className={`flex items-center gap-2 text-white px-4 py-2 rounded-lg transition-colors text-sm font-medium h-fit ${isSimulatingAPI ? 'bg-slate-400 cursor-not-allowed' : 'bg-slate-900 hover:bg-slate-800'}`}
              >
                {isSimulatingAPI ? 'Fetching...' : <><DownloadCloud size={16} /> Fetch Data</>}
             </button>
          </div>
        </header>

        {errorMsg && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-md flex items-start gap-3">
            <AlertCircle className="text-red-500 mt-0.5" size={18} />
            <div>
              <h3 className="text-sm font-bold text-red-800">API Fetch Failed</h3>
              <p className="text-sm text-red-700 mt-1">{String(errorMsg)}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* LEFT COLUMN: Inputs */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* VALUATION INPUTS (Section B) */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
              <h2 className="text-lg font-bold mb-4 border-b pb-2">Owner's Earnings</h2>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="text-slate-500 border-b">
                    <th className="pb-2 font-medium">Quarter</th>
                    {inputs.quarters.map((q, i) => <th key={i} className="pb-2 font-medium text-right">{q.name}</th>)}
                    <th className="pb-2 font-medium text-right bg-blue-50 px-2 rounded-t">TTM</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {['revenue', 'cor', 'cfo', 'capex', 'dna', 'sbc', 'debt', 'cash', 'shares'].map((metric) => (
                    <tr key={metric} className="hover:bg-gray-50 transition-colors">
                      <td className="py-2 font-medium text-slate-700">
                        {metric === 'revenue' ? 'Total Revenue' :
                         metric === 'cor' ? 'Cost of Revenue' :
                         metric === 'cfo' ? 'Cash from Operations' : 
                         metric === 'capex' ? 'Total CapEx' : 
                         metric === 'dna' ? 'Depreciation & Amort.' :
                         metric === 'sbc' ? 'Stock-Based Comp' :
                         metric === 'debt' ? 'Total Debt (ST + LT)' :
                         metric === 'cash' ? 'Cash & ST Inv' : 'Shares Outstanding'}
                      </td>
                      {inputs.quarters.map((q, i) => (
                        <td key={i} className="py-2 text-right">
                          <NumberInput 
                            value={q[metric]}
                            onChange={(val) => handleQuarterChange(i, metric, val)}
                            className="w-20 text-right bg-transparent border border-transparent hover:border-gray-200 focus:border-blue-500 rounded px-1 outline-none"
                          />
                        </td>
                      ))}
                      <td className="py-2 text-right font-semibold bg-blue-50/50 px-2 text-slate-900">
                        {metric === 'debt' || metric === 'cash' 
                          ? formatCurrency(results.ttm[metric], 2) 
                          : metric === 'shares' 
                            ? <NumberInput 
                                value={inputs.ttmShares} 
                                onChange={(val)=>setInputs({...inputs, ttmShares: val})} 
                                className="w-20 text-right font-bold text-blue-700 bg-transparent outline-none focus:bg-white focus:border focus:border-blue-300 rounded px-1" />
                            : formatCurrency(results.ttm[metric], 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* KEY ASSUMPTIONS */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <h2 className="text-lg font-bold mb-4 border-b pb-2">Key Assumptions</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                
                {/* Transparent CapEx Settings UI */}
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                  <label className="block text-sm font-bold text-slate-800 mb-2">
                    Maintenance CapEx Engine
                    {inputs.maintenanceCapExMethod !== 'greenwald' && <span className="ml-2 text-[9px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-bold tracking-wide">AUTO-SELECTED</span>}
                  </label>
                  <select 
                    value={inputs.maintenanceCapExMethod}
                    onChange={(e) => setInputs({...inputs, maintenanceCapExMethod: e.target.value})}
                    className="w-full p-2 mb-3 border border-slate-300 rounded bg-white text-sm text-slate-700 font-medium cursor-pointer focus:border-blue-500 outline-none"
                  >
                     <option value="greenwald">1. Greenwald (Asset-Heavy)</option>
                     <option value="dna_proxy">2. Smoothed D&A (Asset-Light)</option>
                     <option value="ttm_dna">3. TTM D&A</option>
                  </select>

                  {/* Math Breakdown Box (Greenwald) */}
                  {inputs.maintenanceCapExMethod === 'greenwald' && inputs.greenwaldDetails && (
                    <div className="bg-white p-3 rounded border border-blue-100 text-xs text-slate-600 space-y-1 shadow-sm mt-2">
                      <div className="font-semibold text-slate-800 mb-1 border-b pb-1">Greenwald Math:</div>
                      <div className="flex justify-between"><span>Current CapEx:</span> <span>{formatCurrency(inputs.greenwaldDetails.totalCapex, 2)}</span></div>
                      <div className="flex justify-between"><span>Rev Growth (YoY):</span> <span className={inputs.greenwaldDetails.revGrowth < 0 ? 'text-red-500 font-medium' : ''}>{formatCurrency(inputs.greenwaldDetails.revGrowth, 2)}</span></div>
                      <div className="flex justify-between"><span>5Y Avg Cap Int:</span> <span>{(inputs.greenwaldDetails.avgCapitalIntensity * 100).toFixed(2)}%</span></div>
                      <div className="flex justify-between font-bold text-blue-700 pt-1 border-t mt-1"><span>Target M. CapEx:</span> <span>{formatCurrency(inputs.calculatedGreenwald, 2)}</span></div>
                      {inputs.greenwaldDetails.hitGuardrail && (
                        <div className="mt-2 text-yellow-700 bg-yellow-50 p-2 rounded border border-yellow-200 font-medium">
                          <AlertCircle size={14} className="inline mr-1 mb-0.5" />
                          {inputs.greenwaldDetails.guardrailReason}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Math Breakdown Box (D&A Proxy) */}
                  {inputs.maintenanceCapExMethod === 'dna_proxy' && inputs.dnaProxyDetails && (
                    <div className="bg-white p-3 rounded border border-blue-100 text-xs text-slate-600 space-y-1 shadow-sm mt-2">
                      <div className="font-semibold text-slate-800 mb-1 border-b pb-1">Smoothed D&A Math:</div>
                      <div className="flex justify-between"><span>Sum of D&A (Last {inputs.dnaProxyDetails.periods}Y):</span> <span>{formatCurrency(inputs.dnaProxyDetails.totalDna, 2)}</span></div>
                      <div className="flex justify-between font-bold text-blue-700 pt-1 border-t mt-1"><span>Target M. CapEx:</span> <span>{formatCurrency(inputs.calculatedDnaProxy, 2)}</span></div>
                    </div>
                  )}

                  {/* Math Breakdown Box (TTM D&A) */}
                  {inputs.maintenanceCapExMethod === 'ttm_dna' && (
                    <div className="bg-white p-3 rounded border border-blue-100 text-xs text-slate-600 space-y-1 shadow-sm mt-2">
                      <div className="font-semibold text-slate-800 mb-1 border-b pb-1">TTM D&A Math:</div>
                      <div className="flex justify-between font-bold text-blue-700 pt-1 border-t border-blue-50 mt-1"><span>Target M. CapEx:</span> <span>{formatCurrency(results.ttm.dna, 2)}</span></div>
                    </div>
                  )}
                </div>

                {/* Growth Engine (CAGR) */}
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 relative">
                  <label className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-2">
                    <BarChart3 size={16} className="text-indigo-600"/> Growth Engine (CAGR)
                  </label>
                  
                  {/* Guardrail Toggle */}
                  <label className="absolute top-4 right-4 flex items-center gap-1.5 text-[10px] font-bold text-slate-500 cursor-pointer bg-white px-2 py-1 rounded border border-slate-200 shadow-sm hover:bg-slate-50">
                    <input 
                        type="checkbox" 
                        checked={inputs.enableGuardrail} 
                        onChange={(e) => setInputs({...inputs, enableGuardrail: e.target.checked})}
                        className="w-3 h-3 text-purple-600 rounded border-gray-300"
                    />
                    2x Guardrail
                  </label>

                  <select 
                    value={inputs.cagrMethod}
                    onChange={(e) => setInputs({...inputs, cagrMethod: e.target.value})}
                    className="w-full p-2 mb-3 border border-slate-300 rounded bg-white text-sm text-slate-700 font-medium cursor-pointer focus:border-indigo-500 outline-none mt-2 shadow-sm"
                  >
                     <option value="5_step">Quantitative 5-Step Model</option>
                     <option value="manual">Custom Manual Input</option>
                  </select>

                  {/* Guardrail Warning Banner */}
                  {results.guardrailTripped && (
                    <div className="bg-orange-50 border border-orange-200 p-3 rounded mb-3 text-xs text-orange-800 shadow-sm">
                        <AlertCircle size={14} className="inline mr-1 mb-0.5 text-orange-600" />
                        <strong>Guardrail Active:</strong> Base scenario exceeded 200% of market price. {results.guardrailReason} <br/>
                        <span className="text-orange-600 italic mt-1 block">Uncheck the guardrail toggle above to bypass.</span>
                    </div>
                  )}

                  {/* 5-Step Model Breakdown */}
                  {inputs.cagrMethod === '5_step' && inputs.fiveStepDetails && !inputs.fiveStepDetails.warning && (
                    <div className="bg-white p-3.5 rounded-lg border border-indigo-100 text-xs text-slate-600 shadow-sm mt-2 flex flex-col gap-3">
                      
                      {/* Step 1: Historical Baseline */}
                      <div>
                          <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5">
                              <span className="bg-indigo-100 text-indigo-800 px-1.5 rounded text-[10px]">1</span> Historical Trajectory
                          </div>
                          <div className="grid grid-cols-4 gap-1 text-center bg-slate-50 rounded border border-slate-100 py-1.5">
                              <div><div className="text-[10px] text-slate-400">1Y</div><div className="font-medium text-slate-700">{inputs.fiveStepDetails.hist1Y !== null ? formatPercent(inputs.fiveStepDetails.hist1Y) : 'N/A'}</div></div>
                              <div><div className="text-[10px] text-slate-400">3Y</div><div className="font-medium text-slate-700">{inputs.fiveStepDetails.hist3Y !== null ? formatPercent(inputs.fiveStepDetails.hist3Y) : 'N/A'}</div></div>
                              <div><div className="text-[10px] text-slate-400">5Y</div><div className="font-medium text-slate-700">{inputs.fiveStepDetails.hist5Y !== null ? formatPercent(inputs.fiveStepDetails.hist5Y) : 'N/A'}</div></div>
                              <div><div className="text-[10px] text-slate-400">10Y</div><div className="font-medium text-slate-700">{inputs.fiveStepDetails.hist10Y !== null ? formatPercent(inputs.fiveStepDetails.hist10Y) : 'N/A'}</div></div>
                          </div>
                      </div>

                      {/* Step 2 & 3: Fundamental Growth */}
                      <div className="border-t border-slate-100 pt-2">
                          <div className="font-semibold text-slate-800 mb-1 flex items-center justify-between">
                              <span className="flex items-center gap-1.5"><span className="bg-indigo-100 text-indigo-800 px-1.5 rounded text-[10px]">2&3</span> Fundamental Engine</span>
                              <div className="flex gap-1">
                                  {inputs.fiveStepDetails.isCyclical && <span className="text-[9px] bg-amber-100 text-amber-800 px-1.5 rounded uppercase font-bold tracking-wider">Cycle Adjusted</span>}
                                  <span className={`text-[9px] px-1.5 rounded uppercase font-bold tracking-wider ${inputs.fiveStepDetails.track === 'A' ? 'bg-green-100 text-green-800' : 'bg-purple-100 text-purple-800'}`}>
                                      {inputs.fiveStepDetails.track === 'A' ? 'Track A: Mature' : 'Track B: Startup'}
                                  </span>
                              </div>
                          </div>
                          {inputs.fiveStepDetails.track === 'A' ? (
                              <>
                                  <div className="flex justify-between mt-1"><span>{inputs.fiveStepDetails.isCyclical ? '5Y Avg' : 'TTM'} ROIC:</span> <span>{formatPercent(inputs.fiveStepDetails.avgRoic)}</span></div>
                                  <div className="flex justify-between"><span>{inputs.fiveStepDetails.isCyclical ? '5Y Avg' : 'TTM'} Reinv. Rate:</span> <span>{formatPercent(inputs.fiveStepDetails.avgReinvestmentRate)}</span></div>
                                  <div className="flex justify-between text-indigo-700 font-medium"><span>= Organic Growth:</span> <span>{formatPercent(inputs.fiveStepDetails.fundamentalGrowth)}</span></div>
                              </>
                          ) : (
                              <>
                                  <div className="flex justify-between mt-1"><span>{inputs.fiveStepDetails.isCyclical ? '5Y Avg' : 'TTM'} Sales-to-Capital Ratio:</span> <span>{inputs.fiveStepDetails.salesToCapital.toFixed(2)}x</span></div>
                                  <div className="flex justify-between"><span>Reinvestment / Invested Capital:</span> <span>{formatPercent(inputs.fiveStepDetails.reinvToIC)}</span></div>
                                  <div className="flex justify-between text-indigo-700 font-medium"><span>= Sales Scaling Growth:</span> <span>{formatPercent(inputs.fiveStepDetails.fundamentalGrowth)}</span></div>
                              </>
                          )}
                      </div>

                      {/* Step 4: Guidance Anchor */}
                      <div className="border-t border-slate-100 pt-2">
                          <div className="font-semibold text-slate-800 mb-1 flex items-center justify-between">
                              <span className="flex items-center gap-1.5"><span className="bg-indigo-100 text-indigo-800 px-1.5 rounded text-[10px]">4</span> Near-Term Anchor</span>
                          </div>
                          <div className="flex justify-between">
                              <span className="truncate pr-2">{inputs.fiveStepDetails.guidanceSource || 'No Guidance Found'}:</span> 
                              <span>{inputs.fiveStepDetails.guidanceAnchor !== null ? formatPercent(inputs.fiveStepDetails.guidanceAnchor) : 'N/A'}</span>
                          </div>
                      </div>

                      {/* Step 5: Synthesized Final Rate */}
                      <div className="border-t border-indigo-200 bg-indigo-50/50 -mx-3.5 -mb-3.5 p-3.5 rounded-b-lg flex justify-between items-center">
                          <span className="font-semibold text-slate-800 flex items-center gap-1.5"><span className="bg-indigo-600 text-white px-1.5 rounded text-[10px]">5</span> 10Y Synthesized CAGR:</span> 
                          <span className="font-black text-indigo-700 text-sm">{formatPercent(results.activeCAGR)}</span>
                      </div>

                    </div>
                  )}

                  {/* Manual Override State */}
                  {inputs.cagrMethod === 'manual' && (
                    <div className="bg-white p-3 rounded border border-slate-200 text-xs text-slate-600 space-y-1 shadow-sm mt-2">
                      <div className="font-semibold text-slate-800 mb-1 border-b pb-1">Manual Engine Active:</div>
                      <p className="text-slate-500 leading-normal mb-2">Type your custom forecast directly into the locked metrics row below. The 5-Step Model is currently suspended.</p>
                      <div className="flex justify-between font-bold text-slate-700 pt-1 border-t border-slate-100">
                          <span>Target DCF CAGR:</span> 
                          <span>{formatPercent(results.activeCAGR)}</span>
                      </div>
                    </div>
                  )}

                </div>

              </div>

              {/* UNIFIED KEY ASSUMPTIONS GRID */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-blue-600 mb-1 truncate">SBC Penalty</label>
                  <select
                    value={inputs.sbcTreatment}
                    onChange={(e) => setInputs({...inputs, sbcTreatment: e.target.value})}
                    className="w-full p-2 border border-blue-300 rounded bg-white font-bold text-blue-800 outline-none focus:border-blue-500 shadow-sm text-center text-xs"
                  >
                    <option value="cash_flow_deduction">CF Deduct</option>
                    <option value="share_dilution">Dilution</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1 truncate">Maint. CapEx Est.</label>
                  <div className="w-full p-2 border border-blue-200 rounded bg-blue-50 font-bold text-blue-800 shadow-inner flex items-center justify-center">
                      {formatCurrency(
                          inputs.maintenanceCapExMethod === 'greenwald' 
                              ? inputs.calculatedGreenwald 
                              : inputs.maintenanceCapExMethod === 'dna_proxy' 
                                  ? inputs.calculatedDnaProxy 
                                  : results.ttm.dna,
                          2
                      )}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-blue-600 mb-1 truncate">CAPM Hurdle Rate (%)</label>
                  <PercentInput 
                    value={inputs.manualHurdleRate} 
                    onChange={(val) => setInputs({...inputs, manualHurdleRate: val})} 
                    className="w-full p-2 border border-blue-300 rounded bg-white font-bold text-blue-800 outline-none focus:border-blue-500 shadow-sm text-center" 
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1 truncate">DCF 10Y CAGR (%)</label>
                  {inputs.cagrMethod === 'manual' ? (
                      <PercentInput 
                        value={inputs.dcf10YearCAGR} 
                        onChange={(val) => setInputs({...inputs, dcf10YearCAGR: val})} 
                        className="w-full p-2 border border-blue-300 rounded bg-white font-bold text-blue-800 outline-none focus:border-blue-500 shadow-sm text-center" 
                      />
                  ) : (
                      <div className="w-full p-2 border border-indigo-200 rounded bg-indigo-50 font-bold text-indigo-800 shadow-inner text-center cursor-not-allowed">
                          {formatPercent(results.activeCAGR)}
                      </div>
                  )}
                </div>
                <div>
                  <label className="flex flex-wrap gap-x-1 text-[11px] font-bold text-blue-600 mb-1 leading-tight">
                    <span>Target Margin (Yr 10)</span>
                    {results.noGrowth.adjustedOwnerEarnings > 0 && results.ttm.revenue > 0 && (
                      <span className="text-slate-400 font-medium tracking-tight whitespace-nowrap">
                        (TTM: {formatPercent(results.noGrowth.adjustedOwnerEarnings / results.ttm.revenue)})
                      </span>
                    )}
                  </label>
                  <PercentInput 
                    value={inputs.targetMatureMargin} 
                    onChange={(val) => setInputs({...inputs, targetMatureMargin: val})}
                    className="w-full p-2 border border-blue-300 rounded bg-white font-bold text-blue-800 outline-none focus:border-blue-500 shadow-sm text-center"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-blue-600 mb-1 truncate">Margin Curve</label>
                  <select 
                      value={inputs.marginCurveType}
                      onChange={(e) => setInputs({...inputs, marginCurveType: e.target.value})}
                      className="w-full p-2 border border-blue-300 rounded bg-white font-bold text-blue-800 outline-none focus:border-blue-500 shadow-sm text-center text-xs"
                  >
                      <option value="linear">Linear</option>
                      <option value="s_curve">S-Curve (Logistic)</option>
                  </select>
                </div>
                <div className="relative group cursor-help">
                  <label className="block text-[11px] text-slate-500 mb-1 truncate border-b border-dashed border-slate-400 w-max">Terminal Growth (%)</label>
                  <div className="absolute opacity-0 group-hover:opacity-100 bg-slate-800 text-white text-[10px] p-2 rounded -top-8 left-0 whitespace-nowrap pointer-events-none transition-opacity z-10">
                    Math: (1 + g) / (r - g)
                  </div>
                  <PercentInput 
                    value={inputs.dcfLTGrowthRate} 
                    onChange={(val) => setInputs({...inputs, dcfLTGrowthRate: val})} 
                    className="w-full p-2 border rounded bg-white font-semibold text-slate-700 outline-none focus:border-blue-500 text-center" 
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-blue-600 mb-1 truncate">Share Trend (%/Yr)</label>
                  <PercentInput 
                    value={inputs.sbcTreatment === 'cash_flow_deduction' ? '' : inputs.shareEvolutionRate} 
                    placeholder={inputs.sbcTreatment === 'cash_flow_deduction' ? '0% (Auto)' : ''}
                    onChange={(val) => setInputs({...inputs, shareEvolutionRate: val})} 
                    className={`w-full p-2 border ${inputs.sbcTreatment === 'cash_flow_deduction' ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed' : 'border-blue-300 bg-white text-blue-800'} rounded font-bold outline-none focus:border-blue-500 shadow-sm text-center`} 
                  />
                </div>
              </div>

              {/* Target Margin Baseline Recommendation */}
              <div className="mt-4 text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-100 flex items-center gap-2">
                  <Target size={14} className="text-blue-500" />
                  <span><strong>Suggested Baseline Margin:</strong> {
                      inputs.suggestedMatureMarginSource === 'gross_margin_heuristic'
                          ? 'Gross Margin Implied Profitability'
                          : inputs.suggestedMatureMarginSource === 'nopat' 
                              ? 'Operating Margin × (1 - Tax Rate)' 
                              : inputs.suggestedMatureMarginSource === 'sector' 
                                  ? `${inputs.companySector} Sector Mature Average` 
                                  : 'Generic Corporate Mature Average'
                  } ({formatPercent(inputs.targetMatureMargin)})</span>
              </div>

              {/* EV BRIDGE & INSTITUTIONAL SETTINGS */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 pt-4 border-t border-slate-100">
                <div>
                  <label className="block text-xs text-slate-500 mb-1 truncate">Operating Leases ($)</label>
                  <NumberInput 
                    value={inputs.operatingLeases} 
                    onChange={(val) => setInputs({...inputs, operatingLeases: val})} 
                    className="w-full p-2 border rounded bg-slate-50 font-semibold text-slate-700 focus:border-blue-500 outline-none text-center" 
                  />
                  <p className="text-[9px] text-slate-400 mt-1 leading-tight">Locate 'Operating Lease Liabilities' in the company's latest 10-K/Q filing notes and input manually to guarantee data accuracy.</p>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1 truncate">Minority Interest ($)</label>
                  <NumberInput 
                    value={inputs.minorityInterest} 
                    onChange={(val) => setInputs({...inputs, minorityInterest: val})} 
                    className="w-full p-2 border rounded bg-slate-50 font-semibold text-slate-700 focus:border-blue-500 outline-none text-center" 
                  />
                </div>
                <div className="flex flex-col justify-center">
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                    <input 
                        type="checkbox" 
                        checked={inputs.useMidYearConvention} 
                        onChange={(e) => setInputs({...inputs, useMidYearConvention: e.target.checked})}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    Mid-Year Convention
                  </label>
                  <span className="text-[10px] text-slate-400 mt-1 ml-6">Discounts CFs at mid-period (i - 0.5)</span>
                </div>
                <div className="flex flex-col justify-center">
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                    <input 
                        type="checkbox" 
                        checked={inputs.useThreeStageFade} 
                        onChange={(e) => setInputs({...inputs, useThreeStageFade: e.target.checked})}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    3-Stage Growth Fade
                  </label>
                  <span className="text-[10px] text-slate-400 mt-1 ml-6">Linearly fades growth in Yrs {inputs.useThreeStageFade ? '11-15' : '6-10'}</span>
                </div>
              </div>
            </div>

            {/* DCF SCENARIO ENGINE */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <h2 className="text-lg font-bold mb-4 border-b pb-2 flex items-center gap-2">
                <Target size={18} className="text-purple-600"/> Actuarial Scenario Engine
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Bear */}
                <div className="p-4 rounded-lg border border-red-100 bg-red-50/30">
                   <h3 className="font-bold text-red-800 mb-2">Zero-Growth Floor (EPV)</h3>
                   <div className="text-xs space-y-1 mb-3">
                      <div className="flex justify-between"><span>Growth:</span> <span>0.0%</span></div>
                      <div className="flex justify-between"><span>Margin Target:</span> <span>{formatPercent(results.scenarios.bear.margin)}</span></div>
                      <div className="flex justify-between font-bold mt-1 pt-1 border-t border-red-100"><span>Intrinsic Value:</span> <span>{formatCurrency(results.scenarios.bear.value)}</span></div>
                   </div>
                   <div className="flex items-center gap-2 text-sm">
                      <label className="font-semibold text-slate-700">Weight:</label>
                      <NumberInput value={inputs.scenarioWeights.bear} onChange={val => setInputs({...inputs, scenarioWeights: {...inputs.scenarioWeights, bear: val}})} className="w-16 p-1 border rounded text-center outline-none focus:border-red-400"/> %
                   </div>
                </div>
                {/* Base */}
                <div className="p-4 rounded-lg border border-blue-100 bg-blue-50/30">
                   <h3 className="font-bold text-blue-800 mb-2">Base Case</h3>
                   <div className="text-xs space-y-1 mb-3">
                      <div className="flex justify-between"><span>Growth (Primary):</span> <span>{formatPercent(results.scenarios.base.growth)}</span></div>
                      <div className="flex justify-between"><span>Margin Target:</span> <span>{formatPercent(results.scenarios.base.margin)}</span></div>
                      <div className="flex justify-between font-bold mt-1 pt-1 border-t border-blue-100"><span>Intrinsic Value:</span> <span>{formatCurrency(results.scenarios.base.value)}</span></div>
                   </div>
                   <div className="flex items-center gap-2 text-sm">
                      <label className="font-semibold text-slate-700">Weight:</label>
                      <NumberInput value={inputs.scenarioWeights.base} onChange={val => setInputs({...inputs, scenarioWeights: {...inputs.scenarioWeights, base: val}})} className="w-16 p-1 border rounded text-center outline-none focus:border-blue-400"/> %
                   </div>
                </div>
                {/* Bull */}
                <div className="p-4 rounded-lg border border-green-100 bg-green-50/30">
                   <h3 className="font-bold text-green-800 mb-2">High Growth / Bull</h3>
                   <div className="text-xs space-y-1 mb-3">
                      <div className="flex justify-between"><span>Growth (Historical):</span> <span>{formatPercent(results.scenarios.bull.growth)}</span></div>
                      <div className="flex justify-between"><span>Margin Target:</span> <span>{formatPercent(results.scenarios.bull.margin)}</span></div>
                      <div className="flex justify-between font-bold mt-1 pt-1 border-t border-green-100"><span>Intrinsic Value:</span> <span>{formatCurrency(results.scenarios.bull.value)}</span></div>
                   </div>
                   <div className="flex items-center gap-2 text-sm">
                      <label className="font-semibold text-slate-700">Weight:</label>
                      <NumberInput value={inputs.scenarioWeights.bull} onChange={val => setInputs({...inputs, scenarioWeights: {...inputs.scenarioWeights, bull: val}})} className="w-16 p-1 border rounded text-center outline-none focus:border-green-400"/> %
                   </div>
                </div>
              </div>
            </div>

             {/* DCF TABLE (Section G) */}
             <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
              <h2 className="text-lg font-bold mb-4 border-b pb-2 flex justify-between items-end min-w-max">
                <span>Section G: {inputs.useThreeStageFade ? 'Three Stage' : 'Two Stage'} DCF Projections (Base Scenario)</span>
                <div className="flex flex-col items-end">
                    <span className="text-sm font-normal text-slate-500">Starting CF: <strong className="text-slate-700">{formatCurrency(results.noGrowth.adjustedOwnerEarnings, 2)}</strong></span>
                    {results.noGrowth.adjustedOwnerEarnings > 0 && results.ttm.revenue > 0 && (
                        <span className="text-xs text-slate-400 font-medium">TTM Margin: {formatPercent(results.noGrowth.adjustedOwnerEarnings / results.ttm.revenue)}</span>
                    )}
                </div>
              </h2>

              {/* SMART WARNING BANNER FOR ZERO/NEGATIVE BASE CASH FLOWS */}
              {results.dcf.isPathToProfitability && (
                  <div className="mb-4 bg-purple-50 p-4 rounded-lg border border-purple-200 text-purple-900 text-sm shadow-sm space-y-2 min-w-max">
                      <div className="flex gap-3">
                          <TrendingUp size={18} className="shrink-0 mt-0.5 text-purple-600" />
                          <p><strong>Path to Profitability Engine Activated:</strong> Because starting Owner's Earnings are negative, the standard DCF would just project larger losses. Instead, we are forecasting <strong>Revenue Growth</strong> and scaling the profit margin to your mature target by Year 10.</p>
                      </div>
                  </div>
              )}

              <table className="w-full text-sm text-center">
                <thead>
                  <tr className="text-slate-500 border-b">
                    <th className="pb-2 font-medium text-left min-w-[120px]">Firm Metric</th>
                    {Array.from({length: results.projectionYears}, (_, i) => i + 1).map(y => (
                        <th key={y} className="pb-2 font-medium text-center min-w-[80px]">Year {y}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {/* EXPLICIT FIX: Unlocked Revenue and Margin rows for ALL companies to visualize the curve */}
                  <tr className="text-xs text-slate-400 bg-slate-50/50">
                    <td className="py-2 text-left font-medium text-slate-500 pl-2">Revenue Forecast</td>
                    {results.dcf.revenueProjections.map((rev, i) => (
                      <td key={i} className="py-2">{formatCurrency(rev, 0)}</td>
                    ))}
                  </tr>
                  <tr className="text-xs text-slate-400 border-b border-slate-100">
                    <td className="py-2 text-left font-medium text-slate-500 pl-2">FCF Margin %</td>
                    {results.dcf.marginProjections.map((marg, i) => (
                      <td key={i} className={`py-2 ${marg < 0 ? 'text-red-400' : 'text-green-500'}`}>{formatPercent(marg)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 text-left font-bold text-slate-700 pl-2">Owner's Earnings</td>
                    {results.dcf.projections.map((cf, i) => (
                      <td key={i} className={`py-3 font-medium text-center ${cf < 0 ? 'text-red-600' : 'text-slate-700'}`}>{formatCurrency(cf, 0)}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-4 border-t border-gray-100 text-sm items-center bg-slate-50 p-4 rounded-lg">
                <div className="flex flex-col items-center justify-center p-2">
                    <span className="text-slate-500 font-medium mb-1">Firm Terminal Value</span>
                    <span className="font-bold text-lg text-slate-800">{formatCurrency(results.dcf.terminalFirmValue, 2)}</span>
                </div>
                
                {/* IMPLIED TERMINAL MULTIPLE SANITY CHECK */}
                <div className={`flex flex-col items-center justify-center p-2 rounded border ${results.dcf.impliedMultiple > 25 ? 'bg-red-50/50 border-red-200' : 'border-slate-200 bg-white'}`}>
                    <span className={`font-medium mb-1 ${results.dcf.impliedMultiple > 25 ? 'text-red-600' : 'text-slate-500'}`}>
                        Implied Exit Multiple
                        {results.dcf.impliedMultiple > 25 && <AlertCircle size={12} className="inline ml-1 mb-0.5 text-red-500"/>}
                    </span>
                    <span className={`font-bold text-lg ${results.dcf.impliedMultiple > 25 ? 'text-red-700' : 'text-slate-800'}`}>
                        {results.dcf.impliedMultiple.toFixed(1)}x
                    </span>
                </div>

                <div className="flex flex-col items-center justify-center p-2">
                    <span className="text-slate-500 font-medium mb-1">Proj. Shares (Yr {results.projectionYears})</span>
                    <span className="font-bold text-lg text-slate-800">{formatCurrency(results.dcf.projectedSharesFinal, 2).replace('$','')}</span>
                </div>
                
                <div className="flex flex-col items-center justify-center p-2 bg-blue-50 border border-blue-100 rounded-lg">
                    <span className="text-blue-600 font-bold mb-1">Base Per-Share Value</span>
                    <span className="font-black text-xl text-blue-700">{formatCurrency(results.dcf.value, 2)}</span>
                </div>
              </div>
            </div>
            
          </div>

          {/* RIGHT COLUMN: Results & Valuations */}
          <div className="space-y-6">
            
            {/* PROBABILITY-WEIGHTED VALUATION DASHBOARD */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-xl shadow-lg text-white">
              
              <h2 className="text-lg font-medium text-slate-300 mb-2 flex items-center gap-2">
                 <DollarSign size={18}/> Fair Value Estimate
              </h2>
              <div className="text-5xl font-black text-yellow-400 mb-6">
                {formatCurrency(results.scenarios.weightedValue, 2)}
              </div>

              <h2 className="text-lg font-medium text-slate-300 mb-4 flex items-center gap-2 border-t border-slate-700 pt-6">
                 <Table size={18}/> DCF Sensitivity Matrix
              </h2>

              {results.matrix.isFloored && (
                  <div className="mb-4 bg-red-500/10 border border-red-500/20 rounded p-3 text-red-300 text-xs flex items-start gap-2 shadow-inner">
                      <AlertCircle size={16} className="shrink-0 text-red-400" />
                      <p><strong>Matrix Floored:</strong> All sensitivity scenarios generated a negative intrinsic value (floored to $0.00). The company's debt load mathematically exceeds its projected enterprise value across all standard variances.</p>
                  </div>
              )}
              
              <div className="overflow-x-auto">
                <table className="w-full text-center text-sm mb-4">
                  <thead>
                    <tr>
                      <th className="font-medium text-slate-400 pb-3 border-b border-slate-700 text-left whitespace-nowrap pr-2">Disc. Rate \ CAGR</th>
                      {results.matrix.growths.map((g, i) => <th key={i} className="font-medium text-slate-300 pb-3 border-b border-slate-700">{formatPercent(g)}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {results.matrix.rates.map((r, rIdx) => (
                      <tr key={rIdx}>
                        <td className="py-3 text-slate-400 font-medium border-b border-slate-700/50 text-left whitespace-nowrap">{formatPercent(r)}</td>
                        {results.matrix.growths.map((g, gIdx) => (
                           <td key={gIdx} className={`py-3 border-b border-slate-700/50 font-bold ${rIdx === 1 && gIdx === 1 ? 'bg-blue-600 text-white rounded shadow-inner' : 'text-slate-200'}`}>
                              {results.matrix.data[rIdx][gIdx] === 0 ? "$0.00" : formatCurrency(results.matrix.data[rIdx][gIdx], 2)}
                           </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-slate-400 mb-2 leading-relaxed">
                * The matrix highlights how the <strong className="text-slate-200">Base Scenario DCF</strong> dynamically shifts based on a <strong className="text-slate-200">±2% variance</strong> in the growth rate (columns) and a <strong className="text-slate-200">±1% variance</strong> in your required discount rate (rows).
              </p>
            </div>

            {/* THE VALUE INVESTING SAGE (GEMINI AI) */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-indigo-100">
              <h2 className="text-lg font-bold mb-4 border-b pb-2 flex items-center justify-between text-indigo-900">
                <div className="flex items-center gap-2"><Brain size={18} className="text-indigo-600"/> Advice from the Sage</div>
              </h2>
              
              {!sageAdvice && !isSageLoading && (
                <div className="text-center py-6">
                  <p className="text-sm text-slate-500 mb-4">Consult the elite reasoning core for a deeply conservative, qualitative evaluation of these metrics.</p>
                  <button 
                    onClick={fetchSageAdvice}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors text-sm font-medium w-full flex justify-center items-center gap-2"
                  >
                    <Brain size={16} /> Consult the Sage
                  </button>
                  {sageError && <p className="text-xs text-red-500 mt-3">{sageError}</p>}
                </div>
              )}

              {isSageLoading && (
                <div className="text-center py-8 text-indigo-500 flex flex-col items-center">
                  <Loader2 className="animate-spin mb-2" size={24} />
                  <p className="text-xs font-semibold uppercase tracking-wider">Analyzing Fundamentals...</p>
                </div>
              )}

              {sageAdvice && !isSageLoading && (
                <div className="space-y-4">
                  <p className="text-sm text-slate-700 leading-relaxed italic border-l-4 border-indigo-300 pl-3">
                    "{sageAdvice.rationale}"
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                    <div>
                      <span className="block text-[10px] text-indigo-500 font-bold uppercase">Suggested CAGR</span>
                      <span className="block text-lg font-black text-indigo-900">{formatPercent(sageAdvice.suggestedCagr)}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-indigo-500 font-bold uppercase">Target Margin</span>
                      <span className="block text-lg font-black text-indigo-900">{formatPercent(sageAdvice.suggestedMargin)}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-indigo-500 font-bold uppercase">Hurdle Rate</span>
                      <span className="block text-lg font-black text-indigo-900">{formatPercent(sageAdvice.suggestedHurdleRate || inputs.manualHurdleRate)}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-indigo-500 font-bold uppercase">Margin Curve</span>
                      <span className="block text-sm mt-1 font-bold text-indigo-900">{sageAdvice.suggestedMarginCurve === 's_curve' ? 'S-Curve (Logistic)' : 'Linear'}</span>
                    </div>
                    <div className="md:col-span-2">
                      <span className="block text-[10px] text-indigo-500 font-bold uppercase">SBC Penalty</span>
                      <span className="block text-sm mt-1 font-bold text-indigo-900">{sageAdvice.suggestedSbcTreatment === 'share_dilution' ? 'Dilution (Shares)' : 'CF Deduct (Cash Flow)'}</span>
                    </div>
                  </div>
                  <button 
                    onClick={applySageAdvice}
                    className="w-full bg-indigo-100 hover:bg-indigo-200 text-indigo-800 border border-indigo-300 px-4 py-2 rounded-lg transition-colors text-sm font-bold"
                  >
                    Apply Advice to Model
                  </button>
                  <button 
                    onClick={fetchSageAdvice}
                    className="w-full text-center text-xs text-slate-400 hover:text-indigo-600 mt-2"
                  >
                    Re-evaluate
                  </button>
                </div>
              )}
            </div>

            {/* INTRINSIC VALUES BREAKDOWN */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <h2 className="text-lg font-bold mb-4 border-b pb-2 flex items-center gap-2">
                <Calculator size={18} className="text-blue-600"/> Valuations & MoS
              </h2>
              
              <div className="space-y-4">
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-semibold text-slate-700">No Growth Model</span>
                    <span className="font-bold text-slate-900">
                      {results.noGrowth.isFloored ? "$0.00 (Floored)" : formatCurrency(results.noGrowth.noGrowthValue, 2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Margin of Safety:</span>
                    <span className={`font-bold ${results.mos.noGrowth > 0 ? 'text-green-600' : 'text-red-500'}`}>
                      {formatPercent(results.mos.noGrowth)}
                    </span>
                  </div>
                  {results.noGrowth.isFloored && (
                    <div className="text-[10px] text-red-500 mt-1 font-semibold">
                      * Floored from {formatCurrency(results.noGrowth.noGrowthValue, 2)} due to limited equity liability.
                    </div>
                  )}
                </div>

                <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-semibold text-slate-700">DCF (Weighted)</span>
                    <span className="font-bold text-slate-900">
                      {formatCurrency(results.scenarios.weightedValue, 2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Margin of Safety:</span>
                    <span className={`font-bold ${results.mos.dcf > 0 ? 'text-green-600' : 'text-red-500'}`}>
                      {formatPercent(results.mos.dcf)}
                    </span>
                  </div>
                </div>
                
                <div className="mt-4 pt-4 border-t border-gray-100">
                   <h3 className="text-sm font-bold text-slate-700 mb-3">Implied Growth Rate</h3>
                   <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                      <div>Market Cap: <span className="font-bold text-slate-900">{formatCurrency(results.implied.marketCap, 2)}</span></div>
                      <div>Implied EV: <span className="font-bold text-slate-900">{formatCurrency(results.implied.impliedEV, 2)}</span></div>
                      <div>Req. Future EV: <span className="font-bold text-slate-900">{formatCurrency(results.implied.futureEV, 2)}</span></div>
                      <div>Terminal Mult: <span className="font-bold text-slate-900">{results.implied.terminalMultiple.toFixed(2)}</span></div>
                   </div>
                   <div className="mt-3 bg-red-50 text-red-700 p-2 rounded flex justify-between items-center text-sm border border-red-100">
                     <span className="font-semibold flex items-center gap-1"><TrendingUp size={14}/> Implied CAGR</span>
                     <span className="font-black">{formatPercent(results.implied.impliedGrowth)}</span>
                   </div>
                </div>

              </div>
            </div>

            {/* NOTES & WARNINGS */}
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 text-xs text-blue-800 space-y-2 leading-relaxed">
              <p className="flex gap-2"><AlertCircle size={14} className="shrink-0 mt-0.5" /> <strong>SBC Treatment:</strong> To prevent a double penalty on cash-heavy companies, ensure you select whether to penalize Stock-Based Compensation directly against operating cash flow, or model it strictly as ongoing Share Dilution.</p>
              <p className="flex gap-2"><AlertCircle size={14} className="shrink-0 mt-0.5" /> <strong>Share Evolution:</strong> Applying a negative Share Trend mimics the compounding mathematical benefits of corporate stock buybacks.</p>
              <p className="flex gap-2"><AlertCircle size={14} className="shrink-0 mt-0.5" /> <strong>Comprehensive EV Bridge:</strong> Net Debt is calculated as Latest Total Debt ({formatCurrency(results.ttm.debt, 2)}) + Operating Leases ({formatCurrency(inputs.operatingLeases, 2)}) + Minority Interest ({formatCurrency(inputs.minorityInterest, 2)}) - Latest Cash ({formatCurrency(results.ttm.cash, 2)}).</p>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}