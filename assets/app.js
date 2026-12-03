// assets/app.js
const modalEquipo = new bootstrap.Modal(document.getElementById("modalEquipo"));
const modalHistorial = new bootstrap.Modal(
  document.getElementById("modalHistorial"),
);

let inventarioGlobal = [];
let carrito = JSON.parse(localStorage.getItem("cotizatech_carrito") || "[]");

document.addEventListener("DOMContentLoaded", () => {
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
  try {
    const url = query.trim()
      ? `api/equipos.php?q=${encodeURIComponent(query.trim())}`
      : "api/equipos.php";
    const res = await fetch(url);
    const data = await res.json();

    if (!Array.isArray(data)) {
      throw new Error(data.mensaje || "Respuesta inválida del servidor");
    }

    inventarioGlobal = data;
    renderizarTabla(inventarioGlobal);
  } catch (error) {
    console.error("Error al cargar el inventario:", error);
    const tbody = document.getElementById("tablaEquipos");
    if (tbody) {
      tbody.innerHTML =
        '<tr><td colspan="5" class="text-center text-danger">Error de conexión con Oracle / servidor.</td></tr>';
    }
  }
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
  modalEquipo.show();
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
  modalEquipo.show();
}

async function guardarEquipo() {
  const id = document.getElementById("eq_id").value;
  const datos = {
    id: id,
    sku: document.getElementById("eq_sku").value.trim(),
    categoria: document.getElementById("eq_categoria").value.trim(),
    marca: document.getElementById("eq_marca").value.trim(),
    modelo: document.getElementById("eq_modelo").value.trim(),
    precio_unitario: parseFloat(document.getElementById("eq_precio").value),
    stock: parseInt(document.getElementById("eq_stock").value, 10),
  };

  const verboHTTP = id ? "PUT" : "POST";
  const res = await fetch("api/equipos.php", {
    method: verboHTTP,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });

  const data = await res.json();
  if (data.estado !== "exito") {
    alert(data.mensaje || "Error al guardar el equipo");
    return;
  }

  modalEquipo.hide();
  const buscador = document.getElementById("buscador");
  if (buscador) buscador.value = "";
  await cargarEquipos();
}

async function eliminarEquipo(id) {
  if (confirm("¿Estás seguro de eliminar este equipo de forma permanente?")) {
    const res = await fetch(`api/equipos.php?id=${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.estado !== "exito") {
      alert(data.mensaje || "No se pudo eliminar el equipo");
      return;
    }
    const buscador = document.getElementById("buscador");
    if (buscador) buscador.value = "";
    await cargarEquipos();
  }
}

/*CARRITO Y FACTURACION */

function guardarCarritoStorage() {
  localStorage.setItem("cotizatech_carrito", JSON.stringify(carrito));
}

function agregarAlCarrito(idEquipo) {
  const eq = inventarioGlobal.find(
    (item) => Number(item.id) === Number(idEquipo),
  );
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
  const totales = calcularTotalesCarrito();

  try {
    const res = await fetch("api/cotizar.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cliente,
        identificacion,
        subtotal: totales.subtotal,
        iva: totales.iva,
        total: totales.total,
        carrito,
      }),
    });

  const data = await res.json();
  if (data.estado !== "exito") {
    alert(data.mensaje || "Error al generar la factura");
    return;
  }

  alert("Factura generada correctamente.");
  vaciarCarrito();
  await cargarEquipos();

  window.open(`reportes/pdf.php?id=${encodeURIComponent(data.id)}`, "_blank");
  } catch (error) {
    console.error("Error al generar factura:", error);
    alert("Error de conexión al generar la factura.");
  }
}

/* HISTORIAL, REPORTES*/

async function verHistorial() {
  const tbody = document.getElementById("tablaHistorial");
  if (tbody) {
    tbody.innerHTML =
      '<tr><td colspan="5" class="text-center text-muted">Cargando historial...</td></tr>';
  }
  modalHistorial.show();

  try {
    const res = await fetch("api/historial.php");
    const registros = await res.json();

    if (!Array.isArray(registros) || registros.length === 0) {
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
  } catch (error) {
    console.error("Error al cargar historial:", error);
    tbody.innerHTML =
      '<tr><td colspan="5" class="text-center text-danger">Error al obtener el historial.</td></tr>';
  }
}

function exportarExcel() {
  window.location.href = "reportes/excel.php";
}

function verFacturaPDF(facturaId) {
  window.open(`reportes/pdf.php?id=${encodeURIComponent(facturaId)}`, "_blank");
}

function escapeHtml(valor) {
  return String(valor ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
