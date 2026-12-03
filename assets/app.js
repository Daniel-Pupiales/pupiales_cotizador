// assets/app.js (Modo 100% estático con localStorage para Vercel)
const STORAGE_KEYS = {
  EQUIPOS: "cotizatech_equipos_v1",
  COTIZACIONES: "cotizatech_cotizaciones_v1",
  SEQ: "cotizatech_seq_v1",
  CARRITO: "cotizatech_carrito",
};

const EQUIPOS_INICIALES = [
  {
    id: 1,
    sku: "COMP-001",
    categoria: "Laptop",
    marca: "Dell",
    modelo: "Latitude 3420 CORE i5",
    precio_unitario: 800.5,
    stock: 15,
  },
  {
    id: 2,
    sku: "LNV-001",
    categoria: "Laptop",
    marca: "Lenovo",
    modelo: "ThinkPad E14 Gen 4 Intel Core i5",
    precio_unitario: 850.0,
    stock: 12,
  },
  {
    id: 3,
    sku: "LNV-002",
    categoria: "Laptop",
    marca: "Lenovo",
    modelo: "Legion 5 Pro AMD Ryzen 7 RTX 3070",
    precio_unitario: 1350.0,
    stock: 6,
  },
  {
    id: 4,
    sku: "LNV-003",
    categoria: "Desktop",
    marca: "Lenovo",
    modelo: "ThinkCentre M75q Tiny Ryzen 5",
    precio_unitario: 520.0,
    stock: 14,
  },
  {
    id: 5,
    sku: "COMP-002",
    categoria: "Laptop",
    marca: "HP",
    modelo: "ProBook 450 G8",
    precio_unitario: 750.0,
    stock: 10,
  },
  {
    id: 6,
    sku: "HP-001",
    categoria: "Laptop",
    marca: "HP",
    modelo: "EliteBook 840 G9 Core i7",
    precio_unitario: 1150.0,
    stock: 8,
  },
  {
    id: 7,
    sku: "PER-001",
    categoria: "Teclado",
    marca: "Logitech",
    modelo: "MX Keys Inalámbrico",
    precio_unitario: 120.0,
    stock: 30,
  },
  {
    id: 8,
    sku: "PER-002",
    categoria: "Mouse",
    marca: "Logitech",
    modelo: "MX Master 3S",
    precio_unitario: 99.99,
    stock: 40,
  },
  {
    id: 9,
    sku: "PER-006",
    categoria: "Teclado Mecánico",
    marca: "ASUS",
    modelo: "ROG Strix Scope NX",
    precio_unitario: 139.99,
    stock: 10,
  },
  {
    id: 10,
    sku: "MON-001",
    categoria: "Monitor",
    marca: "Samsung",
    modelo: "Odyssey G3 24 pulgadas",
    precio_unitario: 220.0,
    stock: 25,
  },
];

function inicializarStorage() {
  if (!localStorage.getItem(STORAGE_KEYS.EQUIPOS)) {
    localStorage.setItem(
      STORAGE_KEYS.EQUIPOS,
      JSON.stringify(EQUIPOS_INICIALES),
    );
  }
  if (!localStorage.getItem(STORAGE_KEYS.COTIZACIONES)) {
    localStorage.setItem(STORAGE_KEYS.COTIZACIONES, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.SEQ)) {
    localStorage.setItem(
      STORAGE_KEYS.SEQ,
      JSON.stringify({ equipo: 11, cotizacion: 1 }),
    );
  }
}

function obtenerEquiposStorage() {
  inicializarStorage();
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.EQUIPOS) || "[]");
}

function guardarEquiposStorage(lista) {
  localStorage.setItem(STORAGE_KEYS.EQUIPOS, JSON.stringify(lista));
}

function obtenerCotizacionesStorage() {
  inicializarStorage();
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.COTIZACIONES) || "[]");
}

function guardarCotizacionesStorage(lista) {
  localStorage.setItem(STORAGE_KEYS.COTIZACIONES, JSON.stringify(lista));
}

function obtenerSeqStorage() {
  inicializarStorage();
  return JSON.parse(
    localStorage.getItem(STORAGE_KEYS.SEQ) || '{"equipo":11,"cotizacion":1}',
  );
}

function guardarSeqStorage(seq) {
  localStorage.setItem(STORAGE_KEYS.SEQ, JSON.stringify(seq));
}

