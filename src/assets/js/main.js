const cryptoConfig = {
    btc: { name: "Bitcoin", rate: 0.04, color: "#F7931A", bg: "rgba(247,147,26,0.1)" },
    eth: { name: "Ethereum", rate: 0.055, color: "#627EEA", bg: "rgba(98,126,234,0.1)" },
    doge: { name: "Dogecoin", rate: 0.07, color: "#BA9F33", bg: "rgba(186,159,51,0.1)" },
    mana: { name: "Decentraland (MANA)", rate: 0.11, color: "#FF2D55", bg: "rgba(255,45,85,0.1)" }
};

let chartInstancia = null;

function calcularYGraficar() {
    const cryptoKey = document.getElementById('cryptoSelect').value;
    const config = cryptoConfig[cryptoKey];
    
    const inversion = parseFloat(document.getElementById('investment').value);
    if (isNaN(inversion) || inversion <= 0) {
        alert("Por favor, ingresa una cantidad válida.");
        return;
    }

    // Tasa aleatoria de aumento por mes
    // Creamos un rango que es: la tasa base mas/menos un 4% aleatorio
    // Math.random() genera un número entre 0 y 1
    const variacionAleatoria = (Math.random() * 0.08) - 0.04; // Resultado entre -0.04 y +0.04
    const tasaMensual = Math.max(0.01, config.rate + variacionAleatoria); // Evitamos que sea menor al 1%

    const meta = inversion * 3; 

    // Funcion matematica: f(x) = Capital * (1 + tasa)^x - Meta
    function f(x) {
        return inversion * Math.pow(1 + tasaMensual, x) - meta;
    }

    // ALGORITMO DE BISECCIÓN (Buscador de Raíces)
    let a = 0;        
    let b = 60;       // Lmite a 60 meses por si toca una tasa baja y tarda mas
    let tol = 0.1;    
    let maxIter = 25; 
    
    let historialConvergencia = [];
    let c = a;

    for (let i = 0; i < maxIter; i++) {
        c = (a + b) / 2; 
        let yc = f(c);

        historialConvergencia.push({ x: c, y: yc, iteracion: i + 1 });

        if (Math.abs(yc) < tol) break;

        if (f(a) * yc < 0) {
            b = c;
        } else {
            a = c;
        }
    }

    // Actualizar el texto de resultados
    document.getElementById('result').innerHTML = `
        <strong>Predicción de inversiones para ${config.name}</strong><br> 
        Tasa de crecimiento obtenida en este intento: <span style="color: ${config.color};">${(tasaMensual * 100).toFixed(2)}% mensual</span>.<br>
        Para triplicar tus $${inversion.toLocaleString()} (Meta: $${meta.toLocaleString()}), 
        deben transcurrir <span style="color: ${config.color}; font-size: 20px;">${c.toFixed(2)} meses</span>.
    `;

    // GENERAR DATOS PARA LA CURVA
    let datosCurva = [];
    let maxPuntoX = Math.max(...historialConvergencia.map(p => p.x));
    let maxEjeX = Math.ceil(Math.max(c + 5, maxPuntoX)); 

    for (let x = 0; x <= maxEjeX; x += 0.5) {
        datosCurva.push({ x: x, y: f(x) });
    }

    // RENDERIZAR O ACTUALIZAR LA GRAFICA CON CHART.JS
    if (chartInstancia) {
        chartInstancia.destroy(); 
    }

    const ctx = document.getElementById('convergenciaChart').getContext('2d');
    chartInstancia = new Chart(ctx, {
        data: {
            datasets: [
                {
                    type: 'line',
                    label: `Curva con ${(tasaMensual*100).toFixed(1)}% de rendimiento`,
                    data: datosCurva,
                    borderColor: config.color,
                    backgroundColor: config.bg,
                    borderWidth: 3,
                    pointRadius: 0,
                    fill: true,
                    tension: 0.15
                },
                {
                    type: 'scatter',
                    label: 'Pasos del Algoritmo',
                    data: historialConvergencia.map(p => ({ x: p.x, y: p.y })),
                    backgroundColor: '#e74c3c', 
                    borderColor: '#c0392b',
                    pointRadius: 6,
                    pointHoverRadius: 9
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    type: 'linear',
                    position: 'bottom',
                    title: { display: true, text: 'Tiempo Transcurrido (Meses)', font: { weight: 'bold' } }
                },
                y: {
                    title: { display: true, text: 'Distancia al Objetivo ($)', font: { weight: 'bold' } },
                    grid: {
                        color: function(context) {
                            if (context.tick.value === 0) return '#2c3e50'; 
                            return 'rgba(0, 0, 0, 0.05)';
                        },
                        lineWidth: function(context) {
                            return context.tick.value === 0 ? 2.5 : 1;
                        }
                    }
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            if (context.datasetIndex === 1) {
                                let punto = historialConvergencia[context.dataIndex];
                                return `Paso #${punto.iteracion}: Mes ${punto.x.toFixed(2)} -> f(x) = $${punto.y.toFixed(0)}`;
                            }
                            return `Mes: ${context.parsed.x.toFixed(1)}, f(x): $${context.parsed.y.toFixed(0)}`;
                        }
                    }
                }
            }
        }
    });
}

// Inicializar por primera vez con la configuracion por defecto
window.onload = calcularYGraficar;