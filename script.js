// Function to handle form submission
function handleSubmit(event) {
    event.preventDefault(); // Prevent the default form submission

    // Get user inputs
    const refType = parseInt(document.getElementById("refType").value);
    const liquidLinePress = parseFloat(document.getElementById("liquidLinePress").value);
    const liquidLineTemp = parseFloat(document.getElementById("liquidLineTemp").value);
    const vaporLinePress = parseFloat(document.getElementById("vaporLinePress").value);
    const vaporLineTemp = parseFloat(document.getElementById("vaporLineTemp").value);

    // Function to adjust values to PSIA
    function psiaAdj(num) {
        return num + 14.696;
    }

    // Function to adjust values from Rankin to Fahrenheit
    function rankinAdj(num) {
        return num - 459.67;
    }

    // Function to solve saturation pressure from saturation temperature
    function ptEquation(num, id, press, temp) {
        if (id === 1) {
            const A = 29.35754453;
            const B = 3845.193152;
            const C = 7.86103122;
            const D = 0.002190939044;
            const E = 305.8268131;
            const F = 686.1;
            return Math.pow(10, A - B / num - C * Math.log10(num) + D * num + (E * (F - num)) / (F * num) * Math.log10(F - num));
        } else if (id === 2) {
            const X = (1 - (num / temp)) - 0.2086902;
            const e = 2.71828;
            const A = -1.4376;
            const B = -6.8715;
            const C = -0.53623;
            const D = -3.82642;
            const E = -4.06875;
            const F = -1.2333;
            return Math.pow(e, (1 / (num / temp)) * (A + (B * X) + (C * X ** 2) + (D * X ** 3) + (E * X ** 4) + (F * X ** 5))) * press;
        } else if (id === 3) {
            const A = 43.25629;
            const B = -4293.056;
            const C = -13.06883;
            const D = 0.004231114;
            const E = 0.2342564;
            const F = 677;
            return Math.pow(10, A + B / num + C * Math.log10(num) + D * num + E * ((F - num) / num) * Math.log10(F - num));
        } else if (id === 4) {
            const e = 2.71828;
            const A = 57.5859;
            const B = -6522.92;
            const C = -6.58061;
            const D = 0.00000394176;
            return Math.pow(e, A + (B / num) + C * Math.log(num) + D * (num * num));
        } else if (id === 5) {
            const e = 2.71828;
            const A = 43.3622;
            const B = -6020.28;
            const C = -4.39387;
            const D = 0.00000212036;
            return Math.pow(e, A + (B / num) + C * Math.log(num) + D * (num * num));
        } else {
            console.log("RefID not found");
            return 69;
        }
    }

    // Function to return "Over" or "Under" based on comparison of two numbers
    function comparePoints(num1, num2) {
        return num1 < num2 ? "Over" : "Under";
    }

    // Function to find the midpoint between two values
    function midFinder(num1, num2) {
        return (num1 + num2) / 2;
    }

    // Function to calculate the percentage difference of two variables
    function errorFind(num1, num2) {
        return Math.abs((num1 - num2) / num2) * 100;
    }

    // Function to subtract two values for the final result
    function finalSub(num1, num2) {
        return num1 - num2;
    }

    // Function to perform bisection
    function bisection(numL, numR, numSolve, refID, press, temp) {
        while (true) {
            const mid = midFinder(numL, numR);
            const error = errorFind(ptEquation(mid, refID, press, temp), numSolve);
            if (error < 0.000000000001) {
                return mid;
            }
            if (comparePoints(ptEquation(mid, refID, press, temp), numSolve) === "Over") {
                numL = mid;
            } else if (comparePoints(ptEquation(mid, refID, press, temp), numSolve) === "Under") {
                numR = mid;
            }
        }
    }

    // Constants for calculations
    const maxPress = [0, 707.21, 714.5, 588.9, 541.2, 669.95];
    const maxTemp = [0, 204.81, 161.83, 213.9, 161.73, 188.13];

    // Check input validity
    if (refType < 1 || refType > 5) {
        alert("Refrigerant input not found");
        return;
    }
    if (liquidLinePress > maxPress[refType] || vaporLinePress > maxPress[refType]) {
        alert("Gauge reading is above critical pressure");
        return;
    }
    if (liquidLinePress < 0 || vaporLinePress < 0) {
        alert("Charged system pressure cannot be below zero PSIG");
        return;
    }
    if (liquidLineTemp > maxTemp[refType] || vaporLineTemp > maxTemp[refType]) {
        alert("Thermometer reading is above critical temperature");
        return;
    }

    // Adjusting inputs
    const liquidLinePressAdjPSIA = psiaAdj(liquidLinePress);
    const vaporLinePressAdjPSIA = psiaAdj(vaporLinePress);

    // Constants for calculations
    const RLos = [0, 418.3339585682146, 408, 444.7, 407.7, 416];
    const RHis = [0, 664.5086257144121, 621.5, 673.6, 621.4, 647.8];
    const satRLo = RLos[refType];
    const satRHi = RHis[refType];

    // Calculate saturation pressures and temperatures
    const liquidSatR = bisection(satRLo, satRHi, liquidLinePressAdjPSIA, refType, maxPress[refType], satRHi);
    const liquidSatF = rankinAdj(liquidSatR);
    const vaporSatR = bisection(satRLo, satRHi, vaporLinePressAdjPSIA, refType, maxPress[refType], satRHi);
    const vaporSatF = rankinAdj(vaporSatR);

    // Calculate subcooling and superheat
    const subCooling = finalSub(liquidSatF, liquidLineTemp);
    const superHeat = finalSub(vaporLineTemp, vaporSatF);

    // Display results
    let subCoolingMessage = subCooling < 0 ? "Subcooling cannot be below zero" : subCooling.toFixed(10) + " °F";
    let superHeatMessage = superHeat < 0 ? "Superheat cannot be below zero" : superHeat.toFixed(10) + " °F";

    document.getElementById("results").innerHTML = `
        <h2>Results:</h2>
        <p>Subcooling: ${subCoolingMessage}</p>
        <p>Superheat: ${superHeatMessage}</p>
    `;
}

// Add form submit event listener
document.getElementById("calculatorForm").addEventListener("submit", handleSubmit);