function cerrarSesion() {
  sessionStorage.removeItem("cotizatech_auth");
  sessionStorage.removeItem("cotizatech_user");
  window.location.href = "index.html";
}

const modalEquipoEl = document.getElementById("modalEquipo");
const modalHistorialEl = document.getElementById("modalHistorial");
const modalEquipo = modalEquipoEl ? new bootstrap.Modal(modalEquipoEl) : null;
const modalHistorial = modalHistorialEl
  ? new bootstrap.Modal(modalHistorialEl)
  : null;

let inventarioGlobal = [];
let carrito = JSON.parse(localStorage.getItem(STORAGE_KEYS.CARRITO) || "[]");

document.addEventListener("DOMContentLoaded", () => {
  inicializarStorage();

  const inputBuscador = document.getElementById("buscador");
  const btnBuscar = document.getElementById("btnBuscar");

  if (inputBuscador) {
    inputBuscador.addEventListener("input", () => filtrarTabla());
    inputBuscador.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        filtrarTabla();
      }
    });
  }

  if (btnBuscar) {
    btnBuscar.addEventListener("click", (e) => {
      e.preventDefault();
      filtrarTabla();
    });
  }

  cargarEquipos();
  renderizarCarrito();
});

async function cargarEquipos(query = "") {
  const q = String(query || "")
    .trim()
    .toLowerCase();
  const todos = obtenerEquiposStorage();

  const filtrados = !q
    ? todos
    : todos.filter((eq) => {
        const sku = String(eq.sku || "").toLowerCase();
        const categoria = String(eq.categoria || "").toLowerCase();
        const marca = String(eq.marca || "").toLowerCase();
        const modelo = String(eq.modelo || "").toLowerCase();
        return `${sku} ${categoria} ${marca} ${modelo}`.includes(q);
      });

  inventarioGlobal = [...filtrados].sort((a, b) => Number(b.id) - Number(a.id));
  renderizarTabla(inventarioGlobal);
}

function renderizarTabla(arrayEquipos) {
  const tbody = document.getElementById("tablaEquipos");
  if (!tbody) return;

  if (!Array.isArray(arrayEquipos) || arrayEquipos.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="5" class="text-center text-muted py-4">No se encontraron equipos en el inventario.</td></tr>';
    return;
  }

  let html = "";
  arrayEquipos.forEach((eq) => {
    const precio = parseFloat(eq.precio_unitario || 0);
    const stock = parseInt(eq.stock || 0, 10);
    const eqEncoded = encodeURIComponent(JSON.stringify(eq));

    html += `
      <tr>
        <td class="fw-bold text-muted text-nowrap">${escapeHtml(eq.sku)}</td>
        <td>
          <span class="badge bg-secondary me-2">${escapeHtml(eq.categoria)}</span>
          <span class="fw-medium">${escapeHtml(eq.marca)} ${escapeHtml(eq.modelo)}</span>
        </td>
        <td class="fw-bold text-success text-nowrap">$${precio.toFixed(2)}</td>
        <td class="text-nowrap">${stock > 0 ? `${stock} unid.` : '<span class="badge bg-danger">Sin stock</span>'}</td>
        <td class="text-center acciones-cell">
          <div class="btn-group btn-group-sm" role="group" aria-label="Acciones">
            <button type="button" class="btn btn-outline-primary" onclick="agregarAlCarrito(${eq.id})" ${stock <= 0 ? "disabled" : ""} title="Agregar al carrito">
              <i class="bi bi-cart-plus"></i>
            </button>
            <button type="button" class="btn btn-outline-secondary" onclick="editarEquipoDesdeEncoded('${eqEncoded}')" title="Editar equipo">
              <i class="bi bi-pencil-square"></i>
            </button>
            <button type="button" class="btn btn-outline-danger" onclick="eliminarEquipo(${eq.id})" title="Eliminar equipo">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </td>
      </tr>`;
  });

  tbody.innerHTML = html;
}

function filtrarTabla() {
  const input = document.getElementById("buscador");
  const textoBuscado = (input ? input.value : "").trim().toLowerCase();

  if (!textoBuscado) {
    renderizarTabla(inventarioGlobal);
    return;
  }

  const equiposFiltrados = inventarioGlobal.filter((eq) => {
    const sku = String(eq.sku || "").toLowerCase();
    const categoria = String(eq.categoria || "").toLowerCase();
    const marca = String(eq.marca || "").toLowerCase();
    const modelo = String(eq.modelo || "").toLowerCase();
    const combinado = `${sku} ${categoria} ${marca} ${modelo}`;
    return combinado.includes(textoBuscado);
  });

  renderizarTabla(equiposFiltrados);
}

