const http = require('http');
const url = require('url');

// --- DATOS BANCARIOS REALES DE DANIEL ---
const DATOS_BANCARIOS_PLATAFORMA = {
    banco: "Nequi",
    titular: "Daniel Alberto Torres Colorado",
    numeroCuenta: "3106352845"
};

let conductores = [
    { id: 0, nombre: "Carlos Mendoza", placa: "XYZ-12C", moto: "Pulsar 200", disponible: true, saldo: 20000 },
    { id: 1, nombre: "Andrés Rocha", placa: "ABC-34E", moto: "Yamaha NMAX", disponible: true, saldo: 15000 }
];

let viajeActivoRealtime = null; 
let historialCierreDia = { totalViajesRealizados: 0, totalComisionPlataforma: 0 };

const servidor = http.createServer((req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const q = parsedUrl.query;

    // --- 1. RUTA: EL CONDUCTOR REVISA ESTO CADA 3 SEGUNDOS ---
    if (parsedUrl.pathname === '/obtener_viaje_conductor') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ viaje: viajeActivoRealtime }));
        return;
    }

    // --- 2. RUTA: CUANDO EL MOTO TRABAJADOR DA COMPLETADO ---
    if (parsedUrl.pathname === '/finalizar_viaje') {
        viajeActivoRealtime = null;
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end("<script>window.location.href='/?vista=conductor';</script>");
        return;
    }

    // --- 3. RUTA: PROCESAR EL DESPACHO CON CÁLCULO DE KILÓMETROS ---
    if (parsedUrl.pathname === '/despachar_servicio_inteligente') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        
        // --- LÓGICA DE TARIFAS DINÁMICAS POR KILÓMETRO ---
        let kilometros = parseFloat(q.distancia) || 1.0; // Si no ponen nada, toma 1 km por defecto
        let valorFinalViaje = 0;

        if (q.tipo_servicio === "TRANSPORTE") {
            // Pasajero: $3.000 arranque (base) + $1.000 por cada kilómetro recorrido
            valorFinalViaje = 3000 + Math.round(kilometros * 1000);
        } else {
            // Domicilio: $2.500 arranque (base) + $1.000 por cada kilómetro recorrido
            valorFinalViaje = 2500 + Math.round(kilometros * 1000);
        }

        // Evitamos que cobre menos del mínimo del pueblo por un error de digitación
        if (valorFinalViaje < 4000) valorFinalViaje = 4000;

        let tuComision = valorFinalViaje * 0.15;
        let conductorAsignado = conductores.find(c => c.disponible === true && c.saldo >= tuComision);

        if (!conductorAsignado) {
            res.write("<h3>🚫 No hay mototrabajadores con cupo disponible en este momento.</h3><a href='/'>Regresar</a>");
            return res.end();
        }

        conductorAsignado.saldo -= tuComision;
        historialCierreDia.totalViajesRealizados += 1;
        historialCierreDia.totalComisionPlataforma += tuComision;

        viajeActivoRealtime = {
            cliente: q.pasajero,
            tipo: q.tipo_servicio,
            origen: q.origen,
            destino: q.destino,
            distancia: kilometros,
            valor: valorFinalViaje,
            conductor: conductorAsignado.nombre
        };

        res.write("<html><body style='font-family:sans-serif; text-align:center; padding-top:50px; background:#fcf8f2;'>");
        res.write("<div style='max-width:500px; margin:0 auto; background:white; padding:30px; border-radius:12px; border:1px solid #ebdccb;'>");
        res.write("<h2 style='color:#4caf50;'>🏁 ¡Servicio Despachado con Tarifa Km!</h2>");
        res.write("<p>Asignado a: <strong>" + conductorAsignado.nombre + "</strong></p>");
        res.write("<p>Distancia registrada: <strong>" + kilometros + " KM</strong></p>");
        res.write("<p style='font-size: 20px;'>Valor Total a Cobrar: <strong>$" + valorFinalViaje + "</strong></p>");
        res.write("<br><a href='/' style='display:inline-block; background:#d85c27; color:white; padding:10px 20px; text-decoration:none; border-radius:6px; font-weight:bold;'>Ir a la central</a>");
        res.write("</div></body></html>");
        return res.end();
    }

    // --- 4. INTERFAZ GRÁFICA CENTRAL ---
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.write("<!DOCTYPE html><html><head><title>Moto Dulce</title>");
    res.write("<style>");
    res.write("body { font-family: 'Segoe UI', sans-serif; background-color: #fcf8f2; margin: 0; padding: 20px; color: #1e293b; }");
    res.write(".nav-bar { background: #2e1f15; padding: 12px; text-align: center; border-radius: 8px; margin-bottom: 20px; }");
    res.write(".nav-bar a { color: #fff; text-decoration: none; margin: 0 15px; font-weight: bold; }");
    res.write(".container { max-width: 1100px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }");
    res.write(".card { background: white; padding: 20px; border-radius: 12px; box-shadow: 0 4px 10px rgba(0,0,0,0.02); border: 1px solid #ebdccb; box-sizing: border-box; }");
    res.write("h2 { color: #d85c27; margin-top:0; } label { font-weight:bold; color:#475569; display:block; margin-top:10px; } input, select, .btn { width: 100%; padding: 12px; margin: 5px 0 15px 0; border-radius: 6px; box-sizing: border-box; border: 1px solid #ccc; font-size:15px; }");
    res.write(".btn { background: #d85c27; color:white; border:none; font-weight:bold; cursor:pointer; margin-top:10px; text-decoration:none; display:block; text-align:center; }");
    res.write(".btn-maps { background: #4285F4; color:white; border:none; font-weight:bold; padding:12px; border-radius:6px; display:block; text-align:center; text-decoration:none; margin-top:15px; font-size:16px; }");
    res.write("</style></head><body>");

    res.write("<div class='nav-bar'>");
    res.write("<a href='/?vista=admin'>🎛️ CENTRAL DE DESPACHO</a>");
    res.write("<a href='/?vista=conductor' style='color: #ffb74d;'>🏍️ PANEL CONDUCTORES</a>");
    res.write("</div>");

    res.write("<div class='container'>");

    if (q.vista !== 'conductor') {
        // --- CENTRAL DE DESPACHO (VISTA ADMIN) ---
        res.write("<div><div class='card'><h2>🗺️ Crear Servicio Nuevo</h2>");
        res.write("<form action='/despachar_servicio_inteligente' method='GET'>");
        res.write("<label>🛠️ Tipo de Servicio:</label>");
        res.write("<select name='tipo_servicio'><option value='TRANSPORTE'>🛵 Pasajero (Variable x Km)</option><option value='DOMICILIO'>📦 Domicilio (Variable x Km)</option></select>");
        
        res.write("<label>👤 Nombre del Cliente:</label><input type='text' name='pasajero' required>");
        res.write("<label>📍 Origen (Punto de Recogida):</label><input type='text' name='origen' required>");
        res.write("<label>🏁 Destino:</label><input type='text' name='destino' required>");
        
        // NUEVO CAMPO DE DISTANCIA EN KILÓMETROS
        res.write("<label>📏 Distancia en Kilómetros (Use punto para decimales):</label>");
        res.write("<input type='number' name='distancia' step='0.1' placeholder='Ej. 10.2' required>");
        
        res.write("<button class='btn' type='submit'>⚡ Despachar Ahora</button>");
        res.write("</form></div></div>");

        res.write("<div><div class='card'><h2>📊 Estado de Caja</h2>");
        res.write("<p>💰 Comisión Central: <strong>$" + historialCierreDia.totalComisionPlataforma + "</strong></p>");
        conductores.forEach(c => { res.write("<p>🏍️ <strong>" + c.nombre + "</strong> - Cupo App: $" + c.saldo + "</p>"); });
        res.write("</div></div>");
    } else {
        // --- PANEL DE CONDUCTORES ---
        res.write("<div>");
        res.write("<div class='card' style='background: #fff9db; border: 1px solid #f59f00; margin-bottom: 20px;'>");
        res.write("  <h3 style='color: #f59f00; margin-top: 0;'>💰 Datos de Recarga</h3>");
        res.write("  <p>Plataforma: " + DATOS_BANCARIOS_PLATAFORMA.banco + " | Cuenta: " + DATOS_BANCARIOS_PLATAFORMA.numeroCuenta + "</p>");
        res.write("</div>");

        res.write("<div class='card'><h2>🏍️ Consola del Conductor</h2>");
        res.write("  <div id='modulo-espera'>📳 Esperando órdenes del sistema...</div>");
        res.write("  <div id='modulo-ruta' style='display:none;'>");
        res.write("     <div style='background:#f0fdf4; padding:15px; border-radius:8px; border:1px solid #bbf7d0;'>");
        res.write("        <h3 style='color:#16a34a; margin-top:0;'>🎯 ¡Nuevo Viaje Asignado!</h3>");
        res.write("        <p><strong>Pasajero:</strong> <span id='lbl-cliente'></span></p>");
        res.write("        <p><strong>De:</strong> <span id='lbl-origen'></span></p>");
        res.write("        <p><strong>Hacia:</strong> <span id='lbl-destino'></span></p>");
        res.write("        <p><strong>Distancia de Ruta:</strong> <span id='lbl-distancia'></span> KM</p>");
        res.write("        <h3 style='color:#d85c27; margin:10px 0;'>Cobrar: $<span id='lbl-valor'></span></h3>");
        
        res.write("        <a id='btn-abrir-maps' href='#' target='_blank' class='btn-maps'>🗺️ ABRIR RUTA EN GOOGLE MAPS</a>");
        res.write("        <br>");
        res.write("        <a href='/finalizar_viaje' class='btn' style='background:#16a34a;'>✅ COMPLETADO / LIBERAR MOTO</a>");
        res.write("     </div>");
        res.write("  </div>");
        res.write("</div></div>");

        res.write("<script>");
        res.write("  setInterval(async () => {");
        res.write("      const res = await fetch('/obtener_viaje_conductor');");
        res.write("      const data = await res.json();");
        res.write("      if(data.viaje) {");
        res.write("          document.getElementById('modulo-espera').style.display = 'none';");
        res.write("          document.getElementById('modulo-ruta').style.display = 'block';");
        res.write("          document.getElementById('lbl-cliente').innerText = data.viaje.cliente;");
        res.write("          document.getElementById('lbl-origen').innerText = data.viaje.origen;");
        res.write("          document.getElementById('lbl-destino').innerText = data.viaje.destino;");
        res.write("          document.getElementById('lbl-distancia').innerText = data.viaje.distancia;");
        res.write("          document.getElementById('lbl-valor').innerText = data.viaje.valor;");
          
        res.write("          const txtOrigen = encodeURIComponent(data.viaje.origen + ', Villeta');");
        res.write("          const txtDestino = encodeURIComponent(data.viaje.destino + ', Villeta');");
        res.write("          document.getElementById('btn-abrir-maps').href = 'https://www.google.com/maps/dir/?api=1&origin=' + txtOrigen + '&destination=' + txtDestino + '&travelmode=motorcycle';");
        res.write("      } else {");
        res.write("          document.getElementById('modulo-espera').style.display = 'block';");
        res.write("          document.getElementById('modulo-ruta').style.display = 'none';");
        res.write("      }");
        res.write("  }, 3000);");
        res.write("</script>");
    }

    res.write("</div></body></html>");
    res.end();
});

servidor.listen(3000, () => {
    console.log("=================================================");
    console.log(" ✅ MOTO DULCE: TARIFAS DE DISTANCIA ACTIVAS");
    console.log("=================================================");
});