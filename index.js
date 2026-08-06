require("dotenv").config();

const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs/promises");
const path = require("path");

const autenticarToken = require("./middlewares/auth");
const permitirRoles = require("./middlewares/roles");

const app = express();

const PORT = process.env.PORT || 3000;

const DATA_PATH = path.join(
  __dirname,
  "data",
  "usuarios.json"
);

const PUBLIC_PATH = path.join(__dirname, "public");

app.use(express.json());
app.use(express.static(PUBLIC_PATH));

/* =====================================================
   FUNCIONES PARA USUARIOS.JSON
===================================================== */

async function leerUsuarios() {
  try {
    const contenido = await fs.readFile(
      DATA_PATH,
      "utf8"
    );

    const usuarios = JSON.parse(contenido);

    if (!Array.isArray(usuarios)) {
      throw new Error(
        "usuarios.json debe contener un arreglo."
      );
    }

    return usuarios;
  } catch (error) {
    if (error.code === "ENOENT") {
      await escribirUsuarios([]);
      return [];
    }

    if (error instanceof SyntaxError) {
      throw new Error(
        "usuarios.json contiene un JSON inválido."
      );
    }

    throw error;
  }
}

async function escribirUsuarios(usuarios) {
  await fs.mkdir(path.dirname(DATA_PATH), {
    recursive: true,
  });

  await fs.writeFile(
    DATA_PATH,
    JSON.stringify(usuarios, null, 2),
    "utf8"
  );
}

function normalizarEmail(email) {
  return typeof email === "string"
    ? email.trim().toLowerCase()
    : "";
}