function abrirModal() {
  document.getElementById("formEquipo").reset();
  document.getElementById("eq_id").value = "";
  document.getElementById("tituloModal").innerHTML =
    '<i class="bi bi-pc-display me-2"></i>Registrar Equipo';
  if (modalEquipo) modalEquipo.show();
}

function editarEquipoDesdeEncoded(encoded) {
  try {
    const eq = JSON.parse(decodeURIComponent(encoded));
    editarEquipo(eq);
  } catch (e) {
    console.error("No se pudo decodificar el equipo:", e);
  }
}

function editarEquipo(eq) {
  document.getElementById("eq_id").value = eq.id;
  document.getElementById("eq_sku").value = eq.sku;
  document.getElementById("eq_categoria").value = eq.categoria;
  document.getElementById("eq_marca").value = eq.marca;
  document.getElementById("eq_modelo").value = eq.modelo;
  document.getElementById("eq_precio").value = eq.precio_unitario;
  document.getElementById("eq_stock").value = eq.stock;

  document.getElementById("tituloModal").innerHTML =
    '<i class="bi bi-pencil-square me-2"></i>Editar Equipo';
  if (modalEquipo) modalEquipo.show();
}

async function guardarEquipo() {
  const idRaw = document.getElementById("eq_id").value;
  const sku = document.getElementById("eq_sku").value.trim();
  const categoria = document.getElementById("eq_categoria").value.trim();
  const marca = document.getElementById("eq_marca").value.trim();
  const modelo = document.getElementById("eq_modelo").value.trim();
  const precio_unitario = parseFloat(
    document.getElementById("eq_precio").value,
  );
  const stock = parseInt(document.getElementById("eq_stock").value, 10);

  if (
    !sku ||
    !categoria ||
    !marca ||
    !modelo ||
    Number.isNaN(precio_unitario) ||
    Number.isNaN(stock)
  ) {
    alert("Complete todos los campos del equipo con valores válidos.");
    return;
  }

  const equipos = obtenerEquiposStorage();

  if (idRaw) {
    const id = parseInt(idRaw, 10);
    const existeSku = equipos.some(
      (e) =>
        Number(e.id) !== id &&
        String(e.sku).toUpperCase() === sku.toUpperCase(),
    );
    if (existeSku) {
      alert("Ya existe un equipo registrado con ese SKU.");
      return;
    }

    const idx = equipos.findIndex((e) => Number(e.id) === id);
    if (idx === -1) {
      alert("El equipo no existe.");
      return;
    }

    equipos[idx] = {
      ...equipos[idx],
      sku,
      categoria,
      marca,
      modelo,
      precio_unitario: +precio_unitario.toFixed(2),
      stock,
    };
    guardarEquiposStorage(equipos);
  } else {
    const existeSku = equipos.some(
      (e) => String(e.sku).toUpperCase() === sku.toUpperCase(),
    );
    if (existeSku) {
      alert("Ya existe un equipo registrado con ese SKU.");
      return;
    }

    const seq = obtenerSeqStorage();
    const nuevoId = seq.equipo++;
    equipos.push({
      id: nuevoId,
      sku,
      categoria,
      marca,
      modelo,
      precio_unitario: +precio_unitario.toFixed(2),
      stock,
    });
    guardarEquiposStorage(equipos);
    guardarSeqStorage(seq);
  }

  if (modalEquipo) modalEquipo.hide();
  const buscador = document.getElementById("buscador");
  if (buscador) buscador.value = "";
  await cargarEquipos();
}

async function eliminarEquipo(id) {
  if (!confirm("¿Estás seguro de eliminar este equipo de forma permanente?"))
    return;

  const cotizaciones = obtenerCotizacionesStorage();
  const asociado = cotizaciones.some(
    (cot) =>
      Array.isArray(cot.detalles) &&
      cot.detalles.some((d) => Number(d.equipo_id) === Number(id)),
  );
  if (asociado) {
    alert(
      "No se puede eliminar este equipo porque ya está asociado a una o más cotizaciones.",
    );
    return;
  }

  const equipos = obtenerEquiposStorage();
  const filtrados = equipos.filter((e) => Number(e.id) !== Number(id));
  if (filtrados.length === equipos.length) {
    alert("El equipo no existe o ya fue eliminado.");
    return;
  }

  guardarEquiposStorage(filtrados);
  const buscador = document.getElementById("buscador");
  if (buscador) buscador.value = "";
  await cargarEquipos();
}

