const TOKEN_KEY = "acceso_jwt_token";

const panelAuth = document.getElementById("panel-auth");
const panelPerfil = document.getElementById(
  "panel-perfil"
);
const panelDenegado = document.getElementById(
  "panel-denegado"
);

const formLogin = document.getElementById("form-login");
const formRegister = document.getElementById(
  "form-register"
);

const tabLogin = document.getElementById("tab-login");
const tabRegister = document.getElementById(
  "tab-register"
);

const mensaje = document.getElementById("mensaje");

const perfilEmail = document.getElementById(
  "perfil-email"
);
const perfilRole = document.getElementById(
  "perfil-role"
);
const perfilId = document.getElementById("perfil-id");
const perfilExpiracion = document.getElementById(
  "perfil-expiracion"
);
const avatarTexto = document.getElementById(
  "avatar-texto"
);
const tokenVista = document.getElementById(
  "token-vista"
);

const denegadoMensaje = document.getElementById(
  "denegado-mensaje"
);

const botonPerfil = document.getElementById(
  "btn-recargar-perfil"
);
const botonAdmin = document.getElementById("btn-admin");
const botonLogout = document.getElementById(
  "btn-logout"
);
const botonVolverLogin = document.getElementById(
  "btn-volver-login"
);

let token = localStorage.getItem(TOKEN_KEY);

function mostrarMensaje(texto, tipo = "correcto") {
  mensaje.textContent = texto;
  mensaje.className = `mensaje ${tipo}`;

  window.clearTimeout(mostrarMensaje.temporizador);

  mostrarMensaje.temporizador = window.setTimeout(() => {
    mensaje.className = "mensaje oculto";
  }, 5000);
}

function mostrarPanel(panel) {
  panelAuth.classList.add("oculto");
  panelPerfil.classList.add("oculto");
  panelDenegado.classList.add("oculto");

  panel.classList.remove("oculto");
}

function cambiarFormulario(tipo) {
  const mostrarLogin = tipo === "login";

  tabLogin.classList.toggle(
    "activa",
    mostrarLogin
  );

  tabRegister.classList.toggle(
    "activa",
    !mostrarLogin
  );

  formLogin.classList.toggle(
    "oculto",
    !mostrarLogin
  );

  formRegister.classList.toggle(
    "oculto",
    mostrarLogin
  );
}

async function procesarRespuesta(respuesta) {
  let datos;

  try {
    datos = await respuesta.json();
  } catch {
    throw new Error(
      "El servidor entregó una respuesta inválida."
    );
  }

  if (!respuesta.ok) {
    const error = new Error(
      datos.mensaje ||
        "No fue posible completar la solicitud."
    );

    error.status = respuesta.status;

    throw error;
  }

  return datos;
}

async function solicitar(ruta, opciones = {}) {
  const configuracion = {
    ...opciones,
    headers: {
      ...opciones.headers,
    },
  };

  if (opciones.body) {
    configuracion.headers["Content-Type"] =
      "application/json";
  }

  if (token) {
    configuracion.headers.Authorization =
      `Bearer ${token}`;
  }

  const respuesta = await fetch(
    ruta,
    configuracion
  );

  return procesarRespuesta(respuesta);
}

function guardarToken(nuevoToken) {
  token = nuevoToken;

  localStorage.setItem(TOKEN_KEY, token);
}

function eliminarToken() {
  token = null;

  localStorage.removeItem(TOKEN_KEY);
}

function mostrarAccesoDenegado(texto) {
  denegadoMensaje.textContent = texto;

  mostrarPanel(panelDenegado);
}

function formatearExpiracion(timestamp) {
  if (!timestamp) {
    return "No disponible";
  }

  return new Intl.DateTimeFormat("es-CL", {
    dateStyle: "short",
    timeStyle: "medium",
  }).format(new Date(timestamp * 1000));
}

function mostrarPerfil(datos) {
  perfilEmail.textContent = datos.email;
  perfilRole.textContent = datos.role;
  perfilId.textContent = datos.id;

  perfilExpiracion.textContent =
    formatearExpiracion(datos.expiraEn);

  avatarTexto.textContent =
    datos.email.charAt(0).toUpperCase();

  tokenVista.textContent = token
    ? `${token.slice(0, 30)}...${token.slice(-12)}`
    : "—";

  mostrarPanel(panelPerfil);
}

async function cargarPerfil() {
  if (!token) {
    mostrarAccesoDenegado(
      "No existe un token guardado. Inicia sesión para continuar."
    );

    return;
  }

  try {
    const resultado = await solicitar(
      "/api/perfil"
    );

    mostrarPerfil(resultado.data);
  } catch (error) {
    if (error.status === 401) {
      eliminarToken();
      mostrarAccesoDenegado(error.message);
      return;
    }

    mostrarMensaje(error.message, "error");
  }
}

tabLogin.addEventListener("click", () => {
  cambiarFormulario("login");
});

tabRegister.addEventListener("click", () => {
  cambiarFormulario("register");
});

formLogin.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const email = document
    .getElementById("login-email")
    .value.trim();

  const password = document.getElementById(
    "login-password"
  ).value;

  try {
    const resultado = await solicitar(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({
          email,
          password,
        }),
      }
    );

    guardarToken(resultado.token);

    formLogin.reset();

    mostrarMensaje(resultado.mensaje);

    await cargarPerfil();
  } catch (error) {
    mostrarMensaje(error.message, "error");
  }
});

formRegister.addEventListener(
  "submit",
  async (evento) => {
    evento.preventDefault();

    const email = document
      .getElementById("register-email")
      .value.trim();

    const password = document.getElementById(
      "register-password"
    ).value;

    try {
      const resultado = await solicitar(
        "/auth/register",
        {
          method: "POST",
          body: JSON.stringify({
            email,
            password,
          }),
        }
      );

      formRegister.reset();

      document.getElementById(
        "login-email"
      ).value = email;

      cambiarFormulario("login");

      mostrarMensaje(resultado.mensaje);
    } catch (error) {
      mostrarMensaje(error.message, "error");
    }
  }
);

botonPerfil.addEventListener(
  "click",
  cargarPerfil
);

botonAdmin.addEventListener("click", async () => {
  try {
    const resultado = await solicitar(
      "/api/admin"
    );

    mostrarMensaje(resultado.mensaje);
  } catch (error) {
    if (error.status === 403) {
      mostrarMensaje(
        `403 — ${error.message}`,
        "error"
      );

      return;
    }

    if (error.status === 401) {
      eliminarToken();
      mostrarAccesoDenegado(error.message);
      return;
    }

    mostrarMensaje(error.message, "error");
  }
});

botonLogout.addEventListener("click", () => {
  eliminarToken();

  mostrarPanel(panelAuth);
  cambiarFormulario("login");

  mostrarMensaje("Sesión cerrada correctamente.");
});

botonVolverLogin.addEventListener("click", () => {
  mostrarPanel(panelAuth);
  cambiarFormulario("login");
});

document
  .querySelectorAll("[data-email]")
  .forEach((boton) => {
    boton.addEventListener("click", () => {
      document.getElementById(
        "login-email"
      ).value = boton.dataset.email;

      document.getElementById(
        "login-password"
      ).value = boton.dataset.password;

      cambiarFormulario("login");
      mostrarPanel(panelAuth);
    });
  });

if (token) {
  cargarPerfil();
} else {
  mostrarPanel(panelAuth);
}