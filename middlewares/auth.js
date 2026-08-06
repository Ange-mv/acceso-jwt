const jwt = require("jsonwebtoken");

function autenticarToken(req, res, next) {
  const authorization = req.headers.authorization || "";

  const [tipo, token] = authorization
    .trim()
    .split(/\s+/);

  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({
      ok: false,
      mensaje:
        "Token requerido. Debes enviar Authorization: Bearer <token>.",
    });
  }

  try {
    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    req.user = payload;

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        ok: false,
        mensaje:
          "El token expiró. Debes iniciar sesión nuevamente.",
      });
    }

    return res.status(401).json({
      ok: false,
      mensaje: "El token es inválido.",
    });
  }
}

module.exports = autenticarToken;