function guardarCarritoStorage() {
  localStorage.setItem(STORAGE_KEYS.CARRITO, JSON.stringify(carrito));
}

function agregarAlCarrito(idEquipo) {
  const todos = obtenerEquiposStorage();
  const eq = todos.find((item) => Number(item.id) === Number(idEquipo));
  if (!eq) return;

  const stockMax = parseInt(eq.stock || 0, 10);
  if (stockMax <= 0) {
    alert("Este equipo no tiene stock disponible.");
    return;
  }

  const existente = carrito.find((item) => Number(item.id) === Number(eq.id));
  if (existente) {
    if (existente.cantidad + 1 > stockMax) {
      alert(`Solo hay ${stockMax} unidades disponibles de ${eq.modelo}.`);
      return;
    }
    existente.cantidad += 1;
    existente.subtotal = +(
      existente.cantidad * existente.precio_unitario
    ).toFixed(2);
  } else {
    carrito.push({
      id: eq.id,
      sku: eq.sku,
      marca: eq.marca,
      modelo: eq.modelo,
      precio_unitario: parseFloat(eq.precio_unitario),
      stock_max: stockMax,
      cantidad: 1,
      subtotal: +parseFloat(eq.precio_unitario).toFixed(2),
    });
  }

  guardarCarritoStorage();
  renderizarCarrito();
}

function cambiarCantidadCarrito(index, delta) {
  const item = carrito[index];
  if (!item) return;

  const nuevaCant = item.cantidad + delta;
  if (nuevaCant <= 0) {
    eliminarItemCarrito(index);
    return;
  }
  if (nuevaCant > item.stock_max) {
    alert(`Stock máximo disponible: ${item.stock_max}`);
    return;
  }

  item.cantidad = nuevaCant;
  item.subtotal = +(item.cantidad * item.precio_unitario).toFixed(2);
  guardarCarritoStorage();
  renderizarCarrito();
}

function eliminarItemCarrito(index) {
  carrito.splice(index, 1);
  guardarCarritoStorage();
  renderizarCarrito();
}

function vaciarCarrito() {
  carrito = [];
  guardarCarritoStorage();
  renderizarCarrito();
}

function calcularTotalesCarrito() {
  const subtotal = carrito.reduce(
    (acc, item) => acc + item.cantidad * item.precio_unitario,
    0,
  );
  const iva = subtotal * 0.15;
  const total = subtotal + iva;
  return {
    subtotal: +subtotal.toFixed(2),
    iva: +iva.toFixed(2),
    total: +total.toFixed(2),
  };
}

function renderizarCarrito() {
  const cont = document.getElementById("listaCarrito");
  const badge = document.getElementById("contadorCarrito");
  const elSub = document.getElementById("carritoSubtotal");
  const elIva = document.getElementById("carritoIva");
  const elTotal = document.getElementById("carritoTotal");

  const totalUnidades = carrito.reduce((sum, item) => sum + item.cantidad, 0);
  if (badge) badge.textContent = totalUnidades;

  const totales = calcularTotalesCarrito();
  if (elSub) elSub.textContent = `$${totales.subtotal.toFixed(2)}`;
  if (elIva) elIva.textContent = `$${totales.iva.toFixed(2)}`;
  if (elTotal) elTotal.textContent = `$${totales.total.toFixed(2)}`;

  if (!cont) return;

  if (carrito.length === 0) {
    cont.innerHTML =
      '<p class="text-muted text-center my-4">El carrito está vacío.</p>';
    return;
  }

  const itemsHtml = carrito
    .map(
      (item, idx) => `
      <div class="border rounded-3 p-3 mb-2 bg-light bg-opacity-75">
        <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
          <div>
            <div class="fw-bold text-dark">${escapeHtml(item.marca)} ${escapeHtml(item.modelo)}</div>
            <small class="text-muted">SKU: ${escapeHtml(item.sku)} &middot; $${item.precio_unitario.toFixed(2)} c/u</small>
          </div>
          <button type="button" class="btn btn-sm btn-outline-danger py-0 px-2" onclick="eliminarItemCarrito(${idx})" title="Quitar">
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
        <div class="d-flex justify-content-between align-items-center">
          <div class="btn-group btn-group-sm" role="group">
            <button type="button" class="btn btn-outline-secondary" onclick="cambiarCantidadCarrito(${idx}, -1)">-</button>
            <span class="btn btn-light border px-3 fw-bold disabled text-dark">${item.cantidad}</span>
            <button type="button" class="btn btn-outline-secondary" onclick="cambiarCantidadCarrito(${idx}, 1)">+</button>
          </div>
          <span class="fw-bold text-success fs-6">$${(item.cantidad * item.precio_unitario).toFixed(2)}</span>
        </div>
      </div>`,
    )
    .join("");

  cont.innerHTML = itemsHtml;
}