function emailValido(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function usuarioPublico(usuario) {
  return {
    id: usuario.id,
    email: usuario.email,
    role: usuario.role,
  };
}

/* =====================================================
   USUARIOS INICIALES
===================================================== */

async function asegurarUsuariosIniciales() {
  const usuarios = await leerUsuarios();

  const usuariosIniciales = [
    {
      email: "demo@mail.com",
      password: "123456",
      role: "user",
    },
    {
      email: "admin@mail.com",
      password: "admin123",
      role: "admin",
    },
  ];

  let ultimoId = Math.max(
    0,
    ...usuarios.map((usuario) => usuario.id)
  );

  let huboCambios = false;

  for (const usuarioInicial of usuariosIniciales) {
    const existe = usuarios.some(
      (usuario) =>
        usuario.email === usuarioInicial.email
    );

    if (!existe) {
      ultimoId += 1;

      const passwordHash = await bcrypt.hash(
        usuarioInicial.password,
        10
      );

      usuarios.push({
        id: ultimoId,
        email: usuarioInicial.email,
        passwordHash,
        role: usuarioInicial.role,
      });

      huboCambios = true;
    }
  }

  if (huboCambios) {
    await escribirUsuarios(usuarios);
  }
}

/* =====================================================
   POST /AUTH/REGISTER
===================================================== */

app.post("/auth/register", async (req, res) => {
  try {
    const email = normalizarEmail(req.body.email);

    const password =
      typeof req.body.password === "string"
        ? req.body.password
        : "";

    if (!email || !password) {
      return res.status(400).json({
        ok: false,
        mensaje:
          "El email y la contraseña son obligatorios.",
      });
    }

    if (!emailValido(email)) {
      return res.status(400).json({
        ok: false,
        mensaje:
          "El correo electrónico no tiene un formato válido.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        ok: false,
        mensaje:
          "La contraseña debe tener al menos 6 caracteres.",
      });
    }

    const usuarios = await leerUsuarios();

    const emailRegistrado = usuarios.some(
      (usuario) => usuario.email === email
    );

    if (emailRegistrado) {
      return res.status(409).json({
        ok: false,
        mensaje:
          "El correo electrónico ya está registrado.",
      });
    }

    const nuevoId =
      Math.max(
        0,
        ...usuarios.map((usuario) => usuario.id)
      ) + 1;

    const passwordHash = await bcrypt.hash(
      password,
      10
    );

    const nuevoUsuario = {
      id: nuevoId,
      email,
      passwordHash,
      role: "user",
    };

    usuarios.push(nuevoUsuario);

    await escribirUsuarios(usuarios);

    return res.status(201).json({
      ok: true,
      mensaje: "Usuario registrado correctamente.",
      data: usuarioPublico(nuevoUsuario),
    });
  } catch (error) {
    console.error("Error al registrar usuario:", error);

    return res.status(500).json({
      ok: false,
      mensaje: "No fue posible registrar el usuario.",
    });
  }
});

/* =====================================================
   POST /AUTH/LOGIN
===================================================== */

app.post("/auth/login", async (req, res) => {
  try {
    const email = normalizarEmail(req.body.email);

    const password =
      typeof req.body.password === "string"
        ? req.body.password
        : "";

    if (!email || !password) {
      return res.status(400).json({
        ok: false,
        mensaje:
          "El email y la contraseña son obligatorios.",
      });
    }

    const usuarios = await leerUsuarios();

    const usuario = usuarios.find(
      (item) => item.email === email
    );

    if (!usuario) {
      return res.status(401).json({
        ok: false,
        mensaje: "Credenciales inválidas.",
      });
    }

    const passwordCorrecta = await bcrypt.compare(
      password,
      usuario.passwordHash
    );

    if (!passwordCorrecta) {
      return res.status(401).json({
        ok: false,
        mensaje: "Credenciales inválidas.",
      });
    }

    const token = jwt.sign(
      {
        email: usuario.email,
        role: usuario.role,
      },
      process.env.JWT_SECRET,
      {
        subject: String(usuario.id),
        expiresIn: process.env.JWT_EXPIRES || "15m",
      }
    );

    return res.status(200).json({
      ok: true,
      mensaje: "Sesión iniciada correctamente.",
      token,
    });
  } catch (error) {
    console.error("Error durante el login:", error);

    return res.status(500).json({
      ok: false,
      mensaje: "No fue posible iniciar sesión.",
    });
  }
});

/* =====================================================
   GET /API/PERFIL
===================================================== */

app.get(
  "/api/perfil",
  autenticarToken,
  (req, res) => {
    return res.status(200).json({
      ok: true,
      data: {
        id: req.user.sub,
        email: req.user.email,
        role: req.user.role,
        emitidoEn: req.user.iat,
        expiraEn: req.user.exp,
      },
    });
  }
);

/* =====================================================
   GET /API/ADMIN
   RUTA OPCIONAL PARA DEMOSTRAR 403
===================================================== */

app.get(
  "/api/admin",
  autenticarToken,
  permitirRoles("admin"),
  (req, res) => {
    return res.status(200).json({
      ok: true,
      mensaje: "Acceso administrativo autorizado.",
      data: {
        email: req.user.email,
        role: req.user.role,
      },
    });
  }
);

/* =====================================================
   RUTAS INEXISTENTES
===================================================== */

app.use((req, res) => {
  return res.status(404).json({
    ok: false,
    mensaje: "La ruta solicitada no existe.",
  });
});

/* =====================================================
   INICIAR SERVIDOR
===================================================== */

async function iniciarServidor() {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error(
        "Debes configurar JWT_SECRET en el archivo .env."
      );
    }

    await asegurarUsuariosIniciales();

    app.listen(PORT, () => {
      console.log(
        `Aplicación disponible en http://localhost:${PORT}`
      );

      console.log(
        "Usuario demo: demo@mail.com / 123456"
      );

      console.log(
        "Usuario admin: admin@mail.com / admin123"
      );
    });
  } catch (error) {
    console.error(
      "No fue posible iniciar la aplicación:",
      error.message
    );

    process.exit(1);
  }
}

iniciarServidor();