async function generarFactura() {
  if (carrito.length === 0) {
    alert("Agrega al menos un equipo al carrito antes de generar la factura.");
    return;
  }

  const inputCliente = document.getElementById("clienteNombre");
  const inputIdent = document.getElementById("clienteIdentificacion");
  const cliente =
    (inputCliente ? inputCliente.value : "").trim() || "Consumidor Final";
  const identificacion =
    (inputIdent ? inputIdent.value : "").trim() || "9999999999";

  const equipos = obtenerEquiposStorage();
  const detallesFactura = [];
  let subtotal = 0;

  for (const item of carrito) {
    const eqIdx = equipos.findIndex((e) => Number(e.id) === Number(item.id));
    if (eqIdx === -1) {
      alert(`El equipo con ID ${item.id} no existe.`);
      return;
    }

    const stockActual = parseInt(equipos[eqIdx].stock || 0, 10);
    const cant = parseInt(item.cantidad || 0, 10);
    if (cant <= 0 || stockActual < cant) {
      alert(
        `Stock insuficiente para ${equipos[eqIdx].marca} ${equipos[eqIdx].modelo} (disponible: ${stockActual}).`,
      );
      return;
    }

    const precioUnit = parseFloat(equipos[eqIdx].precio_unitario || 0);
    const subLinea = +(precioUnit * cant).toFixed(2);
    subtotal = +(subtotal + subLinea).toFixed(2);

    detallesFactura.push({
      equipo_id: equipos[eqIdx].id,
      sku: equipos[eqIdx].sku,
      marca: equipos[eqIdx].marca,
      modelo: equipos[eqIdx].modelo,
      cantidad: cant,
      precio_lista: precioUnit,
      subtotal_linea: subLinea,
    });
  }

  for (const det of detallesFactura) {
    const eqIdx = equipos.findIndex(
      (e) => Number(e.id) === Number(det.equipo_id),
    );
    equipos[eqIdx].stock = parseInt(equipos[eqIdx].stock, 10) - det.cantidad;
  }
  guardarEquiposStorage(equipos);

  const iva = +(subtotal * 0.15).toFixed(2);
  const total = +(subtotal + iva).toFixed(2);
  const seq = obtenerSeqStorage();
  const nuevoId = seq.cotizacion++;
  guardarSeqStorage(seq);

  const ahora = new Date();
  const fechaStr = ahora.toISOString().replace("T", " ").slice(0, 19);
  const numeroFactura = `FAC-${fechaStr.replace(/[-: ]/g, "")}-${Math.floor(100 + Math.random() * 900)}`;

  const factura = {
    id: nuevoId,
    numero_factura: numeroFactura,
    nombre_cliente: cliente,
    identificacion_cliente: identificacion,
    subtotal,
    iva,
    total,
    fecha_creacion: fechaStr,
    detalles: detallesFactura,
  };

  const cotizaciones = obtenerCotizacionesStorage();
  cotizaciones.push(factura);
  guardarCotizacionesStorage(cotizaciones);

  alert("Factura generada correctamente.");
  vaciarCarrito();
  await cargarEquipos();
  verFacturaPDF(nuevoId);
}

async function verHistorial() {
  const tbody = document.getElementById("tablaHistorial");
  if (tbody) {
    tbody.innerHTML =
      '<tr><td colspan="5" class="text-center text-muted">Cargando historial...</td></tr>';
  }
  if (modalHistorial) modalHistorial.show();

  const registros = [...obtenerCotizacionesStorage()].sort(
    (a, b) => Number(b.id) - Number(a.id),
  );

  if (!tbody) return;

  if (registros.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="5" class="text-center text-muted">No hay facturas registradas aún.</td></tr>';
    return;
  }

  tbody.innerHTML = registros
    .map((reg) => {
      const fecha = String(reg.fecha_creacion || "").slice(0, 19);
      const total = parseFloat(reg.total || 0).toFixed(2);
      return `
        <tr>
          <td class="fw-bold">#${reg.id}</td>
          <td>${escapeHtml(reg.nombre_cliente || "Consumidor Final")}</td>
          <td><small>${escapeHtml(fecha)}</small></td>
          <td class="fw-bold text-success">$${total}</td>
          <td class="text-center">
            <button class="btn btn-sm btn-outline-danger" onclick="verFacturaPDF(${reg.id})" title="Ver Factura PDF">
              <i class="bi bi-file-earmark-pdf me-1"></i> PDF
            </button>
          </td>
        </tr>`;
    })
    .join("");
}

function exportarExcel() {
  const equipos = obtenerEquiposStorage();
  const encabezados = [
    "ID",
    "SKU",
    "Categoria",
    "Marca",
    "Modelo",
    "Precio Unitario",
    "Stock",
  ];
  const filas = equipos.map((e) => [
    e.id,
    e.sku,
    e.categoria,
    e.marca,
    e.modelo,
    Number(e.precio_unitario || 0).toFixed(2),
    e.stock,
  ]);

  const csv = [encabezados, ...filas]
    .map((linea) =>
      linea
        .map((val) => `"${String(val ?? "").replaceAll('"', '""')}"`)
        .join(","),
    )
    .join("\n");

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = "inventario_cotizatech.csv";
  enlace.click();
  URL.revokeObjectURL(url);
}

function verFacturaPDF(facturaId) {
  const cotizaciones = obtenerCotizacionesStorage();
  const fac = cotizaciones.find((c) => Number(c.id) === Number(facturaId));
  if (!fac) {
    alert("Factura no encontrada.");
    return;
  }

  const filasDetalle = (fac.detalles || [])
    .map(
      (d) => `
      <tr>
        <td>${escapeHtml(d.sku)}</td>
        <td>${escapeHtml(d.marca)} ${escapeHtml(d.modelo)}</td>
        <td style="text-align:center;">${d.cantidad}</td>
        <td style="text-align:right;">$${Number(d.precio_lista || 0).toFixed(2)}</td>
        <td style="text-align:right;">$${Number(d.subtotal_linea || 0).toFixed(2)}</td>
      </tr>`,
    )
    .join("");

  const ventana = window.open("", "_blank");
  if (!ventana) {
    alert("Permite las ventanas emergentes para ver la factura.");
    return;
  }

  ventana.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>Factura ${escapeHtml(fac.numero_factura)}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 30px; color: #222; }
        h2 { margin-bottom: 4px; color: #005a2b; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ccc; padding: 8px; font-size: 14px; }
        th { background: #f3f4f6; text-align: left; }
        .totales { margin-top: 20px; text-align: right; font-size: 15px; line-height: 1.7; }
        @media print { .no-print { display: none; } }
      </style>
    </head>
    <body>
      <button class="no-print" onclick="window.print()" style="margin-bottom:15px;padding:8px 14px;cursor:pointer;">Imprimir / Guardar PDF</button>
      <h2>CotizaTech ESPE — Factura</h2>
      <p><strong>N° Factura:</strong> ${escapeHtml(fac.numero_factura)} | <strong>Fecha:</strong> ${escapeHtml(fac.fecha_creacion)}</p>
      <p><strong>Cliente:</strong> ${escapeHtml(fac.nombre_cliente)} | <strong>Identificación:</strong> ${escapeHtml(fac.identificacion_cliente)}</p>
      <table>
        <thead>
          <tr>
            <th>SKU</th>
            <th>Equipo</th>
            <th>Cant.</th>
            <th>P. Unit.</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>${filasDetalle}</tbody>
      </table>
      <div class="totales">
        <div><strong>Subtotal:</strong> $${Number(fac.subtotal || 0).toFixed(2)}</div>
        <div><strong>IVA (15%):</strong> $${Number(fac.iva || 0).toFixed(2)}</div>
        <div><strong>Total:</strong> $${Number(fac.total || 0).toFixed(2)}</div>
      </div>
    </body>
    </html>
  `);
  ventana.document.close();
}

function escapeHtml(valor) {
  return String(valor ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
